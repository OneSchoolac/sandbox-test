import Card from "@/components/common/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { IconInfoCircle } from "@tabler/icons-react";
import type { Department } from "../type";

const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-5 last:pr-5";
const tdClassName = "h-11 px-3 first:pl-5 last:pr-5";

function DepartmentCard({ department }: { department: Department }) {
  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <div className="flex items-start gap-3 px-5 py-4">
        <div className="flex-1">
          <h2 className="text-base font-semibold">{department.name}</h2>
          <p className="text-muted-foreground text-sm">
            {department.students} students · {department.teachers} teachers ·
            head: {department.head}
          </p>
        </div>
        <StatusBadge>{department.classes.length} classes</StatusBadge>
      </div>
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
              <tr key={item.name}>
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
                  {item.students}
                </td>
                <td
                  className={cn(
                    tdClassName,
                    "text-muted-foreground whitespace-nowrap"
                  )}
                >
                  {item.teacher}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const noDepartments: Department[] = [];

// Figma 01.1.02 · Departments (read-only for the owner).
export function DepartmentsTab() {
  return (
    <div className="flex flex-col gap-6">
      <p className="bg-ring/10 text-ring flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm">
        <IconInfoCircle className="mt-0.5 size-4 shrink-0" />
        Departments and classes are set up by the institute admin. You can view
        them here; changes are made from the admin dashboard.
      </p>
      {/* The Admin classes module isn't built yet (docs/adr/0001), so there
          is nothing real to list. DepartmentCard renders them once it is. */}
      {noDepartments.length === 0 ? (
        <Card className="text-muted-foreground items-center p-10 text-center text-sm shadow-xs">
          No departments yet. They appear here once the institute admin sets up
          classes.
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          {noDepartments.map((department) => (
            <DepartmentCard key={department.name} department={department} />
          ))}
        </div>
      )}
    </div>
  );
}
