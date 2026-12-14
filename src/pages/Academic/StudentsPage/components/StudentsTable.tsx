import Button from "@/components/common/Button";
import DataTable from "@/components/DataTable";
import { SortControls } from "@/components/DataTable/SortControls";
import { DataTablePagination } from "@/components/DataTable/DataTablePagination";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { cn } from "@/lib/utils";
import { IconX } from "@tabler/icons-react";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useMemo } from "react";
import type { ClassStructure } from "../../shared/school";
import type { StudentDialog } from "../../shared/students/StudentDialogs";
import {
  PAGE_SIZE,
  type RosterTab,
  type StudentRoster,
} from "../useStudentRoster";
import { getStudentColumns, type StudentColumnExtra } from "./columns";
import { sectionLabel } from "@/utils/sections";
import { SessionEmptyState } from "@/components/SessionEmptyState";

const formatNumber = new Intl.NumberFormat("en-US").format;

const extraOf: Record<RosterTab, StudentColumnExtra> = {
  students: "decision",
  alumni: "left",
  transferred: "left",
  withdrawn: "left",
};

type StudentsTableProps = {
  roster: StudentRoster;
  structure: ClassStructure;
  openDialog: (dialog: StudentDialog) => void;
  canManage: boolean;
  canAddNote: boolean;
};

