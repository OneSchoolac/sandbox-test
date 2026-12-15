import type { ApiResultRow } from "@/api/services/schoolService";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { IconChartBar, IconSchool } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { num } from "./resultHistory";
import { useSectionContext, type SectionContext } from "./sectionContext";

const marksText = (row: ApiResultRow) =>
  row.entry_status === "absent"
    ? "Absent"
    : row.entry_status === "exempt"
      ? "Exempt"
      : row.marks_obtained === null
        ? "Not entered"
        : `${num(row.marks_obtained)}/${num(row.full_marks)}`;

/** One line of class context: class · section · year, class teacher, and links. */
export function SectionContextLine({
  context,
  examId,
}: {
  context: SectionContext;
  examId: string;
}) {
  const { can } = useAuth();
  if (!context.label) return null;
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <span className="text-foreground font-medium">
        {context.label}
        {context.year && ` · ${context.year}`}
      </span>
      {context.classTeacher && (
        <span>
          Class teacher{" "}
          <TeacherName teacher={context.classTeacher} />
        </span>
      )}
      {context.classLevelId && (
        <span className="flex flex-wrap items-center gap-x-3">
          <Link
            to="/classes/$classId"
            params={{ classId: context.classLevelId }}
            className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline"
          >
            <IconSchool className="size-3.5" />
            Class page
          </Link>
          {can("results:read") && (
            <Link
              to="/results"
              search={{
                exam_id: examId,
                class_id: context.classLevelId,
                tab: "analysis",
              }}
              className="hover:text-foreground inline-flex items-center gap-1 underline-offset-4 hover:underline"
            >
              <IconChartBar className="size-3.5" />
              Class results for this exam
            </Link>
          )}
        </span>
      )}
    </div>
  );
}

function TeacherName({ teacher }: { teacher: { id: string; name: string } }) {
  const { can } = useAuth();
  if (!can("teachers:read"))
    return <span className="text-foreground">{teacher.name}</span>;
  return (
    <Link
      to="/teachers/$teacherId"
      params={{ teacherId: teacher.id }}
      className="text-foreground underline-offset-4 hover:underline"
    >
      {teacher.name}
    </Link>
  );
}

/**
 * Subject marks for one exam with the context behind them: who taught each
 * subject in that section (Arabic may have a different teacher per class).
 */
export function SubjectResultTable({
  rows,
  context: given,
}: {
  rows: ApiResultRow[];
  /** Pass when the caller already loaded it (to show the context line too). */
  context?: SectionContext;
}) {
  const own = useSectionContext(given ? undefined : rows[0]?.class_section_id);
  const context = given ?? own;

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-muted-foreground border-b text-left text-xs font-semibold tracking-wide uppercase">
          <th className="pb-2 font-semibold">Subject</th>
          <th className="hidden pb-2 font-semibold sm:table-cell">Teacher</th>
          <th className="pb-2 text-right font-semibold">Marks</th>
          <th className="pb-2 text-right font-semibold">Grade</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((row) => {
          const teacher = context.teacherOf(row.subject_id);
          const teacherCell = teacher ? (
            <TeacherName teacher={teacher} />
          ) : (
            <span className="text-muted-foreground">
              {context.ready ? "No teacher assigned" : "—"}
            </span>
          );
          return (
            <tr key={row.subject_id}>
              <td className="py-2.5">
                <span className="text-muted-foreground mr-2 font-mono text-xs">
                  {row.subject_code}
                </span>
                {row.subject_name}
                {/* Teacher moves under the subject on narrow screens. */}
                <p className="text-xs sm:hidden">{teacherCell}</p>
              </td>
              <td className="hidden py-2.5 sm:table-cell">{teacherCell}</td>
              <td
                className={cn(
                  "py-2.5 text-right font-semibold tabular-nums",
                  row.outcome === "fail" && "text-destructive",
                  row.marks_obtained === null &&
                    row.entry_status !== "absent" &&
                    "text-muted-foreground font-normal"
                )}
              >
                {marksText(row)}
              </td>
              <td className="py-2.5 text-right">{row.grade ?? "—"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
