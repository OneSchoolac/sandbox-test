import { FinalResultTab } from "./FinalResultTab";
import { ManualMarksGrid } from "@/components/ResultPolicy/ManualMarksGrid";
import { useExam, useExams } from "@/api/hooks/useAssessments";
import type { ExamClass, ExamDetail } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { FilterSelect } from "@/components/FilterSelect";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { QueryState } from "@/components/QueryState";
import { SessionEmptyState } from "@/components/SessionEmptyState";
import { useAuth } from "@/hooks/useAuth";
import { useSession } from "@/hooks/useSession";
import { toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconSend } from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ClassResultView } from "./components/ClassResultView";
import { FinalResultNotice } from "./components/FinalResultNotice";
import { FamilyAccess } from "./components/FamilyAccess";
import {
  PublishBlockedDialog,
  PublishDialog,
  type Blocked,
  type PublishTarget,
} from "./components/PublishDialogs";
import { classState, type ClassStep } from "./utils";

const route = getRouteApi("/results/");

/**
 * Admin results hub (PRD 08, 2026-12-13): pick an exam, see every class's
 * state, open a class for its marks sheet, analysis, check log, report cards
 * and Publish.
 */
export default function ResultsHubPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const session = useSession();
  const { me } = useAuth();
  const { t } = useTranslation("resultPolicy");
  const [mode, setMode] = useState<"exam" | "final">("exam");
  // The class and year to open the final tab on, when coming from an exam sheet.
  const [finalTarget, setFinalTarget] = useState<{
    yearId: string;
    levelId: string;
  } | null>(null);
  const finalYearId = finalTarget?.yearId ?? session.year?.id;
  const examsQuery = useExams({
    academic_year_id: session.year?.id,
    page_size: 100,
  });
  // Only exams with marks open have a result to show; newest first.
  const exams = useMemo(
    () =>
      (examsQuery.data?.items ?? [])
        .filter(
          (exam) =>
            exam.status === "marks_entry" || exam.status === "published",
        )
        .sort((a, b) => (b.starts_on ?? "").localeCompare(a.starts_on ?? "")),
    [examsQuery.data?.items],
  );
  // A link from the Exams page may name an exam of another session.
  const examId = search.exam_id ?? exams[0]?.id ?? null;
  const examQuery = useExam(examId);
  const exam = examQuery.data;
  const options = exams.map((item) => ({ value: item.id, label: item.name }));
  if (exam && !options.some((option) => option.value === exam.id))
    options.unshift({
      value: exam.id,
      label: `${exam.name} · ${exam.academic_year_name}`,
    });
  const setSearch = (next: Partial<typeof search>) =>
    void navigate({
      search: (current) => ({ ...current, ...next }),
      replace: true,
    });

  return (
    <Page>
      <PageHeader
        title="Results"
        description="Publish each class when its papers are in, check marks and print report cards."
        actions={
          <>
            <FamilyAccess />
            {options.length > 0 && examId && (
              <FilterSelect
                label="Exam"
                className="min-w-56"
                value={examId}
                onValueChange={(value) =>
                  setSearch({
                    exam_id: value,
                    class_id: undefined,
                    tab: undefined,
                  })
                }
                options={options}
              />
            )}
          </>
        }
      />
      {me?.features?.resultPolicy && (
        <div role="tablist" className="mb-4 flex gap-2">
          <Button
            variant={mode === "exam" ? "default" : "outline"}
            onClick={() => setMode("exam")}
          >
            {t("final.examsTab")}
          </Button>
          <Button
            variant={mode === "final" ? "default" : "outline"}
            onClick={() => {
              setFinalTarget(null);
              setMode("final");
            }}
          >
            {t("final.finalTab")}
          </Button>
        </div>
      )}
      {mode === "final" && finalYearId ? (
        <>
          <FinalResultTab
            yearId={finalYearId}
            initialLevelId={finalTarget?.levelId}
          />
          <ManualMarksGrid yearId={finalYearId} />
        </>
      ) : (
        <QueryState query={examsQuery} label="exams" loadingClassName="h-64">
          {!examId ? (
            <div className="flex min-h-72 items-center justify-center rounded-xl border bg-card">
              <SessionEmptyState
                what="exam results"
                description="Results appear here once an exam opens marks entry."
                action={
                  <Button variant="outline" asChild>
                    <Link to="/exams">Go to Exams</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <QueryState query={examQuery} label="exam" loadingClassName="h-64">
              {exam && (
                <ExamResults
                  key={exam.id}
                  exam={exam}
                  classId={search.class_id}
                  tab={search.tab ?? "sheet"}
                  onSearch={setSearch}
                  onViewFinal={
                    me?.features?.resultPolicy
                      ? (levelId) => {
                          setFinalTarget({
                            yearId: exam.academic_year_id,
                            levelId,
                          });
                          setMode("final");
                        }
                      : undefined
                  }
                />
              )}
            </QueryState>
          )}
        </QueryState>
      )}
    </Page>
  );
}

type SearchPatch = { class_id?: string; tab?: "sheet" | "analysis" | "checks" };

