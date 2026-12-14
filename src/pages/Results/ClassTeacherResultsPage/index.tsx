import {
  getClassTeacherResults,
  getClassTeacherSheet,
  type ClassTeacherSection,
} from "@/api/services/resultsService";
import Button from "@/components/common/Button";
import { FilterSelect } from "@/components/FilterSelect";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { QueryState } from "@/components/QueryState";
import { toneTextClass } from "@/lib/tones";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { formatDate } from "@/pages/Academic/shared/utils";
import { examLabel } from "@/components/Marksheet/utils";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { HubTab } from "../ResultsHubPage/utils";
import { ResultSheet } from "../shared/ResultSheet";

const sectionState = (section: ClassTeacherSection) =>
  section.published_at
    ? {
        tone: "success" as const,
        label: `Published ${formatDate(section.published_at)}`,
      }
    : section.ready
      ? { tone: "brand" as const, label: "Every paper in" }
      : {
          tone: "warning" as const,
          label: `${section.submitted} of ${section.papers} papers in`,
        };

/**
 * Class teachers (PRD 08 P6): their sections' full results, read-only, once
 * every paper is submitted, before or after publishing.
 */
export default function ClassTeacherResultsPage() {
  const query = useQuery({
    queryKey: ["results", "class-teacher"],
    queryFn: getClassTeacherResults,
  });
  const exams = query.data?.items ?? [];
  const [examId, setExamId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);
  const exam =
    exams.find((item) => item.exam_id === examId) ?? exams[0] ?? null;
  const section =
    exam?.sections.find((item) => item.id === sectionId) ??
    exam?.sections.find((item) => item.ready) ??
    exam?.sections[0] ??
    null;
  return (
    <Page>
      <PageHeader
        title="Class results"
        description="The full result of the sections you're class teacher of, once every paper is submitted."
        actions={
          exams.length > 0 &&
          exam && (
            <FilterSelect
              label="Exam"
              className="min-w-56"
              value={exam.exam_id}
              onValueChange={(value) => {
                setExamId(value);
                setSectionId(null);
              }}
              options={exams.map((item) => ({
                value: item.exam_id,
                label: examLabel(item.exam_name, item.academic_year_name),
              }))}
            />
          )
        }
      />
      <QueryState query={query} label="class results" loadingClassName="h-64">
        {!exam ? (
          <div className="grid justify-items-center gap-3 rounded-xl border bg-card p-8 text-center text-sm">
            <p className="text-muted-foreground">
              You aren&apos;t class teacher of a section in an exam with marks
              open. Subject marks are on Marks entry.
            </p>
            <Button variant="outline" asChild>
              <Link to="/marks-entry">Go to Marks entry</Link>
            </Button>
          </div>
        ) : (
          <>
            {exam.sections.length > 1 && (
              <div
                role="group"
                aria-label="Your sections"
                className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
              >
                {exam.sections.map((item) => {
                  const state = sectionState(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={item.id === section?.id}
                      onClick={() => setSectionId(item.id)}
                      className={cn(
                        "bg-card hover:border-ring/60 grid gap-1 rounded-lg border p-3 text-left transition-colors",
                        item.id === section?.id &&
                          "border-ring bg-ring/5 ring-ring/30 ring-2"
                      )}
                    >
                      <span className="truncate font-semibold">
                        {item.class_level_name} · {item.name}
                      </span>
                      <span
                        className={cn(
                          "truncate text-xs font-medium",
                          toneTextClass[state.tone]
                        )}
                      >
                        {state.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {section &&
              (section.ready ? (
                <SectionSheet
                  key={`${exam.exam_id}:${section.id}`}
                  examId={exam.exam_id}
                  section={section}
                />
              ) : (
                <section className="bg-card grid gap-3 rounded-xl border p-6">
                  <h2 className="text-xl font-semibold">
                    {section.class_level_name} · {section.name}
                  </h2>
                  <p className="text-base">
                    <b className="tabular-nums">
                      {section.submitted} of {section.papers}
                    </b>{" "}
                    papers submitted
                  </p>
                  <ProgressBar
                    value={
                      section.papers
                        ? (section.submitted * 100) / section.papers
                        : 0
                    }
                    label="Papers submitted"
                    className="max-w-md"
                  />
                  <p className="text-muted-foreground text-sm">
                    The full result shows here as soon as every subject teacher
                    submits their paper. Nothing to do on your side.
                  </p>
                </section>
              ))}
          </>
        )}
      </QueryState>
    </Page>
  );
}

function SectionSheet({
  examId,
  section,
}: {
  examId: string;
  section: ClassTeacherSection;
}) {
  const { me } = useAuth();
  const query = useQuery({
    queryKey: ["results", "class-teacher", examId, section.id],
    queryFn: () => getClassTeacherSheet(examId, section.id),
  });
  const [tab, setTab] = useState<HubTab>("sheet");
  return (
    <section className="bg-card overflow-hidden rounded-xl border">
      <div className="px-4 pt-5 pb-1 sm:px-6">
        <h2 className="text-xl font-semibold">
          {section.class_level_name} · {section.name}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {section.published_at
            ? `Published on ${formatDate(section.published_at)}. Students and guardians can see it.`
            : "Every paper is in. Only staff can see this until the office publishes it."}
        </p>
      </div>
      <ResultSheet
        query={query}
        tab={tab}
        onTab={setTab}
        context={{
          exam: query.data?.exam_name ?? "",
          className: section.class_level_name ?? "",
          school: me?.institute?.name,
        }}
      />
    </section>
  );
}
