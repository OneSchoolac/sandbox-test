import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import type { ColumnDef } from "@tanstack/react-table";
import { RowActions, type AccountDialogKind } from "./RowActions";
import { roleMeta, statusMeta, type UserAccount } from "./type";

type ColumnOptions = {
  apiBase: string;
  canViewAs: boolean;
  onOpen: (kind: AccountDialogKind, account: UserAccount) => void;
};

// PRD identity/06 §Table.
export const accountColumns = ({
  apiBase,
  canViewAs,
  onOpen,
}: ColumnOptions): ColumnDef<UserAccount>[] => [
  {
    accessorKey: "name",
    header: "User",
    cell: ({ row }) => (
      <div className="flex min-w-44 items-center gap-2.5">
        <InitialsAvatar initials={row.original.initials} className="size-8" />
        <span className="truncate font-medium">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }) => {
      const meta = roleMeta[row.original.role];
      return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
    },
  },
  {
    accessorKey: "email",
    header: "Sign-in email",
    cell: ({ row }) => (
      <span
        className="text-muted-foreground block max-w-56 truncate font-mono text-xs"
        title={row.original.email}
      >
        {row.original.email}
      </span>
    ),
  },
  {
    accessorKey: "linkedTo",
    header: "Linked to",
    cell: ({ row }) => (
      <span className="text-muted-foreground whitespace-nowrap">
        {row.original.linkedTo ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const meta = statusMeta[row.original.status];
      return (
        <StatusBadge tone={meta.tone} dot>
          {meta.label}
        </StatusBadge>
      );
    },
  },
  {
    accessorKey: "lastSignIn",
    header: "Last sign-in",
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">
        {row.original.lastSignIn ?? "Never"}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <RowActions
          apiBase={apiBase}
          account={row.original}
          onOpen={onOpen}
          canViewAs={canViewAs}
        />
      </div>
    ),
  },
];
