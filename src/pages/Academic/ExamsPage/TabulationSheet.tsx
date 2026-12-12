import { useTabulation } from "@/api/hooks/useAssessments";
import type { ExamDetail, TabulationCell } from "@/api/services/assessmentsService";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FilterSelect } from "@/components/FilterSelect";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { formatDate } from "@/pages/Academic/shared/utils";
import { useMemo, useState } from "react";

const num = (value: number | string | null | undefined) => {
  if (value === null || value === undefined) return "—";
  const n = Number(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
};

function Cell({ cell }: { cell: TabulationCell | undefined }) {
  if (!cell) return <span className="text-muted-foreground">·</span>;
  if (cell.entry_status === "pending") return <span className="text-muted-foreground">—</span>;
  if (cell.entry_status === "absent") return <StatusBadge tone="warning">Abs</StatusBadge>;
  if (cell.entry_status === "exempt") return <span className="text-muted-foreground text-xs">Exempt</span>;
  return (
    <span className={cn("tabular-nums", cell.passed === false && "text-destructive font-semibold")}>
      {num(cell.marks_obtained)}
      {cell.grade && <span className="text-muted-foreground ml-1 text-xs">{cell.grade}</span>}
    </span>
  );
}

/** Every candidate × subject for one class (admin marks sheet). */
export function TabulationSheet({ exam, classLevelId, onClose }: { exam: ExamDetail; classLevelId: string; onClose: () => void }) {
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");
  const query = useTabulation(exam.id, classLevelId, sectionId);
  const data = query.data;
  const klass = exam.classes.find((item) => item.class_level_id === classLevelId);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.items ?? []).filter((row) => !q || row.name.toLowerCase().includes(q) || (row.admission_number ?? "").toLowerCase().includes(q) || String(row.roll_number ?? "") === q);
  }, [data?.items, search]);
  const summary = data?.summary;
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-5xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">Marks sheet · {klass?.class_level_name}</SheetTitle>
          <SheetDescription>{exam.name} · {data?.published_at ? `Published ${formatDate(data.published_at)}` : "Not published yet: students and guardians can't see these marks."}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3 border-b px-6 py-4 md:flex-row md:items-center">
          <SearchInput className="min-w-0 flex-1 md:max-w-xs" placeholder="Name, admission no. or roll" value={search} onChange={(event) => setSearch(event.target.value)} />
          {(data?.sections.length ?? 0) > 1 && (
            <FilterSelect label="Section" value={sectionId || "all"} onValueChange={(value) => setSectionId(value === "all" ? "" : value)}
              options={[{ value: "all", label: "All sections", short: "All" }, ...(data?.sections ?? []).map((section) => ({ value: section.id, label: section.name }))]} />
          )}
          {summary && (
            <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs md:ml-auto">
              <span><b className="text-foreground">{summary.students}</b> students</span>
              <span><b className="text-foreground">{summary.pass}</b> passed</span>
              <span><b className="text-foreground">{summary.fail}</b> failed</span>
              <span><b className="text-foreground">{summary.pending}</b> incomplete</span>
              {summary.average_percent !== null && <span>Average <b className="text-foreground">{num(summary.average_percent)}%</b></span>}
              {summary.highest_percent !== null && <span>Highest <b className="text-foreground">{num(summary.highest_percent)}%</b></span>}
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <QueryState query={query} label="marks sheet" loadingClassName="m-6 h-64">
            {data && (
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground sticky top-0 z-10 text-left text-xs">
                  <tr>
                    <th className="bg-muted sticky left-0 px-4 py-3 font-semibold uppercase">Roll</th>
                    <th className="px-4 py-3 font-semibold uppercase">Student</th>
                    {data.subjects.map((subject) => <th key={subject.id} className="px-3 py-3 text-right font-semibold" title={subject.name}>{subject.code}<span className="block font-normal normal-case">/{num(subject.full_marks)}</span></th>)}
                    <th className="px-4 py-3 text-right font-semibold uppercase">Total</th>
                    <th className="px-4 py-3 text-right font-semibold uppercase">%</th>
                    <th className="px-4 py-3 font-semibold uppercase">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.student_id} className="border-t">
                      <td className="bg-card sticky left-0 px-4 py-3 tabular-nums">{row.roll_number ?? "—"}</td>
                      <td className="px-4 py-3"><p className="font-medium">{row.name}</p><p className="text-muted-foreground text-xs">{[row.class_section_name, row.admission_number].filter(Boolean).join(" · ")}</p></td>
                      {data.subjects.map((subject) => <td key={subject.id} className="px-3 py-3 text-right"><Cell cell={row.marks[subject.id]} /></td>)}
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{num(row.total_obtained)}/{num(row.total_full)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{row.percent === null ? "—" : num(row.percent)}</td>
                      <td className="px-4 py-3">{row.outcome === "pass" ? <StatusBadge tone="success">Pass</StatusBadge> : row.outcome === "fail" ? <StatusBadge tone="danger">Fail · {row.failed_subjects}</StatusBadge> : <StatusBadge tone="neutral">{row.pending_subjects} pending</StatusBadge>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {data && rows.length === 0 && <p className="text-muted-foreground p-8 text-center text-sm">No students match.</p>}
          </QueryState>
        </div>
      </SheetContent>
    </Sheet>
  );
}
