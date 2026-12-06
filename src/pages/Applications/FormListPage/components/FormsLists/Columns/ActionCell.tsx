import {
  Dialog,
  DialogContent,
  DialogPortal,
  DialogTitle,
} from "@radix-ui/react-dialog";
import { Eye } from "lucide-react";

import { useAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import Button from "@/components/common/Button";
import DialogFooter from "@/components/common/Dialog/DialogFooter";
import DialogHeader from "@/components/common/Dialog/DialogHeader";
import DialogOverlay from "@/components/common/Dialog/DialogOverlay";
import type { AdmissionForm } from "@/types/admissionForm";
import { useNavigate } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useContext, useState } from "react";
import { CreateFormContext } from "../../../context";

const ActionsCell: React.FC<{ row: AdmissionForm }> = ({ row }) => {
  const navigate = useNavigate();
  const { deleteForm } = useAdmissionFormApi();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { setSelectedForm } = useContext(CreateFormContext);

  const handleDelete = () => {
    deleteForm.mutate(row.id, {
      onSuccess: () => {
        setShowDeleteDialog(false);
      },
    });
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate({ to: `/applications/forms/${row.id}` })}
          className="h-8 w-8 p-0"
          title="Preview"
        >
          <span className="sr-only">Preview</span>
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedForm({ id: row.id, action: "edit" })}
          className="h-8 w-8 p-0"
          title="Edit"
        >
          <span className="sr-only">Edit</span>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowDeleteDialog(true)}
          className="h-8 w-8 p-0 text-red-500 hover:text-red-600"
          title="Delete"
        >
          <span className="sr-only">Delete</span>
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogPortal>
          <DialogOverlay className="fixed inset-0 bg-black/50" />
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Delete Form</DialogTitle>
            </DialogHeader>
            <div className="py-4">
              Are you sure you want to delete this form? This action cannot be
              undone.
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowDeleteDialog(false)}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={deleteForm.isPending}
              >
                {deleteForm.isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </>
  );
};

export default ActionsCell;