export function StudentsTable({
  roster,
  structure,
  openDialog,
  canManage,
  canAddNote,
}: StudentsTableProps) {
  const { schoolClass } = roster;
  const showClass = !schoolClass;
  // The year-end column shows once any student on the page has a decision.
  const decided = roster.rows.some((row) => row.enrollment?.outcome);
  const extra =
    roster.tab === "students" && !decided ? null : extraOf[roster.tab];

  const columns = useMemo(
    () =>
      getStudentColumns({
        openDialog,
        canManage,
        canAddNote,
        showClass,
        extra,
        rollSort: {
          direction: roster.sortBy === "roll" ? roster.sortOrder : false,
          onToggle: roster.toggleRollSort,
        },
      }),
    [
      openDialog,
      canManage,
      canAddNote,
      showClass,
      extra,
      roster.sortBy,
      roster.sortOrder,
      roster.toggleRollSort,
    ]
  );

  const table = useReactTable({
    data: roster.rows,
    columns,
    manualPagination: true,
    getRowId: (row) => row.student.id,
    getCoreRowModel: getCoreRowModel(),
  });

  const count = (tab: RosterTab) => {
    const value = roster.counts[tab];
    return value === undefined ? undefined : formatNumber(value);
  };
  const statusTabs: FilterTab<RosterTab>[] = [
    { value: "students", label: "Students", count: count("students") },
    { value: "alumni", label: "Alumni", count: count("alumni") },
    { value: "transferred", label: "Transferred", count: count("transferred") },
    { value: "withdrawn", label: "Withdrawn", count: count("withdrawn") },
  ];

  const classes = structure.classes.filter((item) => item.sections.length);
  const classOptions: FilterOption[] = [
    { value: "all", label: "All classes", short: "All" },
    ...classes.map((item) => ({ value: item.id, label: item.name })),
  ];
  const sectionOptions: FilterOption[] = [
    { value: "all", label: "All sections", short: "All" },
    ...(schoolClass?.usesSections ? schoolClass.sections : []).map(
      (section) => ({
        value: section.id,
        label: sectionLabel(section.name) ?? section.name,
        short: section.name,
      })
    ),
  ];
  const groupOptions: FilterOption[] = [
    { value: "all", label: "All groups", short: "All" },
    ...roster.groups.map((value) => ({ value, label: value })),
  ];

  const from = roster.total === 0 ? 0 : (roster.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(roster.total, roster.page * PAGE_SIZE);

  const toolbar = (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <FilterTabs
          value={roster.tab}
          onValueChange={roster.setTab}
          items={statusTabs}
        />
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <FilterSelect
            label="Class"
            hideLabel={!!schoolClass}
            value={roster.classId}
            onValueChange={roster.setClassId}
            options={classOptions}
            className={cn(
              schoolClass &&
                "border-ring/40 bg-ring/10 text-ring [&_svg]:text-ring"
            )}
          />
          {/* Sections belong to the session, so they filter its students tab. */}
          {schoolClass && roster.tab === "students" && (
            <FilterSelect
              label="Section"
              value={roster.sectionId}
              onValueChange={roster.setSectionId}
              options={sectionOptions}
            />
          )}
          {roster.groups.length > 0 && (
            <FilterSelect
              label="Group"
              value={roster.group}
              onValueChange={roster.setGroup}
              options={groupOptions}
            />
          )}
          {roster.isFiltered && (
            <Button variant="ghost" className="h-9.5" onClick={roster.clear}>
              <IconX />
              Clear
            </Button>
          )}
          <SortControls
            value={roster.sortBy}
            onValueChange={roster.setSortBy}
            order={roster.sortOrder}
            onOrderChange={roster.setSortOrder}
            options={[
              { value: "roll", label: "Roll" },
              { value: "name", label: "Name" },
              { value: "student_id", label: "Student ID" },
            ]}
          />
          <SearchInput
            placeholder="Name or student ID"
            aria-label="Search students"
            value={roster.query}
            onChange={(event) => roster.setQuery(event.target.value)}
            className="w-full sm:ml-auto sm:w-64"
          />
        </div>
      </div>
      {schoolClass && roster.tab === "students" && (
        <ClassSummary roster={roster} structure={structure} />
      )}
    </div>
  );

  return (
    <DataTable
      table={table}
      isLoading={roster.state.isPending}
      emptyMessage={
        roster.state.isError ? (
          <QueryState
            query={roster.state}
            label="students"
            className="border-0"
          >
            {null}
          </QueryState>
        ) : roster.tab === "students" && !roster.isFiltered ? (
          <SessionEmptyState
            what="students"
            description="Or add students to this session with Add student or an import."
          />
        ) : (
          "No students match these filters"
        )
      }
      toolbar={toolbar}
      footer={
        <DataTablePagination
          page={roster.page}
          pageCount={roster.pageCount}
          onPageChange={roster.setPage}
          summary={`Showing ${from}–${to} of ${formatNumber(roster.total)} students`}
        />
      }
    />
  );
}

/** Class facts above the rows when one class is picked (A02.00 "Class summary"). */
function ClassSummary({
  roster,
  structure,
}: {
  roster: StudentRoster;
  structure: ClassStructure;
}) {
  const schoolClass = roster.schoolClass;
  if (!schoolClass) return null;

  // Whole-class figures: the class's enrolled count (search and group apply) and section head counts.
  const enrolled = roster.counts.students;
  const genders = roster.genders;
  const teachers = [
    ...new Set(
      schoolClass.sections
        .map((section) =>
          structure.teacherName(section.class_teacher_profile_id)
        )
        .filter(Boolean)
    ),
  ];

  // Attendance and pass rate (in the frame) wait for those modules (ARD 0004).
  const facts = [
    {
      label: schoolClass.name,
      value:
        enrolled === undefined ? "—" : `${formatNumber(enrolled)} students`,
    },
    {
      label: "Sections",
      value:
        schoolClass.sections
          .map((section) => `${section.name} (${section.student_count})`)
          .join(" · ") || "None this year",
    },
    {
      label: "Boys / Girls",
      value: genders ? `${genders.male} / ${genders.female}` : "—",
    },
    { label: "Class teacher", value: teachers.join(", ") || "Not set" },
    {
      label: "Seats per section",
      value: schoolClass.seatsPerSection
        ? String(schoolClass.seatsPerSection)
        : "No limit",
    },
  ];

  return (
    <dl className="bg-muted/40 -mx-4 -mb-4 flex flex-wrap gap-x-8 gap-y-3 border-t px-4 py-3.5 md:-mx-6 md:px-6">
      {facts.map((fact) => (
        <div key={fact.label} className="grid gap-0.5">
          <dt className="text-muted-foreground text-xs">{fact.label}</dt>
          <dd className="text-sm font-semibold tabular-nums">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
