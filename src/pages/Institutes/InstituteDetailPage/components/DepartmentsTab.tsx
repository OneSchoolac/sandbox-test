import { useInstituteDepartments } from "@/api/hooks/usePlatform";
import type { ApiDepartment } from "@/api/services/platformService";
import Card from "@/components/common/Card";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { IconInfoCircle } from "@tabler/icons-react";
import { plural } from "../../shared/format";

const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-5 last:pr-5";
const tdClassName = "h-11 px-3 first:pl-5 last:pr-5";
const n = new Intl.NumberFormat("en-US").format;

function departmentLine(department: ApiDepartment) {
  const parts = [plural(department.students, "student")];
  if (department.teachers !== null) {
    parts.push(plural(department.teachers, "teacher"));
  }
  if (department.id !== null) {
    parts.push(`head: ${department.head ?? "not set"}`);
  }
  return parts.join(" · ");
}

function DepartmentCard({ department }: { department: ApiDepartment }) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <div className="flex items-start gap-3 px-5 py-4">
        <div className="flex-1">
          <h2 className="text-base font-semibold">
            {department.name ?? "Classes without a department"}
          </h2>
          <p className="text-muted-foreground text-sm">
            {departmentLine(department)}
          </p>
        </div>
        <StatusBadge>{plural(department.classes.length, "class")}</StatusBadge>
      </div>
      {department.classes.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-y">
              <tr>
                <th className={thClassName}>Class</th>
                <th className={cn(thClassName, "text-right")}>Sections</th>
                <th className={cn(thClassName, "text-right")}>Students</th>
                <th className={thClassName}>Class teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {department.classes.map((item) => (
                <tr key={item.id}>
                  <td
                    className={cn(tdClassName, "font-medium whitespace-nowrap")}
                  >
                    {item.name}
                  </td>
                  <td className={cn(tdClassName, "text-right tabular-nums")}>
                    {item.sections}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      "text-right font-semibold tabular-nums"
                    )}
                  >
                    {n(item.students)}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      "text-muted-foreground whitespace-nowrap"
                    )}
                  >
                    {item.class_teachers.join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-muted-foreground border-t px-5 py-4 text-sm">
          No classes in this department yet.
        </p>
      )}
    </Card>
  );
}

// Figma 01.1.02 · Departments (read-only for the owner).
export function DepartmentsTab({ instituteId }: { instituteId: string }) {
  const query = useInstituteDepartments(instituteId);
  const departments = query.data?.items ?? [];
  const year = query.data?.academic_year;

  return (
    <div className="flex flex-col gap-6">
      <p className="bg-ring/10 text-ring flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm">
        <IconInfoCircle className="mt-0.5 size-4 shrink-0" />
        Departments and classes are set up by the institute admin. You can view
        them here; changes are made from the admin dashboard.
        {year && ` Sections and students are for ${year.name}.`}
      </p>
      <QueryState query={query} label="departments" loadingClassName="h-64">
        {departments.length === 0 ? (
          <Card className="text-muted-foreground items-center p-10 text-center text-sm shadow-xs">
            No departments yet. They appear here once the institute admin sets
            up classes.
          </Card>
        ) : (
          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
            {departments.map((department) => (
              <DepartmentCard
                key={department.id ?? "none"}
                department={department}
              />
            ))}
          </div>
        )}
      </QueryState>
    </div>
  );
}
