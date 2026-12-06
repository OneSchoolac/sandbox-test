import { Switch } from "@/components/common/Switch";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { toneDotClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatTaka } from "@/utils/currency";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { InstituteActionsMenu } from "../../shared/InstituteActionsMenu";
import { planMeta } from "../../shared/plans";
import type { Institute } from "../type";

const numberFormatter = new Intl.NumberFormat("en-US");

const isLate = (institute: Institute) =>
  institute.renewalState === "overdue" || institute.renewalState === "expired";

type ColumnOptions = {
  onSubscriptionChange: (id: string, on: boolean) => void;
};

export const getInstituteColumns = ({
  onSubscriptionChange,
}: ColumnOptions): ColumnDef<Institute>[] => [
  {
    accessorKey: "name",
    header: "Institute",
    cell: ({ row }) => (
      <div className="flex min-w-60 items-center gap-3">
        <InitialsAvatar
          initials={row.original.initials}
          tone={row.original.avatarTone}
          shape="square"
        />
        <div className="min-w-0">
          <Link
            to="/institutes/$instituteId"
            params={{ instituteId: row.original.id }}
            className="hover:text-ring focus-visible:ring-ring/50 block truncate rounded-sm font-semibold outline-none hover:underline focus-visible:ring-[3px]"
          >
            {row.original.name}
          </Link>
          <p className="text-muted-foreground text-xs">
            EIIN {row.original.eiin} · {row.original.district}
          </p>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "plan",
    header: "Plan",
    cell: ({ row }) => {
      const plan = planMeta[row.original.plan];
      return <StatusBadge tone={plan.tone}>{plan.label}</StatusBadge>;
    },
  },
  {
    accessorKey: "students",
    header: () => <div className="text-right">Students</div>,
    cell: ({ row }) => (
      <div className="text-right font-medium tabular-nums">
        {row.original.students === null
          ? "—"
          : numberFormatter.format(row.original.students)}
      </div>
    ),
  },
  {
    id: "teachersStaff",
    header: () => <div className="text-right">Teachers / Staff</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">
        {row.original.teachers} / {row.original.staff}
      </div>
    ),
  },
  {
    accessorKey: "onlineNow",
    header: () => <div className="text-right">Online now</div>,
    cell: ({ row }) => {
      const online = row.original.onlineNow;
      return (
        <div className="flex items-center justify-end gap-1.5 tabular-nums">
          <span
            className={cn(
              "size-2 rounded-full",
              online > 0 ? toneDotClass.success : "bg-muted-foreground/40"
            )}
          />
          {online}
        </div>
      );
    },
  },
  {
    id: "renewal",
    header: "Renewal",
    cell: ({ row }) => (
      <div>
        <p
          className={cn(
            "font-medium",
            isLate(row.original) && "text-destructive"
          )}
        >
          {row.original.renewalDate}
        </p>
        <p className="text-muted-foreground text-xs">
          {row.original.renewalNote}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "due",
    header: () => <div className="text-right">Due</div>,
    cell: ({ row }) => {
      const { due } = row.original;
      return (
        <div
          className={cn(
            "text-right font-semibold tabular-nums",
            due && toneTextClass[isLate(row.original) ? "danger" : "warning"]
          )}
        >
          {due === null ? "—" : formatTaka(due)}
        </div>
      );
    },
  },
  {
    accessorKey: "subscriptionOn",
    header: "Subscription",
    cell: ({ row }) => {
      const { id, name, subscriptionOn } = row.original;
      return (
        <label className="text-muted-foreground flex w-fit items-center gap-2 text-xs">
          <Switch
            checked={subscriptionOn}
            onCheckedChange={(on) => onSubscriptionChange(id, on)}
            aria-label={`Subscription for ${name}`}
          />
          {subscriptionOn ? "On" : "Off"}
        </label>
      );
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <InstituteActionsMenu institute={row.original} />
      </div>
    ),
  },
];
