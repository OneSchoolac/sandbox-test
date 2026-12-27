import {
  getFamilyResults,
  getStudentResultCorrections,
  type FamilyChild,
  type FamilyResult,
} from "@/api/services/resultsService";
import Button from "@/components/common/Button";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { Mascot } from "@/components/Mascot";
import { examLabel, formatMark } from "@/components/Marksheet/utils";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { initialsOf } from "@/lib/identity";
import { toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useContent } from "@/i18n/content";
import {
  formatCount,
  formatDateIn,
  formatGpa,
  localizedDigits,
} from "@/i18n/format";
import {
  IconChevronRight,
  IconCircleCheck,
  IconClockHour4,
  IconFileText,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { MarksheetDialog } from "../shared/MarksheetDialog";

/** Same words as the marksheet; an info icon, not an alarm, for a failed result. */
const outcome = {
  pass: { tone: "success", icon: IconCircleCheck },
  fail: { tone: "danger", icon: IconInfoCircle },
  pending: { tone: "neutral", icon: IconClockHour4 },
} as const;

const date = (iso: string) => formatDateIn(iso, "d MMM yyyy");
const marks = (obtained: number | string, full: number | string) =>
  localizedDigits(`${formatMark(obtained)}/${formatMark(full)}`);

const yearOf = (result: FamilyResult) =>
  examLabel(result.name, result.academic_year_name);

/**
 * Guardians and students (PRD 08 P7). The answer comes first: the latest
 * result in large type (passed or not, GPA, total, position), one big button
 * to the full marksheet, then earlier results. Children at other schools are
 * reached with the school switcher.
 */
export default function FamilyResultsPage() {
  const { me } = useAuth();
  const { t } = useTranslation("results");
  const pick = useContent();
  const student = me?.role === "student";
  const query = useQuery({
    queryKey: ["results", "family"],
    queryFn: getFamilyResults,
  });
  const children = query.data?.items ?? [];
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<{
    child: FamilyChild;
    result: FamilyResult;
  } | null>(null);
  const child =
    children.find((item) => item.id === picked) ?? children[0] ?? null;
  const [latest, ...earlier] = child?.results ?? [];
  return (
    <Page>
      <PageHeader
        title={t("family.title")}
        description={
          student ? t("family.descStudent") : t("family.descGuardian")
        }
      />
      <QueryState
        query={query}
        label={t("family.loadLabel")}
        loadingClassName="h-64"
      >
        {children.length === 0 ? (
          <Empty
            text={
              student
                ? t("family.notLinkedStudent")
                : t("family.notLinkedGuardian")
            }
          />
        ) : (
          <>
            {children.length > 1 && (
              <div
                role="group"
                aria-label={t("family.chooseChild")}
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {children.map((item) => {
                  const active = item.id === child?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPicked(item.id)}
                      className={cn(
                        "bg-card hover:border-ring/60 flex min-h-14 shrink-0 items-center gap-3 rounded-full border py-2 pr-5 pl-2 text-left transition-colors",
                        active && "border-ring bg-ring/5 ring-ring/30 ring-2"
                      )}
                    >
                      <InitialsAvatar
                        initials={initialsOf(item.name)}
                        tone={active ? "brand" : "neutral"}
                        className="size-10"
                      />
                      <span>
                        <span className="block text-base font-semibold">
                          {pick(item.name, item.name_bn).split(" ")[0]}
                        </span>
                        <span className="text-muted-foreground block text-xs">
                          {[
                            pick(
                              item.class_level_name,
                              item.class_level_name_bn
                            ),
                            item.class_section_name,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {child && (
              <>
                <div>
                  <h2 className="text-xl font-semibold">
                    {pick(child.name, child.name_bn)}
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    {[
                      pick(child.class_level_name, child.class_level_name_bn),
                      child.class_section_name
                        ? t("family.section", {
                            name: child.class_section_name,
                          })
                        : null,
                      child.roll_number
                        ? t("family.roll", {
                            roll: formatCount(child.roll_number),
                          })
                        : null,
                      child.admission_number
                        ? t("family.id", { id: child.admission_number })
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {child.standing && (
                  <section className="rounded-xl border bg-card p-5 space-y-3">
                    <h3 className="font-semibold">{t("family.standing")}</h3>
                    <p className="text-sm">
                      {t("family.attendance")}:{" "}
                      {child.standing.attendance_percent ?? "—"}%
                      {child.standing.attendance_minimum_percent != null &&
                        ` / ${child.standing.attendance_minimum_percent}%`}
                    </p>
                    {child.standing.class_test_average.map((subject) => (
                      <p key={subject.name} className="text-sm">
                        {pick(subject.name, subject.name_bn)}:{" "}
                        {subject.average_percent}%
                      </p>
                    ))}
                    {child.standing.class_tests.length > 0 && (
                      <div className="border-t pt-2 space-y-1">
                        {child.standing.class_tests.map((test) => (
                          <p key={test.id} className="text-sm">
                            {pick(test.subject_name, test.subject_name_bn)} ·{" "}
                            {test.title || test.date}:{" "}
                            {test.status === "absent"
                              ? "—"
                              : `${test.marks}/${test.full_marks}`}
                          </p>
                        ))}
                      </div>
                    )}
                  </section>
                )}
                {!latest ? (
                  <Empty text={t("family.none")} />
                ) : (
                  <LatestResult
                    result={latest}
                    onOpen={() => setOpen({ child, result: latest })}
                  />
                )}
                <CorrectionHistory studentId={child.id} />
                {earlier.length > 0 && (
                  <section className="bg-card overflow-hidden rounded-xl border">
                    <h3 className="border-b px-5 py-3 text-base font-semibold">
                      {t("family.earlier")}
                    </h3>
                    <ul className="divide-y">
                      {earlier.map((result) => (
                        <li key={result.exam_id}>
                          <EarlierRow
                            result={result}
                            onOpen={() => setOpen({ child, result })}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </>
        )}
      </QueryState>
      {open && (
        <MarksheetDialog
          studentId={open.child.id}
          examId={open.result.exam_id}
          title={pick(open.child.name, open.child.name_bn)}
          onClose={() => setOpen(null)}
        />
      )}
    </Page>
  );
}

function CorrectionHistory({ studentId }: { studentId: string }) {
  const query = useQuery({ queryKey: ["result-corrections", studentId], queryFn: () => getStudentResultCorrections(studentId) });
  if (query.isError) return <p role="alert" className="text-sm text-destructive">Result correction history could not be loaded.</p>;
  if (!query.data?.items.length) return null;
  return <section className="rounded-xl border bg-card p-5"><h3 className="font-semibold">Result corrections</h3><p className="mt-1 text-sm text-muted-foreground">Approved changes to published exam results, with the mark before and after.</p><ul className="mt-3 divide-y">{query.data.items.map((item) => <li key={item.id} className="py-3 text-sm"><strong>{item.exam_name} · {item.subject_name}</strong><p>{item.part.replace("_", " ")}: {item.before ?? "—"} → {item.after ?? "—"}</p><p className="text-muted-foreground">Approved {new Date(item.decided_at).toLocaleString()}</p></li>)}</ul></section>;
}

function LatestResult({
  result,
  onOpen,
}: {
  result: FamilyResult;
  onOpen: () => void;
}) {
  const { t } = useTranslation("results");
  const state = outcome[result.outcome];
  const Icon = state.icon;
  const gpa = result.scheme === "gpa" && result.gpa !== null;
  const failed =
    result.outcome === "fail" && result.failed_subjects
      ? t("family.failedIn", { count: result.failed_subjects })
      : null;
  return (
    <section
      aria-label={t("family.latest")}
      className="bg-card grid gap-5 rounded-xl border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-sm font-medium">
            {t("family.latest")}
          </p>
          <h3 className="text-lg font-semibold">{yearOf(result)}</h3>
          {result.published_at && (
            <p className="text-muted-foreground text-sm">
              {t("family.published", { date: date(result.published_at) })}
            </p>
          )}
        </div>
        {result.corrected_at && (
          <StatusBadge tone="warning">
            {t("family.corrected", { date: date(result.corrected_at) })}
          </StatusBadge>
        )}
      </div>
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border p-4",
          toneSurfaceClass[state.tone]
        )}
      >
        <Icon className={cn("size-8 shrink-0", toneTextClass[state.tone])} />
        <div>
          <p className={cn("text-2xl font-bold", toneTextClass[state.tone])}>
            {t(`family.outcome.${result.outcome}`)}
          </p>
          {failed && <p className="text-sm">{failed}</p>}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {gpa ? (
          <Big
            label={t("family.gpa")}
            value={formatGpa(Number(result.gpa))}
            note={
              result.grade
                ? t("family.gradeNote", { grade: result.grade })
                : undefined
            }
          />
        ) : (
          result.grade && <Big label={t("family.grade")} value={result.grade} />
        )}
        <Big
          label={t("family.totalMarks")}
          value={marks(result.total_obtained, result.total_full)}
        />
        {result.positions?.class ? (
          <Big
            label={t("family.position")}
            value={formatCount(result.positions.class)}
            note={[
              t("family.inClass"),
              result.positions.section
                ? t("family.inSection", {
                    position: formatCount(result.positions.section),
                  })
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          />
        ) : null}
      </dl>
      <Button
        size="lg"
        className="h-12 w-full text-base sm:w-fit"
        onClick={onOpen}
      >
        <IconFileText className="size-5" />
        {t("family.seeMarksheet")}
      </Button>
    </section>
  );
}

function Big({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <div>
      <dt className="text-muted-foreground text-sm">{label}</dt>
      <dd className="text-3xl font-bold tracking-tight tabular-nums">
        {value}
      </dd>
      {note && <dd className="text-muted-foreground text-sm">{note}</dd>}
    </div>
  );
}

function EarlierRow({
  result,
  onOpen,
}: {
  result: FamilyResult;
  onOpen: () => void;
}) {
  const { t } = useTranslation("results");
  const state = outcome[result.outcome];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover:bg-muted/40 flex min-h-16 w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{yearOf(result)}</span>
        <span className="text-muted-foreground block text-sm">
          {[
            result.published_at
              ? t("family.published", { date: date(result.published_at) })
              : null,
            result.positions?.class
              ? t("family.positionInClass", {
                  position: formatCount(result.positions.class),
                })
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span className="text-base font-semibold tabular-nums">
        {result.scheme === "gpa" && result.gpa !== null
          ? `GPA ${formatGpa(Number(result.gpa))}`
          : (result.grade ?? marks(result.total_obtained, result.total_full))}
      </span>
      <StatusBadge tone={state.tone}>
        {t(`family.outcome.${result.outcome}`)}
      </StatusBadge>
      <IconChevronRight className="text-muted-foreground size-5" />
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="bg-card flex flex-col items-center gap-4 rounded-xl border p-8 text-center sm:flex-row sm:text-left">
      <Mascot size="sm" />
      <p className="text-muted-foreground max-w-prose text-base">{text}</p>
    </div>
  );
}
