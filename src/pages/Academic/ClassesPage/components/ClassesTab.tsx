import { useInstituteSubjects } from "@/api/hooks/useSchool";
import type {
  ApiDepartment,
  ApiInstituteSubject,
} from "@/api/services/schoolService";
import Badge from "@/components/common/Badge";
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
  IconBooks,
  IconChevronRight,
  IconDots,
  IconLayoutColumns,
  IconPencil,
  IconPlus,
  IconTrash,
  IconUserStar,
} from "@tabler/icons-react";
import { Link, useNavigate } from "@tanstack/react-router";
import type { ClassRow, ClassStructure } from "../../shared/school";
import { levelLabels } from "../../shared/utils";
import type { ClassesDialog } from "../type";
import { SessionEmptyState } from "@/components/SessionEmptyState";

const formatNumber = new Intl.NumberFormat("en-US").format;
const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-5 last:pr-5";
const tdClassName = "h-11 px-3 first:pl-5 last:pr-5";
/** Columns left for the class page on phones. */
const wideOnly = "hidden md:table-cell";
/** Subject names shown in a row before "+N". */
const SUBJECT_PREVIEW = 2;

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
  const instituteSubjects = useInstituteSubjects();
  const subjectsOf = (row: ClassRow) =>
    (instituteSubjects.data?.items ?? []).filter((subject) =>
      subject.class_level_ids.includes(row.id)
    );
  // A class without sections has one hidden section; it doesn't count.
  const sectionIds = classes.flatMap((item) =>
    item.usesSections ? item.sections.map((section) => section.id) : []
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
  const wholeClasses = classes.filter((row) => !row.usesSections).length;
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

        {hasYear && classes.length > 0 && sections === 0 && (
          <Card className="py-0 shadow-xs">
            <SessionEmptyState
              what="class sections"
              description="Or set this session up: copy sections from another year above, or add them per class below."
            />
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
                ? `${year?.name ?? ""} · average ${Math.round(
                    classes
                      .filter((row) => row.usesSections)
                      .reduce((sum, row) => sum + sizeOf(row), 0) / sections
                  )} students each${wholeClasses ? ` · ${wholeClasses} without` : ""}`
                : wholeClasses
                  ? `${wholeClasses} classes without sections`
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
          <div className="flex flex-col gap-6">
            {departments.map((department) => (
              <DepartmentCard
                key={department.id}
                department={department}
                rows={classes.filter(
                  (row) => row.departmentId === department.id
                )}
                structure={structure}
                sizeOf={sizeOf}
                subjectsOf={subjectsOf}
                openDialog={openDialog}
                canManage={canManage}
              />
            ))}
            {unassigned.length > 0 && (
              <DepartmentCard
                rows={unassigned}
                structure={structure}
                sizeOf={sizeOf}
                subjectsOf={subjectsOf}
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
  subjectsOf: (row: ClassRow) => ApiInstituteSubject[];
  openDialog: (dialog: ClassesDialog) => void;
  canManage: boolean;
};

function DepartmentCard({
  department,
  rows,
  structure,
  sizeOf,
  subjectsOf,
  openDialog,
  canManage,
}: DepartmentCardProps) {
  const students = rows.reduce((sum, row) => sum + sizeOf(row), 0);
  const head = structure.teacherName(department?.head_teacher_profile_id);
  const title = department?.name ?? "No department";
  const navigate = useNavigate();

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
                <th className={cn(thClassName, wideOnly)}>Sections</th>
                <th className={cn(thClassName, "text-right")}>Students</th>
                <th className={cn(thClassName, wideOnly)}>Class teacher</th>
                <th className={cn(thClassName, wideOnly)}>Subjects</th>
                <th className={cn(thClassName, "w-10")}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((row) => (
                // The whole row opens the class; the name is the keyboard link.
                <tr
                  key={row.id}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() =>
                    navigate({
                      to: "/classes/$classId",
                      params: { classId: row.id },
                      search: { year: structure.year?.id },
                    })
                  }
                >
                  <td
                    className={cn(
                      tdClassName,
                      "font-semibold whitespace-nowrap"
                    )}
                  >
                    <Link
                      to="/classes/$classId"
                      params={{ classId: row.id }}
                      search={{ year: structure.year?.id }}
                      className="focus-visible:ring-ring/50 rounded-sm outline-none hover:underline focus-visible:ring-2"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {row.name}
                    </Link>
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      wideOnly,
                      "text-muted-foreground whitespace-nowrap"
                    )}
                  >
                    {row.usesSections ? (
                      row.sections.map((section) => section.name).join(" · ") ||
                      "—"
                    ) : (
                      <span className="italic">No sections</span>
                    )}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      "text-right font-semibold tabular-nums"
                    )}
                  >
                    {sizeOf(row)}
                  </td>
                  <td
                    className={cn(
                      tdClassName,
                      wideOnly,
                      "text-muted-foreground"
                    )}
                  >
                    {classTeacher(row)}
                  </td>
                  <td
                    className={cn(tdClassName, wideOnly)}
                    onClick={(event) => event.stopPropagation()}
                  >
                    <SubjectPreview
                      subjects={subjectsOf(row)}
                      onOpen={
                        canManage
                          ? () =>
                              openDialog({
                                kind: "classSubjects",
                                classId: row.id,
                              })
                          : undefined
                      }
                    />
                  </td>
                  <td
                    className={cn(tdClassName, "w-10")}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {canManage && (
                      <span className="hidden md:inline-flex">
                        <ClassRowMenu
                          row={row}
                          disabled={!structure.hasYear}
                          openDialog={openDialog}
                        />
                      </span>
                    )}
                    <IconChevronRight
                      aria-hidden
                      className={cn(
                        "text-muted-foreground size-4",
                        canManage && "md:hidden"
                      )}
                    />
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

/** First few subject names as badges, then "+N". */
function SubjectPreview({
  subjects,
  onOpen,
}: {
  subjects: ApiInstituteSubject[];
  onOpen?: () => void;
}) {
  if (!subjects.length) {
    return onOpen ? (
      <Button variant="link" size="sm" className="h-auto px-0" onClick={onOpen}>
        Add subjects
      </Button>
    ) : (
      <span className="text-muted-foreground">None yet</span>
    );
  }
  const shown = subjects.slice(0, SUBJECT_PREVIEW);
  const more = subjects.length - shown.length;
  const badges = (
    <span
      aria-hidden={onOpen ? true : undefined}
      className="flex items-center gap-1 whitespace-nowrap"
    >
      {shown.map((subject) => (
        <Badge
          key={subject.id}
          variant="secondary"
          className="block max-w-28 truncate"
          title={subject.name_en}
        >
          {subject.name_en}
        </Badge>
      ))}
      {more > 0 && <Badge variant="outline">+{more}</Badge>}
    </span>
  );
  if (!onOpen) return badges;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="focus-visible:ring-ring/50 -m-1 rounded-md p-1 text-left outline-none hover:bg-accent focus-visible:ring-2"
    >
      {badges}
      <span className="sr-only">
        {`${subjects.length} subjects: ${subjects.map((subject) => subject.name_en).join(", ")}. Manage subjects`}
      </span>
    </button>
  );
}

function ClassRowMenu({
  row,
  disabled,
  openDialog,
}: {
  row: ClassRow;
  disabled: boolean;
  openDialog: (dialog: ClassesDialog) => void;
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <IconDots />
          <span className="sr-only">More actions for {row.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1.5">
        <DropdownMenuItem
          className="py-2"
          onSelect={() =>
            openDialog({ kind: "classSubjects", classId: row.id })
          }
        >
          <IconBooks />
          Manage subjects
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          disabled={disabled}
          onSelect={() =>
            openDialog({ kind: "classSections", classId: row.id })
          }
        >
          <IconLayoutColumns />
          {row.usesSections ? "Edit sections" : "Sections"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
