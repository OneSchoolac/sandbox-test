import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconTrash } from "@tabler/icons-react";
import type { Subject } from "../type";

type RemoveSubjectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: Subject;
  onRemove: () => void;
  removing?: boolean;
};

// Figma 03.04 · 🗑 on an unused subject → remove confirm.
export function RemoveSubjectDialog({
  open,
  onOpenChange,
  subject,
  onRemove,
  removing = false,
}: RemoveSubjectDialogProps) {
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconTrash}
      iconTone="danger"
      title={`Remove ${subject.name}?`}
      description={`Code ${subject.code} · no institute uses it. It disappears from every admin’s subject list. You can add it again later.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={onRemove}
            disabled={removing}
          >
            Remove subject
          </Button>
        </>
      }
    />
  );
}
