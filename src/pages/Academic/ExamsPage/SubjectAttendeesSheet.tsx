import { useMarks } from "@/api/hooks/useAssessments";
import type { EntryProgressRow, StudentMarkRow } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FilterSelect } from "@/components/FilterSelect";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { ratingLabel } from "@/pages/Teacher/ResultsPage/ratings";
import { placeName } from "@/utils/sections";
import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

function markStatus(row: StudentMarkRow) {
  if (row.entry_status === "pending") return <StatusBadge tone="neutral">Pending</StatusBadge>;
  if (row.entry_status === "absent") return <StatusBadge tone="warning">Absent</StatusBadge>;
  if (row.entry_status === "exempt") return <StatusBadge tone="neutral">Exempt</StatusBadge>;
  return <StatusBadge tone="success">Entered</StatusBadge>;
}

export function SubjectAttendeesSheet({
  examId,
  className,
  subjectName,
  sections,
  canEnterMarks,
  onClose,
}: {
  examId: string;
  className: string;
  subjectName: string;
  sections: EntryProgressRow[];
  canEnterMarks: boolean;
  onClose: () => void;
}) {
  const [sectionId, setSectionId] = useState(sections[0].class_section_id);
  const [search, setSearch] = useState("");
  const selected = sections.find((row) => row.class_section_id === sectionId) ?? sections[0];
  const marks = useMarks(examId, selected.class_section_id, selected.subject_id);
  const query = search.trim().toLowerCase();
  const attendees = (marks.data?.items ?? []).filter((row) =>
    !query || `${row.name} ${row.admission_number ?? ""} ${row.roll_number ?? ""}`.toLowerCase().includes(query)
  );

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">{subjectName} attendees</SheetTitle>
          <SheetDescription>{placeName(className, selected.class_section_name)} · {selected.entered} of {selected.total} marks entered</SheetDescription>
        </SheetHeader>
        <div className="flex flex-wrap items-center gap-3 border-b px-6 py-4">
          <SearchInput className="min-w-0 flex-1" placeholder="Search name, student ID or roll" value={search} onChange={(event) => setSearch(event.target.value)} />
          {sections.length > 1 && (
            <FilterSelect
              label="Section"
              value={selected.class_section_id}
              onValueChange={setSectionId}
              options={sections.map((row) => ({ value: row.class_section_id, label: placeName(className, row.class_section_name) }))}
            />
          )}
          {canEnterMarks && (
            <Button size="sm" asChild>
              <Link
                to="/marks-entry"
                search={{ exam_id: examId, section_id: selected.class_section_id, subject_id: selected.subject_id }}
              >
                Go to mark entry <IconArrowRight />
              </Link>
            </Button>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <QueryState query={marks} label="attendees" loadingClassName="m-6 h-48">
            {marks.data && (
              attendees.length ? (
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground sticky top-0 text-left text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Roll</th>
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendees.map((row) => (
                      <tr key={row.student_id} className="border-t">
                        <td className="px-5 py-3 tabular-nums">{row.roll_number ?? "—"}</td>
                        <td className="px-5 py-3"><span className="font-medium">{row.name}</span><span className="text-muted-foreground block text-xs">{row.admission_number}</span></td>
                        <td className="px-5 py-3">{markStatus(row)}</td>
                        <td className="px-5 py-3 text-right tabular-nums">
                          {row.rating ? ratingLabel(row.rating) : row.marks_obtained === null ? "—" : `${row.marks_obtained} / ${marks.data.exam_subject.full_marks}`}
                          {row.parts && <span className="text-muted-foreground block text-xs">{Object.entries(row.parts).filter(([, value]) => value !== null).map(([part, value]) => `${part}: ${value}`).join(" · ")}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="text-muted-foreground p-8 text-center text-sm">{query ? "No attendees match your search." : "No attendees in this section."}</p>
            )}
          </QueryState>
        </div>
      </SheetContent>
    </Sheet>
  );
}
