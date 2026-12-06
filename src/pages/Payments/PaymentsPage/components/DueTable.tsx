import Button from "@/components/common/Button";
import DataTable from "@/components/DataTable";
import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import { QueryState } from "@/components/QueryState";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type OnChangeFn,
  type RowSelectionState,
} from "@tanstack/react-table";
import { useMemo } from "react";
import { defaultNoticeMessage } from "../data";
import { useDueItems, useSendReminders } from "../store";
import type { DueFilter, DueItem } from "../type";
import { getDueColumns } from "./dueColumns";

const dueTabs: FilterTab<DueFilter>[] = [
  { value: "all", label: "All due" },
  { value: "overdue", label: "Overdue" },
  { value: "due-soon", label: "Due soon" },
];

type DueTableProps = {
  filter: DueFilter;
  onFilterChange: (filter: DueFilter) => void;
  selection: RowSelectionState;
  onSelectionChange: OnChangeFn<RowSelectionState>;
  onRecordPayment: (item: DueItem) => void;
};

export function DueTable({
  filter,
  onFilterChange,
  selection,
  onSelectionChange,
  onRecordPayment,
}: DueTableProps) {
  const { query, due } = useDueItems();
  const { mutate: sendReminder } = useSendReminders();

  const rows = useMemo(
    () =>
      due.filter(
        (item) =>
          filter === "all" ||
          (filter === "overdue" ? item.daysLate > 0 : item.daysLate <= 0)
      ),
    [due, filter]
  );

  const columns = useMemo(
    () =>
      getDueColumns({
        onRemind: (item) =>
          sendReminder({
            instituteIds: [item.id],
            type: item.daysLate > 0 ? "urgent" : "reminder",
            channels: ["sms", "email"],
            message: defaultNoticeMessage,
          }),
        onPaid: onRecordPayment,
        instituteIdFor: (name) => due.find((item) => item.institute === name)?.id,
      }),
    [due, sendReminder, onRecordPayment]
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { rowSelection: selection },
    onRowSelectionChange: onSelectionChange,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const selectedCount = due.filter((item) => selection[item.id]).length;
  const allSelected = table.getIsAllRowsSelected();

  if (query.isPending || query.isError) {
    return (
      <QueryState query={query} label="dues" loadingClassName="h-80">
        {null}
      </QueryState>
    );
  }

  return (
    <DataTable
      table={table}
      emptyMessage="Nobody owes anything right now."
      toolbar={
        <>
          <DataTableHeading
            title="Due & overdue"
            description={`${selectedCount} selected for the notice above`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <FilterTabs
              value={filter}
              onValueChange={onFilterChange}
              items={dueTabs}
            />
            <Button
              variant="outline"
              className="h-10"
              disabled={rows.length === 0}
              onClick={() => table.toggleAllRowsSelected(!allSelected)}
            >
              {allSelected ? "Clear selection" : "Select all"}
            </Button>
          </div>
        </>
      }
    />
  );
}
