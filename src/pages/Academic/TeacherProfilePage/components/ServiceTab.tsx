import { useClassTeacherHistory } from "@/api/hooks/useSchool";
import type { ApiTeacherDetail } from "@/api/services/schoolService";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { differenceInMonths, parseISO } from "date-fns";
import { sectionTitle, type ClassStructure } from "../../shared/school";
import { formatDate } from "../../shared/utils";

const span = (from: string, to: string | null) => {
  const months = Math.max(
    0,
    differenceInMonths(to ? parseISO(to) : new Date(), parseISO(from))
  );
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return (
    [
      years && `${years} year${years === 1 ? "" : "s"}`,
      rest && `${rest} month${rest === 1 ? "" : "s"}`,
    ]
      .filter(Boolean)
      .join(" ") || "less than a month"
  );
};

// Figma A03.04 · Service record: designation history (`service_records`) and
// class-teacher history (`/teachers/{id}/class-teacher-history`).
export function ServiceTab({
  detail,
  structure,
}: {
  detail: ApiTeacherDetail;
  structure: ClassStructure;
}) {
  const departmentName = (id: string | null) =>
    structure.departments.find((dept) => dept.id === id)?.name;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <Card className="gap-4 py-6 shadow-xs">
        <CardHeader>
          <CardTitle className="text-base">Designation history</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.service_records.length ? (
            <ol className="grid gap-0">
              {detail.service_records.map((record, index) => {
                const isCurrent = !record.effective_to;
                const last = index === detail.service_records.length - 1;
                return (
                  <li
                    key={record.id}
                    className="relative flex gap-4 pb-5 last:pb-0"
                  >
                    {!last && (
                      <span
                        aria-hidden
                        className="bg-border absolute top-4 left-[5px] h-full w-px"
                      />
                    )}
                    <span
                      aria-hidden
                      className={cn(
                        "relative mt-1.5 size-2.75 shrink-0 rounded-full",
                        isCurrent ? "bg-ring" : "bg-muted-foreground/30"
                      )}
                    />
                    <div className="grid gap-0.5">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        {[
                          record.designation,
                          departmentName(record.department_id),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                        {isCurrent && (
                          <StatusBadge tone="success">Current</StatusBadge>
                        )}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {formatDate(record.effective_from, "MMM yyyy")} –{" "}
                        {record.effective_to
                          ? formatDate(record.effective_to, "MMM yyyy")
                          : "now"}{" "}
                        · {span(record.effective_from, record.effective_to)}
                      </p>
                      {record.note && (
                        <p className="text-muted-foreground text-xs">
                          {record.note}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="text-muted-foreground text-sm">
              No service records yet.
            </p>
          )}
        </CardContent>
      </Card>

      <ClassTeacherHistoryCard teacherId={detail.teacher.id} />
    </div>
  );
}

function ClassTeacherHistoryCard({ teacherId }: { teacherId: string }) {
  const history = useClassTeacherHistory(teacherId);

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Class teacher history</CardTitle>
        <CardDescription>
          Which class they looked after, and when
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState
          query={history}
          label="class teacher history"
          loadingClassName="h-32"
        >
          {history.data?.items.length ? (
            <ul className="grid text-sm">
              {history.data.items.map((duty) => (
                <li
                  key={`${duty.class_section_id}-${duty.effective_from}`}
                  className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 border-b py-3 first:pt-0 last:border-0 last:pb-0"
                >
                  <div className="grid gap-0.5">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {sectionTitle(
                        duty.class_level_name,
                        duty.class_section_name
                      )}
                      {duty.current && (
                        <StatusBadge tone="success">Current</StatusBadge>
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {duty.academic_year_name} ·{" "}
                      {formatDate(duty.effective_from, "d MMM yyyy")} –{" "}
                      {duty.effective_to
                        ? formatDate(duty.effective_to, "d MMM yyyy")
                        : "now"}
                    </p>
                  </div>
                  <dl className="flex gap-5 text-right">
                    <div>
                      <dt className="text-muted-foreground text-xs">
                        Students
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        {duty.student_count}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground text-xs">
                        Pass rate
                      </dt>
                      <dd className="font-semibold tabular-nums">
                        {duty.pass_rate === null ? "—" : `${duty.pass_rate}%`}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">
              Not a class teacher yet.
            </p>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
