import Button from "@/components/common/Button";
import DataTable from "@/components/DataTable";
import {
  DataTableHeading,
  DataTableSummary,
} from "@/components/DataTable/DataTableHeading";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { IconCalendar } from "@tabler/icons-react";
import { getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { format, startOfYear, subDays } from "date-fns";
import { useMemo, useState } from "react";
import { QueryState } from "@/components/QueryState";
import { methodMeta } from "../meta";
import { usePaymentHistory } from "../store";
import type { PaymentMethod } from "../type";
import { getHistoryColumns } from "./historyColumns";

// Figma 04.05 · Method dropdown.
const methodOptions: FilterOption[] = [
  { value: "all", label: "All methods", short: "All" },
  ...(Object.keys(methodMeta) as PaymentMethod[]).map((method) => ({
    value: method,
    label: methodMeta[method].label,
  })),
];

// Figma 04.06 · Date range dropdown.
const rangeOptions: FilterOption[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

/** Date range option → `from` (yyyy-MM-dd) for the API. */
function fromFor(range: string): string | undefined {
  const today = new Date();
  if (range === "all") return undefined;
  if (range === "year") return format(startOfYear(today), "yyyy-MM-dd");
  return format(subDays(today, Number(range) - 1), "yyyy-MM-dd");
}

export function PaymentHistoryTable({
  onOpen,
}: {
  onOpen: (paymentId: string) => void;
}) {
  const [method, setMethod] = useState("all");
  const [range, setRange] = useState("30");
  const { query, payments: rows, total } = usePaymentHistory({
    method: method === "all" ? undefined : (method as PaymentMethod),
    from: fromFor(range),
  });
  const columns = useMemo(() => getHistoryColumns(onOpen), [onOpen]);

  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (query.isPending || query.isError) {
    return (
      <QueryState query={query} label="payment history" loadingClassName="h-80">
        {null}
      </QueryState>
    );
  }

  return (
    <DataTable
      table={table}
      toolbar={
        <>
          <DataTableHeading
            title="Payment history"
            description="Click a payment to see its details and verify it"
          />
          <div className="flex flex-wrap items-center gap-3">
            <FilterSelect
              label="Method"
              value={method}
              onValueChange={setMethod}
              options={methodOptions}
            />
            <FilterSelect
              label="Date range"
              hideLabel
              icon={IconCalendar}
              value={range}
              onValueChange={setRange}
              options={rangeOptions}
            />
          </div>
        </>
      }
      footer={
        rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border-t px-6 py-8 text-center">
            <p className="font-semibold">No payments match these filters</p>
            <p className="text-muted-foreground text-sm">
              Try another method or a longer date range.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setMethod("all");
                setRange("all");
              }}
            >
              Show all payments
            </Button>
          </div>
        ) : (
          <DataTableSummary>
            Showing {rows.length} of {total} payments
          </DataTableSummary>
        )
      }
    />
  );
}
