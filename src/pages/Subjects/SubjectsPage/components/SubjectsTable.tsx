import { ChipGroup, type ChipOption } from "@/components/ChipGroup";
import DataTable from "@/components/DataTable";
import { DataTableSummary } from "@/components/DataTable/DataTableHeading";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import { SearchInput } from "@/components/SearchInput";
import { getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { useCallback, useMemo, useState } from "react";
import { levelLabels } from "../data";
import { QueryState } from "@/components/QueryState";
import { useSubjectsState } from "../store";
import type { SubjectLevel, SubjectsDialog, UsageFilter } from "../type";
import { getSubjectColumns } from "./columns";

type LevelFilter = SubjectLevel | "all";

const levelOptions: ChipOption<LevelFilter>[] = [
  { value: "all", label: "All levels" },
  ...(Object.keys(levelLabels) as SubjectLevel[]).map((level) => ({
    value: level,
    label: levelLabels[level],
  })),
];

type SubjectsTableProps = {
  usage: UsageFilter;
  onUsageChange: (usage: UsageFilter) => void;
  openDialog: (dialog: SubjectsDialog) => void;
};

// Figma 03.00 / 03.01 · tabs filter the table; level chips and search narrow it.
export function SubjectsTable({
  usage,
  onUsageChange,
  openDialog,
}: SubjectsTableProps) {
  const { query: subjectsQuery, subjects } = useSubjectsState();
  const [level, setLevel] = useState<LevelFilter>("all");
  const [query, setQuery] = useState("");

  const inUse = subjects.filter((subject) => subject.usedBy > 0).length;
  const usageTabs: FilterTab<UsageFilter>[] = [
    { value: "all", label: "All", count: subjects.length },
    { value: "in-use", label: "In use", count: inUse },
    { value: "unused", label: "Unused", count: subjects.length - inUse },
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subjects.filter(
      (subject) =>
        (usage === "all" ||
          (usage === "unused" ? subject.usedBy === 0 : subject.usedBy > 0)) &&
        (level === "all" || subject.level === level) &&
        (!q ||
          subject.name.toLowerCase().includes(q) ||
          subject.nameBn.includes(q) ||
          subject.code.toLowerCase().includes(q))
    );
  }, [subjects, usage, level, query]);

  // Columns speak in board codes; dialogs and the API use ids.
  const openFor = useCallback(
    (kind: "edit" | "remove" | "usage", code: string) => {
      const id = subjects.find((item) => item.code === code)?.id;
      if (id) openDialog({ kind, id });
    },
    [subjects, openDialog]
  );

  const columns = useMemo(
    () =>
      getSubjectColumns({
        onEdit: (code) => openFor("edit", code),
        onRemove: (code) => openFor("remove", code),
        onShowUsage: (code) => openFor("usage", code),
      }),
    [openFor]
  );

  const table = useReactTable({
    data: filtered,
    columns,
    getRowId: (row) => row.code,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (subjectsQuery.isPending || subjectsQuery.isError) {
    return (
      <QueryState query={subjectsQuery} label="subjects" loadingClassName="h-96">
        {null}
      </QueryState>
    );
  }

  return (
    <DataTable
      table={table}
      toolbar={
        <>
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <FilterTabs
              value={usage}
              onValueChange={onUsageChange}
              items={usageTabs}
            />
            <ChipGroup
              type="single"
              aria-label="Level"
              value={level}
              onValueChange={setLevel}
              options={levelOptions}
            />
          </div>
          <SearchInput
            placeholder="Name or code"
            aria-label="Search subjects"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full sm:w-56"
          />
        </>
      }
      footer={
        <DataTableSummary>
          Showing {filtered.length} of {subjects.length} subjects
        </DataTableSummary>
      }
    />
  );
}
