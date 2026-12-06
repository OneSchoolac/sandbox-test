import type { AdmissionForm } from "@/types/admissionForm";
import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import ActionsCell from "./Columns/ActionCell";

export const columns: ColumnDef<AdmissionForm>[] = [
  // {
  //   id: "select",
  //   header: ({ table }) => (
  //     <Checkbox
  //       checked={
  //         table.getIsAllPageRowsSelected() ||
  //         (table.getIsSomePageRowsSelected() && "indeterminate")
  //       }
  //       onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
  //       aria-label="Select all"
  //     />
  //   ),
  //   cell: ({ row }) => (
  //     <Checkbox
  //       checked={row.getIsSelected()}
  //       onCheckedChange={(value) => row.toggleSelected(!!value)}
  //       aria-label="Select row"
  //     />
  //   ),
  //   enableSorting: false,
  //   enableHiding: false,
  // },
  {
    accessorKey: "title",
    header: "Title",
  },
  {
    accessorKey: "target_session_id",
    header: "Target Session",
  },
  {
    id: "sections_count",
    header: "Sections",
    cell: ({ row }) => row.original.sections.length,
  },
  {
    accessorKey: "publish_online",
    header: "Status",
    cell: ({ row }) => (
      <div
        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
          row.original.publish_online
            ? "border-green-500/20 bg-green-500/10 text-green-500"
            : "border-border bg-muted text-muted-foreground"
        }`}
      >
        {row.original.publish_online ? "Published" : "Draft"}
      </div>
    ),
  },
  {
    accessorKey: "created_at",
    header: "Created At",
    cell: ({ row }) => format(new Date(row.original.created_at), "PPP"),
  },
  {
    accessorKey: "updated_at",
    header: "Last Updated",
    cell: ({ row }) => format(new Date(row.original.updated_at), "PPP"),
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => <ActionsCell row={row.original} />,
  },
];
