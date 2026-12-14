import Card from "@/components/common/Card";
import Table from "@/components/common/Table";
import { cn } from "@/lib/utils";
import type { Row, Table as TableType } from "@tanstack/react-table";

type DataTableProps<TData> = {
  table: TableType<TData>;
  /** Filters / tabs / search row above the table. */
  toolbar?: React.ReactNode;
  /** Usually <DataTablePagination />. */
  footer?: React.ReactNode;
  isLoading?: boolean;
  /** Text for the empty row ("No results" by default). */
  emptyMessage?: React.ReactNode;
  className?: string;
  /** Whole-row click (e.g. open the detail page). Keep a real link in the row
   * for keyboard and screen-reader users. */
  onRowClick?: (row: Row<TData>, event: React.MouseEvent<HTMLElement>) => void;
};

/**
 * Card-framed list table used by index screens: toolbar, uppercase muted header
 * row, roomy rows, pagination footer. Align a column by wrapping its header/cell
 * content in `<div className="text-right">`.
 */
function DataTable<TData>({
  table,
  toolbar,
  footer,
  isLoading,
  emptyMessage,
  className,
  onRowClick,
}: DataTableProps<TData>) {
  return (
    <Card className={cn("gap-0 overflow-hidden py-0 shadow-xs", className)}>
      {toolbar && (
        <div className="flex flex-col gap-3 border-b px-4 py-4 md:px-6 xl:flex-row xl:items-center">
          {toolbar}
        </div>
      )}
      <Table
        table={table}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        onRowClick={onRowClick}
        className={cn(
          "[&_thead_tr]:bg-muted/50 [&_thead_tr]:hover:bg-muted/50",
          "[&_th]:text-muted-foreground [&_th]:h-11 [&_th]:px-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:tracking-wide [&_th]:uppercase",
          "[&_td]:h-17 [&_td]:px-3",
          "[&_th:first-child]:pl-6 [&_td:first-child]:pl-6 [&_th:last-child]:pr-6 [&_td:last-child]:pr-6"
        )}
      />
      {footer}
    </Card>
  );
}

export default DataTable;
