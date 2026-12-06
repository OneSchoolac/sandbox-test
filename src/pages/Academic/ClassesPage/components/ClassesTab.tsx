import type { ApiDepartment } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { QueryState } from "@/components/QueryState";
import { StatCard } from "@/components/StatCard";
import { cn } from "@/lib/utils";
import {
  IconCalendarPlus,
  IconDots,
  IconPencil,
  IconPlus,
  IconTrash,
  IconUserStar,
} from "@tabler/icons-react";
import type { ClassRow, ClassStructure } from "../../shared/school";
import { levelLabels } from "../../shared/utils";
import type { ClassesDialog } from "../type";

const formatNumber = new Intl.NumberFormat("en-US").format;
const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-5 last:pr-5";
const tdClassName = "h-11 px-3 first:pl-5 last:pr-5";

type ClassesTabProps = {
  structure: ClassStructure;
  openDialog: (dialog: ClassesDialog) => void;
  canManage: boolean;
};

// Figma A04.00 · Classes & departments.
export function ClassesTab({
  structure,
  openDialog,
  canManage,
}: ClassesTabProps) {
  const { departments, classes, teachers, year, hasYear, query } = structure;
  const sectionIds = classes.flatMap((item) =>
    item.sections.map((section) => section.id)
  );
  const sizeOf = (row: ClassRow) =>
    row.sections.reduce((sum, section) => sum + section.student_count, 0);

  const sections = sectionIds.length;
  const students = classes.reduce((sum, row) => sum + sizeOf(row), 0);
  const levelCounts = departments.reduce<Record<string, number>>(
    (all, dept) => {
      if (dept.level) all[dept.level] = (all[dept.level] ?? 0) + 1;
      return all;
    },
    {}
  );
  const departmentMix = (
    Object.keys(levelLabels) as (keyof typeof levelLabels)[]
  )
    .filter((level) => levelCounts[level])
    .map((level) => {
      const label = level === "higher" ? "HSC" : levelLabels[level];
      return levelCounts[level] > 1 ? `${label} ×${levelCounts[level]}` : label;
    })
    .join(", ");
  // Classes whose department was removed or never set.
  const unassigned = classes.filter(
    (row) =>
      !row.departmentId ||
      !departments.some((dept) => dept.id === row.departmentId)
  );

  return (
    <QueryState
      query={query}
      label="classes and departments"
      loadingClassName="h-96"
    >
      <div className="flex flex-col gap-6">
        {!hasYear && (
          <Card className="flex-row flex-wrap items-center gap-4 px-6 py-5 shadow-xs">
            <IconCalendarPlus className="text-ring size-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Set up the academic year first</p>
              <p className="text-muted-foreground text-sm">
                Sections and student rolls belong to a year. Until one is
                current, classes show without sections.
              </p>
            </div>
            {canManage && (
              <Button onClick={() => openDialog({ kind: "year" })}>
                Set up year
              </Button>
            )}
          </Card>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
          <StatCard
            label="Departments"
            value={departments.length}
            hint={departmentMix || "None yet"}
          />
          <StatCard
            label="Classes"
            value={classes.length}
            hint={
              classes.length
                ? `${classes[0].name} – ${classes.at(-1)?.name}`
                : "None yet"
            }
          />
          <StatCard
            label="Sections"
            value={sections}
            hint={
              sections
                ? `${year?.name ?? ""} · average ${Math.round(students / sections)} students each`
                : "None yet"
            }
          />
          <StatCard
            label="Students"
            value={formatNumber(students)}
            hint={`${teachers.length} active teachers${teachers.length ? ` · 1 : ${Math.round(students / teachers.length)}` : ""}`}
          />
        </div>

        {departments.length || unassigned.length ? (
          // Two masonry columns on wide screens, like the design.
          <div className="gap-6 xl:columns-2 [&>*]:mb-6 [&>*]:break-inside-avoid">
            {departments.map((department) => (
              <DepartmentCard
                key={department.id}
                department={department}
                rows={classes.filter(
                  (row) => row.departmentId === department.id
                )}
                structure={structure}
                sizeOf={sizeOf}
                openDialog={openDialog}
                canManage={canManage}
              />
            ))}
            {unassigned.length > 0 && (
              <DepartmentCard
                rows={unassigned}
                structure={structure}
                sizeOf={sizeOf}
                openDialog={openDialog}
                canManage={false}
              />
            )}
          </div>
        ) : (
          <Card className="text-muted-foreground items-center py-12 text-sm shadow-xs">
            No departments yet. Add one to start creating classes.
          </Card>
        )}
      </div>
    </QueryState>
  );
}

type DepartmentCardProps = {
  /** Omit for the "No department" card. */
  department?: ApiDepartment;
  rows: ClassRow[];
  structure: ClassStructure;
  sizeOf: (row: ClassRow) => number;
  openDialog: (dialog: ClassesDialog) => void;
  canManage: boolean;
};

function DepartmentCard({
  department,
  rows,
  structure,
  sizeOf,
  openDialog,
  canManage,
}: DepartmentCardProps) {
  const students = rows.reduce((sum, row) => sum + sizeOf(row), 0);
  const head = structure.teacherName(department?.head_teacher_profile_id);
  const title = department?.name ?? "No department";

  /** One name when every section shares the class teacher, else per section. */
  const classTeacher = (row: ClassRow) => {
    const names = row.sections.map((section) => ({
      section: section.name,
      name: structure.teacherName(section.class_teacher_profile_id),
    }));
    const distinct = new Set(names.map((item) => item.name));
    if (!names.length || (distinct.size === 1 && !names[0].name))
      return "Not set";
    if (distinct.size === 1) return names[0].name;
    return names
      .map((item) => `${item.section}: ${item.name ?? "—"}`)
      .join(" · ");
  };

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <div className="flex items-start gap-3 px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-muted-foreground text-sm">
            {formatNumber(students)} students
            {department && ` · head: ${head ?? "not set"}`}
          </p>
        </div>
        {canManage && department && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={!structure.hasYear}
              onClick={() =>
                openDialog({ kind: "class", departmentId: department.id })
              }
            >
              <IconPlus />
              Add class
            </Button>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <IconDots />
                  <span className="sr-only">More actions for {title}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1.5">
                <DropdownMenuItem
                  className="py-2"
                  onSelect={() =>
                    openDialog({ kind: "department", id: department.id })
                  }
                >
                  <IconPencil />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="py-2"
                  onSelect={() =>
                    openDialog({ kind: "department", id: department.id })
                  }
                >
                  <IconUserStar />
                  Change head
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  className="py-2"
                  disabled={rows.length > 0}
                  onSelect={() =>
                    openDialog({ kind: "deleteDepartment", id: department.id })
                  }
                >
                  <IconTrash />
                  {rows.length ? "Delete (has classes)" : "Delete"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-y">
              <tr>
                <th className={thClassName}>Class</th>
                <th className={thClassName}>Sections</th>
                <th className={cn(thClassName, "text-right")}>Students</th>
                <th className={thClassName}>Class teacher</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td
                    className={cn(
                      tdClassName,
                      "font-semibold whitespace-nowrap"
                    )}
                  >
                    {row.name}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      "text-muted-foreground whitespace-nowrap"
                    )}
                  >
                    {row.sections.map((section) => section.name).join(" · ") ||
                      "—"}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      "text-right font-semibold tabular-nums"
                    )}
                  >
                    {sizeOf(row)}
                  </td>
                  <td className={cn(tdClassName, "text-muted-foreground")}>
                    {classTeacher(row)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-muted-foreground border-t px-5 py-6 text-sm">
          No classes yet.
        </p>
      )}
    </Card>
  );
}
