import Button from "@/components/common/Button";
import DataTable from "@/components/DataTable";
import { DataTablePagination } from "@/components/DataTable/DataTablePagination";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import { SearchInput } from "@/components/SearchInput";
import { IconX } from "@tabler/icons-react";
import {
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useMemo } from "react";
import { useInstituteDialogs } from "../../shared/dialogs/context";
import { QueryState } from "@/components/QueryState";
import { divisions } from "../data";
import type { InstituteFilters, StatusFilter } from "../useInstituteFilters";
import { getInstituteColumns } from "./columns";

const PAGE_SIZE = 8;

const planOptions: FilterOption[] = [
  { value: "all", label: "All plans", short: "All" },
  { value: "basic", label: "Basic" },
  { value: "standard", label: "Standard" },
  { value: "premium", label: "Premium" },
  { value: "free", label: "Free" },
  { value: "trial", label: "Trial" },
];

export function InstitutesTable({ filters }: { filters: InstituteFilters }) {
  const { setSubscription } = useInstituteDialogs();
  const columns = useMemo(
    () => getInstituteColumns({ onSubscriptionChange: setSubscription }),
    [setSubscription]
  );

  const statusTabs: FilterTab<StatusFilter>[] = [
    { value: "all", label: "All", count: filters.counts.status.all },
    { value: "active", label: "Active", count: filters.counts.status.active },
    { value: "trial", label: "Trial", count: filters.counts.status.trial },
    {
      value: "suspended",
      label: "Suspended",
      count: filters.counts.status.suspended,
    },
  ];

  // Figma 01.08 / 01.09 · Division and Plan dropdowns.
  const divisionOptions: FilterOption[] = [
    {
      value: "all",
      label: "All divisions",
      short: "All",
      count: Object.values(filters.counts.division).reduce((a, b) => a + b, 0),
    },
    ...divisions.map((division) => ({
      value: division,
      label: division,
      count: filters.counts.division[division] ?? 0,
    })),
  ];

  const table = useReactTable({
    data: filters.filtered,
    columns,
    initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZE } },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const { pageIndex } = table.getState().pagination;
  const total = filters.filtered.length;
  const from = total === 0 ? 0 : pageIndex * PAGE_SIZE + 1;
  const to = Math.min(total, (pageIndex + 1) * PAGE_SIZE);

  if (filters.listQuery.isPending || filters.listQuery.isError) {
    return (
      <QueryState query={filters.listQuery} label="institutes" loadingClassName="h-96">
        {null}
      </QueryState>
    );
  }

  return (
    <DataTable
      table={table}
      toolbar={
        <>
          <FilterTabs
            value={filters.status}
            onValueChange={filters.setStatus}
            items={statusTabs}
          />
          <div className="flex flex-1 flex-wrap items-center gap-3 xl:justify-end">
            <SearchInput
              placeholder="Name, EIIN or district"
              aria-label="Search institutes"
              value={filters.query}
              onChange={(event) => filters.setQuery(event.target.value)}
              className="w-full sm:w-64"
            />
            <FilterSelect
              label="Division"
              value={filters.division}
              onValueChange={filters.setDivision}
              options={divisionOptions}
            />
            <FilterSelect
              label="Plan"
              value={filters.plan}
              onValueChange={filters.setPlan}
              options={planOptions}
            />
            {filters.isFiltered && (
              <Button variant="ghost" className="h-9.5" onClick={filters.reset}>
                <IconX />
                Clear filters
              </Button>
            )}
          </div>
        </>
      }
      footer={
        <DataTablePagination
          page={pageIndex + 1}
          pageCount={table.getPageCount()}
          onPageChange={(page) => table.setPageIndex(page - 1)}
          summary={`Showing ${from}–${to} of ${total} institutes`}
        />
      }
    />
  );
}
