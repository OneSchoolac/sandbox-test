import type { TeacherResultPaperSummary } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import type { Tone } from "@/lib/tones";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { isHiddenSection } from "@/utils/sections";
import { Fragment } from "react";

type Paper = TeacherResultPaperSummary;
type SortKey = "class_subject" | "students" | "entered" | "status";

type PaperTableProps = {
  papers: Paper[];
  /** Group rows under a header per class (only while sorted by class). */
  grouped: boolean;
  sortBy: SortKey;
  sortOrder: "asc" | "desc";
  onSort: (key: SortKey) => void;
  statusOf: (paper: Paper) => { label: string; tone: Tone };
  deadline: string;
  onOpen: (paper: Paper) => void;
};

type ClassGroup = { id: string; name: string; papers: Paper[] };

function groupByClass(papers: Paper[]): ClassGroup[] {
  const groups: ClassGroup[] = [];
  for (const paper of papers) {
    let group = groups.find((item) => item.id === paper.class_level_id);
    if (!group) {
      group = { id: paper.class_level_id, name: paper.class_level_name, papers: [] };
      groups.push(group);
    }
    group.papers.push(paper);
  }
  return groups;
}

function SortButton({ label, active, order, onClick }: { label: string; active: boolean; order: "asc" | "desc"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="hover:text-foreground inline-flex items-center gap-1 uppercase">
      {label} <span aria-hidden="true">{active ? (order === "asc" ? "↑" : "↓") : "↕"}</span>
    </button>
  );
}

/** The teacher's class-subjects for one exam, grouped by class with each class's progress. */
export function PaperTable({ papers, grouped, sortBy, sortOrder, onSort, statusOf, deadline, onOpen }: PaperTableProps) {
  const groups = grouped ? groupByClass(papers) : [{ id: "all", name: "", papers }];
  const row = (paper: Paper) => {
    const status = statusOf(paper);
    const section = isHiddenSection(paper.class_section_name) ? null : paper.class_section_name;
    return (
      <tr key={`${paper.class_section_id}-${paper.subject_id}`} className="h-[56px] border-t border-border">
        <td className={cn("pr-4", grouped ? "pl-10" : "pl-6")}>
          <p className="font-semibold text-foreground">
            {paper.subject_name}
            <span className="ml-1.5 text-xs font-normal text-muted-foreground">{paper.subject_code}</span>
          </p>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {[grouped ? section && `Section ${section}` : [paper.class_level_name, section].filter(Boolean).join(" "), `${paper.students} students`].filter(Boolean).join(" · ")}
          </p>
        </td>
        <td className={cn("px-4 text-right font-medium tabular-nums", paper.pending === 0 && paper.students > 0 && toneTextClass.success)}>{paper.entered}/{paper.students}</td>
        <td className="px-4"><StatusBadge tone={status.tone} dot>{status.label}</StatusBadge></td>
        <td className="px-4 text-muted-foreground">{deadline}</td>
        <td className="px-6 text-right">
          <Button size="sm" variant={paper.locked ? "outline" : "default"} onClick={() => onOpen(paper)}>
            {paper.status === "reopened" ? "Correct" : paper.locked ? "Review" : paper.entered ? "Continue" : "Start"}
          </Button>
        </td>
      </tr>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead className="bg-muted/50 text-left text-[11px] tracking-[.04em] text-muted-foreground uppercase">
          <tr>
            <th className="px-6 py-3 font-semibold"><SortButton label="Class & subject" active={sortBy === "class_subject"} order={sortOrder} onClick={() => onSort("class_subject")} /></th>
            <th className="px-4 py-3 text-right font-semibold"><SortButton label="Done" active={sortBy === "entered"} order={sortOrder} onClick={() => onSort("entered")} /></th>
            <th className="px-4 py-3 font-semibold"><SortButton label="Status" active={sortBy === "status"} order={sortOrder} onClick={() => onSort("status")} /></th>
            <th className="px-4 py-3 font-semibold">Deadline</th>
            <th className="px-6 py-3"><span className="sr-only">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const entered = group.papers.reduce((sum, paper) => sum + paper.entered, 0);
            const students = group.papers.reduce((sum, paper) => sum + paper.students, 0);
            const submitted = group.papers.filter((paper) => paper.status === "submitted").length;
            const percent = students ? Math.round((entered / students) * 100) : 0;
            return (
              <Fragment key={group.id}>
                {grouped && (
                  <tr className="border-t border-border bg-muted/30">
                    <th scope="rowgroup" colSpan={5} className="px-6 py-2.5 text-left font-normal">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="font-semibold text-foreground">{group.name}</span>
                        <span className="text-xs text-muted-foreground">{group.papers.length} {group.papers.length === 1 ? "subject" : "subjects"} · {submitted} submitted</span>
                        <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-ring" style={{ width: `${percent}%` }} /></span>
                          <span className="tabular-nums">{entered}/{students} marks</span>
                        </span>
                      </div>
                    </th>
                  </tr>
                )}
                {group.papers.map(row)}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
