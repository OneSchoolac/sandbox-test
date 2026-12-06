import {
  useDashboardSummary,
  useInstituteSubjects,
} from "@/api/hooks/useSchool";
import Card from "@/components/common/Card";
import { ProgressBar } from "@/components/ProgressBar";
import { StatCard } from "@/components/StatCard";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconBook, IconChalkboard, IconFileText } from "@tabler/icons-react";
import type { ClassStructure } from "../../shared/school";

type TeacherKpisProps = {
  structure: ClassStructure;
  seatsUsed: number | undefined;
  seatLimit: number | null;
  /** Marks-entry KPI comes from the admin dashboard summary (`reports:read`). */
  canReadReports: boolean;
};

// Figma A03.00 · KPI row.
export function TeacherKpis({
  structure,
  seatsUsed,
  seatLimit,
  canReadReports,
}: TeacherKpisProps) {
  const summary = useDashboardSummary(canReadReports);
  const sections = structure.classes.flatMap((item) => item.sections);
  const withTeacher = sections.filter(
    (section) => section.class_teacher_profile_id
  ).length;
  const missing = sections.length - withTeacher;
  const marks = summary.data?.marks_entry;
  const coverage = useInstituteSubjects().data?.coverage;
  const uncovered = coverage ? coverage.total - coverage.assigned : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
      <Card className="gap-3.5 p-5 shadow-xs">
        <p className="text-muted-foreground flex min-h-8 items-center text-sm font-medium">
          Teacher seats
        </p>
        <div className="text-3xl font-bold tracking-tight tabular-nums">
          {seatsUsed ?? "—"}
          {seatLimit !== null && ` / ${seatLimit}`}
        </div>
        {seatLimit !== null && seatsUsed !== undefined && (
          <ProgressBar
            value={(seatsUsed / seatLimit) * 100}
            label="Teacher seats used"
          />
        )}
        <p className="text-muted-foreground text-xs">
          {seatLimit === null
            ? "Your plan has no teacher limit"
            : `Your plan allows up to ${seatLimit} teachers`}
        </p>
      </Card>
      <StatCard
        label="Class teachers"
        value={`${withTeacher} / ${sections.length}`}
        icon={IconChalkboard}
        hint={
          sections.length ? (
            <span
              className={cn(
                "font-semibold",
                toneTextClass[missing ? "warning" : "success"]
              )}
            >
              {missing
                ? `${missing} section${missing === 1 ? " has" : "s have"} none`
                : "Every section has one"}
            </span>
          ) : (
            "No sections this year yet"
          )
        }
      />
      <StatCard
        label="Subjects assigned"
        value={coverage ? `${coverage.assigned} / ${coverage.total}` : "—"}
        icon={IconBook}
        hint={
          !coverage ? (
            "Loading…"
          ) : coverage.total === 0 ? (
            "No subjects offered this year yet"
          ) : (
            <span
              className={cn(
                "font-semibold",
                toneTextClass[uncovered ? "warning" : "success"]
              )}
            >
              {uncovered
                ? `${uncovered} class subject${uncovered === 1 ? " has" : "s have"} no teacher`
                : "Every class subject has a teacher"}
            </span>
          )
        }
      />
      {canReadReports && (
        <StatCard
          label={marks ? `Marks entry · ${marks.exam_name}` : "Marks entry"}
          value={marks ? `${marks.completion_percent}%` : "—"}
          icon={IconFileText}
          hint={
            marks
              ? `${marks.pending_teachers} teachers still entering`
              : summary.isPending
                ? "Loading…"
                : "No exam is open for marks entry"
          }
        />
      )}
    </div>
  );
}