function ExamResults({
  exam,
  classId,
  tab,
  onSearch,
  onViewFinal,
}: {
  onViewFinal?: (classLevelId: string) => void;
  exam: ExamDetail;
  classId?: string;
  tab: "sheet" | "analysis" | "checks";
  onSearch: (next: SearchPatch) => void;
}) {
  const { can } = useAuth();
  const [target, setTarget] = useState<PublishTarget | null>(null);
  const [blocked, setBlocked] = useState<Blocked | null>(null);
  const states = exam.classes.map((item) => classState(item).step);
  const count = (step: ClassStep) => states.filter((s) => s === step).length;
  // Open the class that most needs the admin: ready first, then waiting.
  const klass =
    exam.classes.find((item) => item.class_level_id === classId) ??
    exam.classes.find((item) => classState(item).step === "ready") ??
    exam.classes.find((item) => classState(item).step === "waiting") ??
    exam.classes.find((item) => item.result) ??
    null;
  const ready = count("ready");
  const canPublish = can("results:publish") && exam.status === "marks_entry";
  const published = exam.published_class_count;
  const total = exam.classes.length;
  const summary: { step: ClassStep; label: string }[] = [
    { step: "ready", label: "ready to publish" },
    { step: "waiting", label: "waiting on teachers" },
    { step: "published", label: "published" },
    { step: "closed", label: "not open yet" },
  ];
  return (
    <>
      <section className="bg-card grid gap-4 rounded-xl border p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-4">
          <div className="grid min-w-0 flex-1 gap-2">
            <p className="text-lg font-semibold">
              {published === total
                ? `All ${total} classes are published`
                : `${published} of ${total} classes published`}
            </p>
            <ProgressBar
              value={total ? (published * 100) / total : 0}
              label="Classes published"
              className="max-w-md"
            />
            <p className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {summary
                .filter((item) => count(item.step) > 0)
                .map((item) => (
                  <span key={item.step}>
                    <b className="text-foreground tabular-nums">
                      {count(item.step)}
                    </b>{" "}
                    {item.label}
                  </span>
                ))}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/exams" search={{ exam_id: exam.id }}>
                Open the exam
              </Link>
            </Button>
            {canPublish && ready > 1 && (
              <Button
                onClick={() =>
                  setTarget({
                    classLevelId: null,
                    label: `${ready} ready classes`,
                  })
                }
              >
                <IconSend />
                Publish {ready} ready classes
              </Button>
            )}
          </div>
        </div>
        <div
          role="group"
          aria-label="Classes"
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6"
        >
          {exam.classes.map((item) => (
            <ClassTile
              key={item.class_level_id}
              item={item}
              selected={item.class_level_id === klass?.class_level_id}
              onSelect={() =>
                onSearch({ class_id: item.class_level_id, tab: undefined })
              }
            />
          ))}
        </div>
      </section>
      {klass?.result && onViewFinal && (
        <FinalResultNotice
          exam={exam}
          klass={klass}
          onView={() => onViewFinal(klass.class_level_id)}
        />
      )}
      {klass?.result ? (
        <ClassResultView
          key={klass.class_level_id}
          exam={exam}
          klass={klass}
          tab={tab}
          onTab={(next) => onSearch({ tab: next })}
          onPublish={() =>
            setTarget({
              classLevelId: klass.class_level_id,
              label: klass.class_level_name,
            })
          }
        />
      ) : (
        <p className="text-muted-foreground bg-card rounded-xl border p-8 text-center text-sm">
          Marks entry hasn&apos;t opened for any class of this exam yet.
        </p>
      )}
      {target && (
        <PublishDialog
          key={target.classLevelId ?? "all"}
          exam={exam}
          target={target}
          onClose={() => setTarget(null)}
          onBlocked={setBlocked}
        />
      )}
      {blocked && (
        <PublishBlockedDialog
          blocked={blocked}
          onClose={() => setBlocked(null)}
        />
      )}
    </>
  );
}

/** One class in the picker: name and, in words, where it stands. */
function ClassTile({
  item,
  selected,
  onSelect,
}: {
  item: ExamClass;
  selected: boolean;
  onSelect: () => void;
}) {
  const state = classState(item);
  const Icon = state.icon;
  const result = item.result;
  const submitted =
    result && result.papers
      ? ((result.papers - result.unsubmitted_required) * 100) / result.papers
      : 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!result}
      aria-pressed={selected}
      className={cn(
        "hover:border-ring/60 grid min-h-16 content-start gap-1 rounded-lg border p-3 text-left transition-colors disabled:cursor-default disabled:opacity-60 disabled:hover:border-border",
        selected
          ? "border-ring bg-ring/5 ring-ring/30 ring-2"
          : state.step === "ready"
            ? toneSurfaceClass.brand
            : "bg-card",
      )}
    >
      <span className="truncate font-semibold">{item.class_level_name}</span>
      <span
        className={cn(
          "flex items-center gap-1.5 text-xs font-medium",
          toneTextClass[state.tone],
        )}
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{state.label}</span>
      </span>
      {state.step === "waiting" && (
        <ProgressBar
          size="sm"
          value={submitted}
          label={`${item.class_level_name} papers submitted`}
          className="mt-1"
        />
      )}
      {item.subjects_incomplete > 0 && (
        <span className={cn("text-xs", toneTextClass.warning)}>
          {item.subjects_incomplete} missing subjects
        </span>
      )}
    </button>
  );
}
