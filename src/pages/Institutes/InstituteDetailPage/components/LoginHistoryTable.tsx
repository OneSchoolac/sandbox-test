import DataTable from "@/components/DataTable";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { roleLabels } from "../data";
import type { LoginRecord } from "../type";

const columns: ColumnDef<LoginRecord>[] = [
  {
    accessorKey: "name",
    header: "User",
    cell: ({ row }) => (
      <div className="flex min-w-40 items-center gap-2.5">
        <InitialsAvatar initials={row.original.initials} className="size-8" />
        <span className="truncate font-medium">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: "role",
    header: "Role",
    cell: ({ row }) => (
      <StatusBadge>{roleLabels[row.original.role]}</StatusBadge>
    ),
  },
  {
    accessorKey: "action",
    header: "What they did",
    cell: ({ row }) => (
      <span
        className="text-muted-foreground block max-w-44 truncate"
        title={row.original.action}
      >
        {row.original.action}
      </span>
    ),
  },
  {
    accessorKey: "login",
    header: "Login",
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.login}</span>
    ),
  },
  {
    accessorKey: "logout",
    header: "Logout",
    cell: ({ row }) =>
      row.original.logout ? (
        <span className="tabular-nums">{row.original.logout}</span>
      ) : (
        <span className={`font-semibold ${toneTextClass.success}`}>Active</span>
      ),
  },
  {
    accessorKey: "device",
    header: "Device",
    cell: ({ row }) => (
      <span className="text-muted-foreground whitespace-nowrap">
        {row.original.device}
      </span>
    ),
  },
];

type LoginHistoryTableProps = {
  rows: LoginRecord[];
  toolbar: React.ReactNode;
  footer?: React.ReactNode;
};

/** Login & logout history table, used on Overview and Users & activity. */
export function LoginHistoryTable({
  rows,
  toolbar,
  footer,
}: LoginHistoryTableProps) {
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return <DataTable table={table} toolbar={toolbar} footer={footer} />;
}
