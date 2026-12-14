import { cn } from "@/lib/utils";
import {
  flexRender,
  type Row,
  type Table as TableType,
} from "@tanstack/react-table";
import TableBody from "./TableBody";
import TableCell from "./TableCell";
import TableHead from "./TableHead";
import TableHeader from "./TableHeader";
import TableRow from "./TableRow";

type TableProps<TData> = {
  className?: string;
  isLoading?: boolean;
  table: TableType<TData>;
  /** Shown in the single empty row; defaults to "No results". */
  emptyMessage?: React.ReactNode;
  /** Makes the whole row clickable. Clicks on links, buttons, inputs and
   * labels inside the row, and text selections, are ignored. */
  onRowClick?: (row: Row<TData>, event: React.MouseEvent<HTMLElement>) => void;
};

const INTERACTIVE =
  "a, button, input, select, textarea, label, [role='checkbox'], [role='menuitem']";

function rowClickHandler<TData>(
  row: Row<TData>,
  onRowClick: TableProps<TData>["onRowClick"]
) {
  if (!onRowClick) return undefined;
  return (event: React.MouseEvent<HTMLTableRowElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return;
    onRowClick(row, event);
  };
}

function Table<TData>({
  className,
  isLoading,
  table,
  emptyMessage = "No results",
  onRowClick,
}: TableProps<TData>) {
  return (
    <div
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn("w-full caption-bottom text-sm", className)}
      >
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-left hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        onClick={header.column.getToggleSortingHandler()}
                        aria-label={`Sort by ${typeof header.column.columnDef.header === "string" ? header.column.columnDef.header : header.column.id}`}
                        title="Toggle sort order"
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        <span aria-hidden="true">
                          {header.column.getIsSorted() === "asc"
                            ? "↑"
                            : header.column.getIsSorted() === "desc"
                              ? "↓"
                              : "↕"}
                        </span>
                      </button>
                    ) : (
                      flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows?.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                onClick={rowClickHandler(row, onRowClick)}
                className={onRowClick ? "cursor-pointer" : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={table.getVisibleLeafColumns().length}
                className="h-24 text-center"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-100" />
                  </div>
                ) : (
                  emptyMessage
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </table>
    </div>
  );
}

export default Table;
