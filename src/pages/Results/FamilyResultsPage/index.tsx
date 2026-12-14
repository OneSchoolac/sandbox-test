import {
  getFamilyResults,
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
import { formatDate } from "@/pages/Academic/shared/utils";
import {
  IconChevronRight,
  IconCircleCheck,
  IconClockHour4,
  IconFileText,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MarksheetDialog } from "../shared/MarksheetDialog";

/** Same words as the marksheet; an info icon, not an alarm, for a failed result. */
const outcome = {
  pass: { tone: "success", label: "Passed", icon: IconCircleCheck },
  fail: { tone: "danger", label: "Failed", icon: IconInfoCircle },
  pending: { tone: "neutral", label: "Incomplete", icon: IconClockHour4 },
} as const;

const failedText = (result: FamilyResult) =>
  result.outcome === "fail" && result.failed_subjects
    ? `In ${result.failed_subjects} subject${result.failed_subjects === 1 ? "" : "s"}. The full marksheet shows which ones.`
    : null;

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
        title="Results"
        description={
          student
            ? "Your published exam results."
            : "Your children's published exam results at this school."
        }
      />
      <QueryState query={query} label="results" loadingClassName="h-64">
        {children.length === 0 ? (
          <Empty
            text={
              student
                ? "Your student record isn't linked to this login yet. Please contact the school office."
                : "No children are linked to your account at this school. Please contact the school office."
            }
          />
        ) : (
          <>
            {children.length > 1 && (
              <div
                role="group"
                aria-label="Choose a child"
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
                          {item.name.split(" ")[0]}
                        </span>
                        <span className="text-muted-foreground block text-xs">
                          {[item.class_level_name, item.class_section_name]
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
                  <h2 className="text-xl font-semibold">{child.name}</h2>
                  <p className="text-muted-foreground text-sm">
                    {[
                      child.class_level_name,
                      child.class_section_name
                        ? `Section ${child.class_section_name}`
                        : null,
                      child.roll_number ? `Roll ${child.roll_number}` : null,
                      child.admission_number
                        ? `ID ${child.admission_number}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {!latest ? (
                  <Empty text="No published results yet. They show here as soon as the school publishes them." />
                ) : (
                  <LatestResult
                    result={latest}
                    onOpen={() => setOpen({ child, result: latest })}
                  />
                )}
                {earlier.length > 0 && (
                  <section className="bg-card overflow-hidden rounded-xl border">
                    <h3 className="border-b px-5 py-3 text-base font-semibold">
                      Earlier results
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
          title={open.child.name}
          onClose={() => setOpen(null)}
        />
      )}
    </Page>
  );
}

function LatestResult({
  result,
  onOpen,
}: {
  result: FamilyResult;
  onOpen: () => void;
}) {
  const state = outcome[result.outcome];
  const Icon = state.icon;
  const gpa = result.scheme === "gpa" && result.gpa !== null;
  const failed = failedText(result);
  return (
    <section
      aria-label="Latest result"
      className="bg-card grid gap-5 rounded-xl border p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-sm font-medium">
            Latest result
          </p>
          <h3 className="text-lg font-semibold">{yearOf(result)}</h3>
          {result.published_at && (
            <p className="text-muted-foreground text-sm">
              Published {formatDate(result.published_at)}
            </p>
          )}
        </div>
        {result.corrected_at && (
          <StatusBadge tone="warning">
            Corrected {formatDate(result.corrected_at)}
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
            {state.label}
          </p>
          {failed && <p className="text-sm">{failed}</p>}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {gpa ? (
          <Big
            label="GPA"
            value={Number(result.gpa).toFixed(2)}
            note={result.grade ? `Grade ${result.grade}` : undefined}
          />
        ) : (
          result.grade && <Big label="Grade" value={result.grade} />
        )}
        <Big
          label="Total marks"
          value={`${formatMark(result.total_obtained)}/${formatMark(result.total_full)}`}
        />
        {result.positions?.class ? (
          <Big
            label="Position"
            value={`${result.positions.class}`}
            note={`in class${result.positions.section ? ` · ${result.positions.section} in section` : ""}`}
          />
        ) : null}
      </dl>
      <Button
        size="lg"
        className="h-12 w-full text-base sm:w-fit"
        onClick={onOpen}
      >
        <IconFileText className="size-5" />
        See full marksheet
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
              ? `Published ${formatDate(result.published_at)}`
              : null,
            result.positions?.class
              ? `Position ${result.positions.class} in class`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span className="text-base font-semibold tabular-nums">
        {result.scheme === "gpa" && result.gpa !== null
          ? `GPA ${Number(result.gpa).toFixed(2)}`
          : (result.grade ??
            `${formatMark(result.total_obtained)}/${formatMark(result.total_full)}`)}
      </span>
      <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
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
