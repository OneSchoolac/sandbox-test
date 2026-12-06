import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatTaka } from "@/utils/currency";
import { IconChevronRight } from "@tabler/icons-react";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { methodMeta, statusMeta } from "../meta";
import type { Payment } from "../type";

/** Columns for Payment history; the invoice and chevron open the drawer (04.03). */
export const getHistoryColumns = (
  onOpen: (paymentId: string) => void
): ColumnDef<Payment>[] => [
  {
    accessorKey: "invoice",
    header: "Invoice",
    cell: ({ row }) => (
      <button
        type="button"
        onClick={() => onOpen(row.original.id)}
        className="text-foreground/80 hover:text-ring font-mono text-sm hover:underline"
      >
        {row.original.invoice ?? "Advance"}
      </button>
    ),
  },
  {
    accessorKey: "institute",
    header: "Institute",
    cell: ({ row }) => (
      <span className="font-medium whitespace-nowrap">
        {row.original.institute}
      </span>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {format(parseISO(row.original.date), "dd MMM yyyy")}
      </span>
    ),
  },
  {
    accessorKey: "method",
    header: "Method",
    cell: ({ row }) => {
      const meta = methodMeta[row.original.method];
      return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
    },
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Amount</div>,
    cell: ({ row }) => (
      <div className="text-right font-semibold tabular-nums">
        {formatTaka(row.original.amount)}
      </div>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status];
      return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
    },
  },
  {
    id: "open",
    header: () => <span className="sr-only">Details</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => onOpen(row.original.id)}
        >
          <IconChevronRight />
          <span className="sr-only">
            Open payment {row.original.invoice ?? "(advance)"}
          </span>
        </Button>
      </div>
    ),
  },
];
