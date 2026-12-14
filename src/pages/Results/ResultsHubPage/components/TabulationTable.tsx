import type {
  Tabulation,
  TabulationCell,
  TabulationRow,
} from "@/api/services/assessmentsService";
import { SortHeader } from "@/components/DataTable/SortHeader";
import { formatMark as num } from "@/components/Marksheet/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { useRollSort } from "@/hooks/useRollSort";
import { ariaSort } from "@/lib/rollSort";
import { cn } from "@/lib/utils";
import { ratingLabel } from "@/pages/Teacher/ResultsPage/ratings";

function Cell({ cell }: { cell: TabulationCell | undefined }) {
  if (!cell)
    return (
      <span className="text-muted-foreground" title="Doesn't take this subject">
        ·
      </span>
    );
  if (cell.entry_status === "pending")
    return (
      <span className="text-muted-foreground" title="Not entered">
        —
      </span>
    );
  if (cell.entry_status === "absent")
    return <StatusBadge tone="danger">Absent</StatusBadge>;
  if (cell.entry_status === "exempt")
    return <span className="text-muted-foreground text-xs">Exempt</span>;
  if (cell.rating)
    return (
      <span className="text-xs font-medium">{ratingLabel(cell.rating)}</span>
    );
  const failed = cell.passed === false;
  return (
    <span
      className={cn(
        "inline-flex items-baseline gap-1 rounded px-1 tabular-nums",
        failed && "bg-destructive/10 text-destructive font-semibold"
      )}
    >
      {num(cell.marks_obtained)}
      {cell.grade && (
        <span
          className={cn(
            "text-xs",
            failed ? "font-bold" : "text-muted-foreground"
          )}
        >
          {cell.grade}
        </span>
      )}
    </span>
  );
}

const positionCell = (value: number | null) =>
  value === null ? (
    <span className="text-muted-foreground">—</span>
  ) : (
    <span className="font-semibold">{value}</span>
  );

/**
 * Every candidate × subject for one class, with GPA, result and positions.
 * Clicking a row opens that student's report card. Failed marks are tinted and
 * bold so they stand out without relying on colour alone.
 */
export function TabulationTable({
  sheet,
  rows,
  onOpenStudent,
}: {
  sheet: Tabulation;
  rows: TabulationRow[];
  onOpenStudent: (row: TabulationRow) => void;
}) {
  const rollSort = useRollSort(
    rows,
    (row) => row.roll_number,
    (row) => row.class_section_name
  );
  const gpa = sheet.result_scheme === "gpa";
  return (
    <table className="w-full text-sm">
      <thead className="bg-muted text-muted-foreground sticky top-0 z-10 text-left text-xs">
        <tr>
          <th
            className="bg-muted sticky left-0 z-10 px-4 py-3 font-semibold"
            aria-sort={ariaSort(rollSort.direction)}
          >
            <SortHeader
              label="Roll"
              direction={rollSort.direction}
              onToggle={rollSort.toggle}
            />
          </th>
          <th className="min-w-44 px-4 py-3 font-semibold">Student</th>
          {sheet.subjects.map((subject) => (
            <th
              key={subject.id}
              className="px-3 py-3 text-right align-bottom font-semibold"
              title={`${subject.name} (${subject.code}), out of ${num(subject.full_marks)}`}
            >
              <span className="text-foreground/80 ml-auto line-clamp-2 block max-w-24 min-w-14 leading-tight">
                {subject.name}
              </span>
              <span className="block font-normal">
                /{num(subject.full_marks)}
              </span>
            </th>
          ))}
          <th className="px-4 py-3 text-right align-bottom font-semibold">
            Total
          </th>
          {gpa && (
            <th
              className="px-4 py-3 text-right align-bottom font-semibold"
              title="With the 4th-subject bonus; without it below"
            >
              GPA
            </th>
          )}
          <th className="px-4 py-3 align-bottom font-semibold">Result</th>
          <th
            className="px-3 py-3 text-right align-bottom font-semibold"
            title="Position in the section. Passed students only."
          >
            Section
            <span className="block font-normal">position</span>
          </th>
          <th
            className="px-4 py-3 text-right align-bottom font-semibold"
            title="Position in the whole class. Passed students only."
          >
            Class
            <span className="block font-normal">position</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rollSort.sorted.map((row) => (
          <tr
            key={row.student_id}
            className="group hover:bg-muted/50 cursor-pointer border-t"
            onClick={() => onOpenStudent(row)}
          >
            <td className="bg-card group-hover:bg-muted sticky left-0 px-4 py-3 font-medium tabular-nums">
              {row.roll_number ?? "—"}
            </td>
            <td className="px-4 py-3">
              <button
                type="button"
                className="hover:text-ring text-left font-medium hover:underline"
                onClick={(event) => {
                  event.stopPropagation();
                  onOpenStudent(row);
                }}
              >
                {row.name}
                <span className="sr-only">: open report card</span>
              </button>
              <p className="text-muted-foreground text-xs">
                {[row.class_section_name, row.admission_number]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </td>
            {sheet.subjects.map((subject) => (
              <td key={subject.id} className="px-3 py-3 text-right">
                <Cell cell={row.marks[subject.id]} />
              </td>
            ))}
            <td className="px-4 py-3 text-right tabular-nums">
              <span className="font-semibold">{num(row.total_obtained)}</span>
              <span className="text-muted-foreground">
                /{num(row.total_full)}
              </span>
              {row.percent !== null && (
                <span className="text-muted-foreground block text-xs">
                  {num(row.percent)}%
                </span>
              )}
            </td>
            {gpa && (
              <td className="px-4 py-3 text-right tabular-nums">
                {row.result.gpa === null ? (
                  "—"
                ) : (
                  <>
                    <b>{Number(row.result.gpa).toFixed(2)}</b>
                    <span className="text-muted-foreground ml-1 text-xs">
                      {row.result.grade}
                    </span>
                  </>
                )}
                {row.result.gpa_without_fourth !== null &&
                  row.result.gpa_without_fourth !== row.result.gpa && (
                    <span className="text-muted-foreground block text-xs">
                      {Number(row.result.gpa_without_fourth).toFixed(2)} without
                      4th
                    </span>
                  )}
              </td>
            )}
            <td className="px-4 py-3 whitespace-nowrap">
              {row.outcome === "pass" ? (
                <StatusBadge tone="success">Passed</StatusBadge>
              ) : row.outcome === "fail" ? (
                <StatusBadge tone="danger">
                  Failed in {row.failed_subjects}
                </StatusBadge>
              ) : (
                <StatusBadge tone="neutral">
                  {row.pending_subjects} to enter
                </StatusBadge>
              )}
            </td>
            <td className="px-3 py-3 text-right tabular-nums">
              {positionCell(row.section_position)}
            </td>
            <td className="px-4 py-3 text-right tabular-nums">
              {positionCell(row.class_position)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
