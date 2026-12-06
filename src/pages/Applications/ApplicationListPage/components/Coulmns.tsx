import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import Dialog from "@/components/common/Dialog";
import DialogContent from "@/components/common/Dialog/DialogContent";
import DialogHeader from "@/components/common/Dialog/DialogHeader";
import DialogOverlay from "@/components/common/Dialog/DialogOverlay";
import DialogPortal from "@/components/common/Dialog/DialogPortal";
import DialogTitle from "@/components/common/Dialog/DialogTitle";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuLabel from "@/components/common/DropdownMenu/DropdownMenuLabel";
import DropdownMenuRadioGroup from "@/components/common/DropdownMenu/DropdownMenuRadioGroup";
import DropdownMenuRadioItem from "@/components/common/DropdownMenu/DropdownMenuRadioItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { useNavigate } from "@tanstack/react-router";
import { type ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import React, { useState } from "react";
import { ProfileForm } from "./ViewForm";

// Defining the data type for Applications
export type Applications = {
  id: string;
  syl: string;
  name: string;
  applied_at: string;
  selected_class: string;
  payment_status: string;
  status: "screened" | "approved" | string;
  mobile_no: string;
};

// Status cell component
const StatusCell: React.FC<{ initialStatus: Applications["status"] }> = ({
  initialStatus,
}) => {
  const [status, setStatus] = useState<Applications["status"]>(initialStatus);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">{status}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuRadioGroup value={status} onValueChange={setStatus}>
          <DropdownMenuRadioItem value="screened">
            Screened
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="approved">
            Approved
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// Actions cell component with View Profile dialog
const ActionsCell: React.FC<{ row: Applications }> = ({ row }) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      {/* Action menu with dropdown options */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setIsDialogOpen(true)}>
            View
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              navigate({ to: `/applications/applications/${row.id}` })
            }
          >
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem>Print</DropdownMenuItem>
          <DropdownMenuItem>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Dialog for viewing profile */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogPortal>
          <DialogOverlay className="fixed inset-0 bg-black/50" />
          <DialogContent
            className="sm:max-w-md"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document.body.style.pointerEvents = "";
            }}
          >
            <DialogHeader>
              <DialogTitle>Update Application</DialogTitle>
            </DialogHeader>

            {/* Pass the row data into the ProfileForm */}
            <ProfileForm
              defaultValues={{
                name: row.name,
                applied_at: row.applied_at,
                selected_class: row.selected_class,
                payment_status: row.payment_status,
                status: row.status as "screened" | "approved",
                mobile_no: row.mobile_no,
              }}
            />
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </>
  );
};

// Table column definitions
export const columns: ColumnDef<Applications>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => {
          row.toggleSelected(!!value);
        }}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "syl",
    header: "SYL",
  },
  {
    accessorKey: "name",
    header: "Name",
  },
  {
    accessorKey: "applied_at",
    header: "Applied At",
  },
  {
    accessorKey: "selected_class",
    header: "Selected Class",
  },
  {
    accessorKey: "payment_status",
    header: "Payment Status",
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusCell initialStatus={row.original.status} />,
  },
  {
    accessorKey: "mobile_no",
    header: "Mobile No",
  },
  {
    id: "actions",
    header: "Actions",
    cell: ({ row }) => <ActionsCell row={row.original} />, // Action cell for "View"
  },
];
