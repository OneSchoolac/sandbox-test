import type {
  ApiTeacherRow,
  TeacherStatus,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import DataTable from "@/components/DataTable";
import { SortControls } from "@/components/DataTable/SortControls";
import { DataTablePagination } from "@/components/DataTable/DataTablePagination";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { IconX } from "@tabler/icons-react";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useMemo } from "react";
import { sectionTitle, type ClassStructure } from "../../shared/school";
import type { TeacherDialog } from "../../shared/teachers/TeacherDialogs";
import { PAGE_SIZE, type TeacherList } from "../useTeacherList";
import { getTeacherColumns } from "./columns";

const EMPTY: ApiTeacherRow[] = [];

type TeachersTableProps = {
  list: TeacherList;
  structure: ClassStructure;
  openDialog: (dialog: TeacherDialog) => void;
  canManage: boolean;
  canReadMarks: boolean;
};

export function TeachersTable({
  list,
  structure,
  openDialog,
  canManage,
  canReadMarks,
}: TeachersTableProps) {
  const rows = list.list.data?.items ?? EMPTY;

  const classTeacherOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of structure.classes) {
      for (const section of item.sections) {
        if (!section.class_teacher_profile_id) continue;
        const label = sectionTitle(item.name, section.name);
        const existing = map.get(section.class_teacher_profile_id);
        map.set(
          section.class_teacher_profile_id,
          existing ? `${existing}, ${label}` : label
        );
      }
    }
    return map;
  }, [structure.classes]);

  const departmentName = useMemo(() => {
    const names = new Map(
      structure.departments.map((dept) => [dept.id, dept.name])
    );
    return (id: string) => names.get(id);
  }, [structure.departments]);

  const columns = useMemo(
    () =>
      getTeacherColumns({
        openDialog,
        canManage,
        departmentName,
        classTeacherOf,
        showEntry: canReadMarks,
      }),
    [openDialog, canManage, departmentName, classTeacherOf, canReadMarks]
  );

  const table = useReactTable({
    data: rows,
    columns,
    manualPagination: true,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });

  const statusTabs: FilterTab<TeacherStatus>[] = [
    { value: "active", label: "Active", count: list.counts.active },
    { value: "leave", label: "On leave", count: list.counts.leave },
    { value: "former", label: "Former", count: list.counts.former },
  ];
  const departmentOptions: FilterOption[] = [
    { value: "all", label: "All departments", short: "All" },
    ...structure.departments.map((dept) => ({
      value: dept.id,
      label: dept.name,
    })),
  ];

  const designationOptions: FilterOption[] = [
    { value: "all", label: "All designations", short: "All" },
    ...list.designations.map((value) => ({ value, label: value })),
  ];

  const from = list.total === 0 ? 0 : (list.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(list.total, list.page * PAGE_SIZE);

  return (
    <DataTable
      table={table}
      isLoading={list.list.isPending}
      emptyMessage={
        list.list.isError ? (
          <QueryState query={list.list} label="teachers" className="border-0">
            {null}
          </QueryState>
        ) : (
          "No teachers match these filters"
        )
      }
      toolbar={
        <>
          <FilterTabs
            value={list.status}
            onValueChange={list.setStatus}
            items={statusTabs}
          />
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <FilterSelect
              label="Department"
              value={list.department}
              onValueChange={list.setDepartment}
              options={departmentOptions}
            />
            {list.designations.length > 0 && (
              <FilterSelect
                label="Designation"
                value={list.designation}
                onValueChange={list.setDesignation}
                options={designationOptions}
              />
            )}
            {list.isFiltered && (
              <Button variant="ghost" className="h-9.5" onClick={list.clear}>
                <IconX />
                Clear
              </Button>
            )}
            <SortControls value={list.sortBy} onValueChange={list.setSortBy} order={list.sortOrder} onOrderChange={list.setSortOrder} options={[{ value: "name", label: "Name" }, { value: "designation", label: "Designation" }]} />
            <SearchInput
              placeholder="Name, employee ID or phone"
              aria-label="Search teachers"
              value={list.query}
              onChange={(event) => list.setQuery(event.target.value)}
              className="w-full sm:ml-auto sm:w-64"
            />
          </div>
        </>
      }
      footer={
        <DataTablePagination
          page={list.page}
          pageCount={list.pageCount}
          onPageChange={list.setPage}
          summary={`Showing ${from}–${to} of ${list.total} teachers`}
        />
      }
    />
  );
}
