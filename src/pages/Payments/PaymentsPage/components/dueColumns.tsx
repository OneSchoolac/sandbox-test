import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { StatusBadge } from "@/components/StatusBadge";
import { formatTaka } from "@/utils/currency";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import type { DueItem } from "../type";

type DueColumnActions = {
  onRemind: (item: DueItem) => void;
  onPaid: (item: DueItem) => void;
  /** Institute id for a name, when the institute exists in the workspace. */
  instituteIdFor: (name: string) => string | undefined;
};

export const getDueColumns = ({
  onRemind,
  onPaid,
  instituteIdFor,
}: DueColumnActions): ColumnDef<DueItem>[] => [
  {
    id: "select",
    header: () => <span className="sr-only">Select</span>,
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked === true)}
        aria-label={`Select ${row.original.institute}`}
        className="data-[state=checked]:border-primary dark:data-[state=checked]:bg-ring dark:data-[state=checked]:border-ring"
      />
    ),
  },
  {
    accessorKey: "institute",
    header: "Institute",
    cell: ({ row }) => {
      const instituteId = instituteIdFor(row.original.institute);
      return (
        <div className="flex min-w-48 flex-col">
          {instituteId ? (
            // Institute name → Institute detail › Payments (interaction map 04).
            <Link
              to="/institutes/$instituteId"
              params={{ instituteId }}
              search={{ tab: "payments" }}
              className="hover:text-ring font-semibold hover:underline"
            >
              {row.original.institute}
            </Link>
          ) : (
            <span className="font-semibold">{row.original.institute}</span>
          )}
          <span className="text-muted-foreground text-xs">
            {row.original.plan} · {row.original.district}
          </span>
        </div>
      );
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
    accessorKey: "dueDate",
    header: "Due date",
    cell: ({ row }) => format(parseISO(row.original.dueDate), "dd MMM yyyy"),
  },
  {
    accessorKey: "daysLate",
    header: "Status",
    cell: ({ row }) => {
      const { daysLate } = row.original;
      return daysLate > 0 ? (
        <StatusBadge tone="danger">{daysLate} days late</StatusBadge>
      ) : (
        <StatusBadge tone="warning">Due in {-daysLate} days</StatusBadge>
      );
    },
  },
  {
    accessorKey: "lastReminder",
    header: "Last reminder",
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.lastReminder ?? "Not sent"}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          aria-label={`Remind ${row.original.institute}`}
          onClick={() => onRemind(row.original)}
        >
          Remind
        </Button>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Record payment for ${row.original.institute}`}
          onClick={() => onPaid(row.original)}
        >
          Paid?
        </Button>
      </div>
    ),
  },
];
