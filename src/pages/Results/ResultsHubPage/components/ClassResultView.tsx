import {
  useEntryProgress,
  useRemindTeachers,
  useTabulation,
} from "@/api/hooks/useAssessments";
import type { ExamClass, ExamDetail } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { paperStatusLabel } from "@/pages/Academic/ExamsPage/paperStatus";
import { formatDate } from "@/pages/Academic/shared/utils";
import {
  IconAlertTriangle,
  IconBell,
  IconExternalLink,
  IconSend,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ResultSheet } from "../../shared/ResultSheet";
import { blockingPapers, classState, type HubTab } from "../utils";
import { CheckLog } from "./CheckLog";

type Props = {
  exam: ExamDetail;
  klass: ExamClass;
  tab: HubTab;
  onTab: (tab: HubTab) => void;
  onPublish: () => void;
};

const DAY = 24 * 60 * 60 * 1000;

/** One class of one exam: what to do next, then the marks sheet, analysis and check log. */
export function ClassResultView({ exam, klass, tab, onTab, onPublish }: Props) {
  const { me } = useAuth();
  const [sectionId, setSectionId] = useState("");
  const query = useTabulation(exam.id, klass.class_level_id, sectionId);
  const state = classState(klass);
  const context = {
    exam: exam.name,
    className: klass.class_level_name,
    school: me?.institute?.name,
  };

  return (
    <section
      aria-labelledby="class-result-title"
      className="bg-card overflow-hidden rounded-xl border"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-5 sm:px-6">
        <h2 id="class-result-title" className="text-xl font-semibold">
          {klass.class_level_name}
        </h2>
        <StatusBadge tone={state.tone} dot>
          {state.label}
        </StatusBadge>
        <span className="text-muted-foreground text-sm">
          {klass.sections.length} section
          {klass.sections.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="px-4 pt-4 pb-5 sm:px-6">
        <NextStep exam={exam} klass={klass} onPublish={onPublish} />
        {klass.subjects_incomplete > 0 && (
          <p
            className={cn(
              "mt-3 flex items-start gap-2 text-sm",
              toneTextClass.warning
            )}
          >
            <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
            {klass.subjects_incomplete} student
            {klass.subjects_incomplete === 1 ? " is" : "s are"} missing subject
            choices and left out of those papers. Complete them on the Students
            page.
          </p>
        )}
      </div>
      <div className="border-t">
        <ResultSheet
          query={query}
          tab={tab}
          onTab={onTab}
          section={{ value: sectionId, onChange: setSectionId }}
          context={context}
          checks={
            <CheckLog
              examId={exam.id}
              classLevelId={klass.class_level_id}
              published={!!klass.published_at}
            />
          }
        />
      </div>
    </section>
  );
}

/**
 * The one thing to do with this class now: chase papers, publish, or nothing
 * (published). Says why publishing is blocked instead of greying a button out.
 */
function NextStep({
  exam,
  klass,
  onPublish,
}: {
  exam: ExamDetail;
  klass: ExamClass;
  onPublish: () => void;
}) {
  const { can } = useAuth();
  const state = classState(klass);
  const canPublish = can("results:publish") && exam.status === "marks_entry";

  if (state.step === "published")
    return (
      <Banner tone="success" stack>
        <div>
          <p className="font-semibold">
            Published on {formatDate(klass.published_at!)}.
          </p>
          <p className="text-muted-foreground">
            Students and guardians can see this result. Marks are locked; to fix
            a mark, reopen the paper on the Exams page and it shows as
            &ldquo;Corrected&rdquo;.
          </p>
        </div>
      </Banner>
    );

  if (state.step === "ready")
    return (
      <Banner tone="brand">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Every paper is in.</p>
          <p className="text-muted-foreground">
            Check the marks sheet below. Publishing shows the result to students
            and guardians straight away and can&apos;t be undone.
          </p>
        </div>
        {canPublish && (
          <Button size="lg" onClick={onPublish}>
            <IconSend />
            Publish {klass.class_level_name}
          </Button>
        )}
      </Banner>
    );

  return <Waiting exam={exam} klass={klass} />;
}

function Waiting({ exam, klass }: { exam: ExamDetail; klass: ExamClass }) {
  const { can } = useAuth();
  const progress = useEntryProgress(exam.id, true);
  const remind = useRemindTeachers();
  const papers = blockingPapers(
    progress.data?.items ?? [],
    klass.class_level_id
  );
  const reminded =
    !!exam.last_reminder_at &&
    Date.now() - new Date(exam.last_reminder_at).getTime() < DAY;
  const result = klass.result!;
  const shown = papers.slice(0, 6);
  return (
    <Banner tone="warning" stack>
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            Can&apos;t publish yet:{" "}
            {result.pending_required
              ? `${result.pending_required} required mark${result.pending_required === 1 ? " is" : "s are"} missing`
              : `${result.unsubmitted_required} paper${result.unsubmitted_required === 1 ? " is" : "s are"} not submitted`}
            .
          </p>
          <p className="text-muted-foreground">
            {result.entered} of {result.total} marks entered. The class is ready
            once every teacher submits their paper.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can("results:publish") && exam.status === "marks_entry" && (
            <Button
              variant="outline"
              disabled={reminded || remind.isPending}
              onClick={() => remind.mutate(exam.id)}
            >
              <IconBell />
              {reminded ? "Reminded today" : "Remind teachers"}
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link to="/exams" search={{ exam_id: exam.id }}>
              <IconExternalLink />
              Open in Exams
            </Link>
          </Button>
        </div>
      </div>
      {shown.length > 0 && (
        <ul className="bg-card divide-y rounded-lg border">
          {shown.map((paper) => {
            const status = paperStatusLabel[paper.paper_status];
            return (
              <li
                key={`${paper.class_section_id}:${paper.subject_id}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm"
              >
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{paper.subject_name}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · Section {paper.class_section_name} ·{" "}
                    {paper.teacher_name ?? "No teacher assigned"}
                  </span>
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {paper.entered}/{paper.total} entered
                </span>
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
              </li>
            );
          })}
        </ul>
      )}
      {papers.length > shown.length && (
        <p className="text-muted-foreground text-xs">
          And {papers.length - shown.length} more on the Exams page.
        </p>
      )}
      {exam.last_reminder_at && (
        <p className="text-muted-foreground text-xs">
          Teachers last reminded{" "}
          {formatDate(exam.last_reminder_at, "d MMM, h:mm a")}. Reminders go to
          every teacher with an unsubmitted paper in this exam, once a day.
        </p>
      )}
    </Banner>
  );
}

function Banner({
  tone,
  stack = false,
  children,
}: {
  tone: "success" | "brand" | "warning";
  stack?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-lg border p-4 text-sm",
        toneSurfaceClass[tone],
        stack ? "grid gap-3" : "flex flex-wrap items-center gap-3"
      )}
    >
      {children}
    </div>
  );
}
