import type { ApiResultRow } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconChevronDown, IconFileText, IconLayoutGrid, IconList, IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { formatDate } from "../../shared/utils";
import { examTypeLabel, num, overviewOf, type ExamResult } from "./resultHistory";

type ResultsQuery = {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  refetch: () => unknown;
  data?: { items: ApiResultRow[] };
};

type View = "grid" | "list";

const outcomeBadge = (exam: ExamResult) =>
  exam.failed || exam.absent
    ? <StatusBadge tone="danger">{exam.failed + exam.absent} not passed</StatusBadge>
    : <StatusBadge tone="success">All passed</StatusBadge>;

const published = (exam: ExamResult) => (exam.publishedAt ? `Published ${formatDate(exam.publishedAt.slice(0, 10))}` : "Published");

function SubjectTable({ rows }: { rows: ApiResultRow[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-muted-foreground border-b text-left text-xs font-semibold tracking-wide uppercase">
          <th className="pb-2 font-semibold">Subject</th>
          <th className="pb-2 text-right font-semibold">Marks</th>
          <th className="pb-2 text-right font-semibold">Grade</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((row) => (
          <tr key={row.subject_id}>
            <td className="py-2"><span className="text-muted-foreground mr-2 font-mono text-xs">{row.subject_code}</span>{row.subject_name}</td>
            <td className={cn("py-2 text-right tabular-nums", row.outcome === "fail" && "text-destructive font-semibold")}>
              {row.entry_status === "absent" ? "Absent" : row.entry_status === "exempt" ? "Exempt" : `${num(row.marks_obtained)}/${num(row.full_marks)}`}
            </td>
            <td className="py-2 text-right">{row.grade ?? "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ExamCard({ exam, onOpen }: { exam: ExamResult; onOpen: (examId: string) => void }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold">{exam.name}</h3>
          <p className="text-muted-foreground text-xs">{[exam.type && examTypeLabel[exam.type], exam.section, published(exam)].filter(Boolean).join(" · ")}</p>
        </div>
        <p className="text-2xl font-bold tabular-nums">{exam.percent === null ? "—" : `${num(exam.percent)}%`}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Total <b className="text-foreground tabular-nums">{num(exam.obtained)}/{num(exam.full)}</b></span>
        {outcomeBadge(exam)}
        <Button variant="outline" size="sm" className="ml-auto" onClick={() => onOpen(exam.id)}><IconFileText />Marksheet</Button>
      </div>
      <SubjectTable rows={exam.rows} />
    </article>
  );
}

function ExamListRow({ exam, onOpen }: { exam: ExamResult; onOpen: (examId: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <tr className="border-t">
        <td className="px-4 py-3"><p className="font-medium">{exam.name}</p><p className="text-muted-foreground text-xs">{[exam.type && examTypeLabel[exam.type], exam.section].filter(Boolean).join(" · ")}</p></td>
        <td className="text-muted-foreground px-4 py-3">{exam.publishedAt ? formatDate(exam.publishedAt.slice(0, 10)) : "—"}</td>
        <td className="px-4 py-3 text-right tabular-nums">{num(exam.obtained)}/{num(exam.full)}</td>
        <td className="px-4 py-3 text-right font-semibold tabular-nums">{exam.percent === null ? "—" : `${num(exam.percent)}%`}</td>
        <td className="px-4 py-3 text-right tabular-nums">{exam.passed}/{exam.rows.length}</td>
        <td className="px-4 py-3">{outcomeBadge(exam)}</td>
        <td className="px-4 py-3 text-right whitespace-nowrap">
          <Button variant="ghost" size="sm" onClick={() => onOpen(exam.id)}><IconFileText />Marksheet</Button>
          <Button variant="ghost" size="icon" aria-expanded={open} onClick={() => setOpen(!open)}>
            <IconChevronDown className={cn("transition-transform", open && "rotate-180")} />
            <span className="sr-only">{open ? "Hide subjects" : "Show subjects"}</span>
          </Button>
        </td>
      </tr>
      {open && <tr><td colSpan={7} className="bg-muted/30 px-4 py-3"><SubjectTable rows={exam.rows} /></td></tr>}
    </>
  );
}

/** Student profile › Results (owner decision 2026-12-12): every published
 * exam, newest first, as cards or a list, with an overview. Percentages are
 * marks over full marks; GPA waits for its rules (PRD 08 R8). */
export function ResultsHistory({ results, onOpenMarksheet }: { results: ResultsQuery; onOpenMarksheet: (examId: string) => void }) {
  const [view, setView] = useState<View>("grid");
  const overview = useMemo(() => overviewOf(results.data?.items ?? []), [results.data?.items]);
  const { exams, latest } = overview;
  const chart = [...exams].filter((exam) => exam.percent !== null).reverse().slice(-8);
  return (
    <QueryState query={results} label="results" loadingClassName="h-64">
      {exams.length === 0 ? (
        <p className="text-muted-foreground bg-muted/40 rounded-xl border px-4 py-12 text-center text-sm">No published results yet. They show here once the school publishes this student's class.</p>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Latest exam" value={latest?.percent === null || !latest ? "—" : `${num(latest.percent)}%`}
              hint={<span className="flex items-center gap-1">{overview.change !== null && (overview.change >= 0 ? <IconTrendingUp className={cn("size-4", toneTextClass.success)} /> : <IconTrendingDown className="text-destructive size-4" />)}{latest?.name}{overview.change !== null && ` · ${overview.change >= 0 ? "+" : ""}${num(overview.change)} pts`}</span>} />
            <StatCard label="Average" value={overview.average === null ? "—" : `${num(overview.average)}%`} hint={`Across ${exams.length} published exam${exams.length === 1 ? "" : "s"}`} />
            <StatCard label="Best exam" value={overview.best?.percent == null ? "—" : `${num(overview.best.percent)}%`} hint={overview.best?.name ?? "—"} />
            <StatCard label="Subjects passed" value={overview.passRate === null ? "—" : `${num(overview.passRate)}%`} hint="Of every paper sat, all exams" />
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <section className="rounded-xl border bg-card p-5">
              <h3 className="text-sm font-semibold">Percentage by exam</h3>
              <div className="mt-4 flex h-40 items-end gap-3" role="list">
                {chart.map((exam) => (
                  <div key={exam.id} role="listitem" className="flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${exam.name}: ${num(exam.percent)}%`}>
                    <span className="text-xs font-semibold tabular-nums">{num(exam.percent)}%</span>
                    <div className="bg-muted flex h-28 w-full max-w-12 items-end overflow-hidden rounded-md"><div className="bg-chart-1 w-full rounded-md" style={{ height: `${exam.percent ?? 0}%` }} /></div>
                    <span className="text-muted-foreground w-full truncate text-center text-xs">{exam.name}</span>
                  </div>
                ))}
              </div>
            </section>
            <section className="grid content-start gap-3 rounded-xl border bg-card p-5 text-sm">
              <h3 className="font-semibold">Subjects across exams</h3>
              {overview.strongest && overview.weakest ? (
                <>
                  <div><p className="text-muted-foreground text-xs">Strongest</p><p className="font-medium">{overview.strongest.name} · {num(overview.strongest.percent)}%</p></div>
                  <div><p className="text-muted-foreground text-xs">Needs attention</p><p className="font-medium">{overview.weakest.name} · {num(overview.weakest.percent)}%</p></div>
                  <p className="text-muted-foreground text-xs">Average marks as a percentage of full marks.</p>
                </>
              ) : <p className="text-muted-foreground">Shows once there are marks in more than one subject.</p>}
            </section>
          </div>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold">Results history <span className="text-muted-foreground font-normal">· newest first</span></h3>
            <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="View">
              {([["grid", IconLayoutGrid, "Grid"], ["list", IconList, "List"]] as const).map(([value, Icon, label]) => (
                <button key={value} type="button" aria-pressed={view === value} onClick={() => setView(value)} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold", view === value ? "bg-background shadow-xs" : "text-muted-foreground")}>
                  <Icon className="size-4" />{label}
                </button>
              ))}
            </div>
          </div>
          {view === "grid" ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{exams.map((exam) => <ExamCard key={exam.id} exam={exam} onOpen={onOpenMarksheet} />)}</div>
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-card">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
                  <tr>{["Exam", "Published", "Total", "%", "Passed", "Result", ""].map((label, i) => <th key={label || i} className={cn("px-4 py-3 font-semibold uppercase", i >= 2 && i <= 4 && "text-right")}>{label}</th>)}</tr>
                </thead>
                <tbody>{exams.map((exam) => <ExamListRow key={exam.id} exam={exam} onOpen={onOpenMarksheet} />)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </QueryState>
  );
}
