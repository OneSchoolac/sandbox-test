import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import type { AdmissionFormDefinition } from "@/types/formBuilder";
import { IconArchive } from "@tabler/icons-react";
import { useId, useState } from "react";
import { plural } from "../summary";

type ArchiveDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: AdmissionFormDefinition;
  /** Published forms the institutes can move to. */
  targets: AdmissionFormDefinition[];
  onArchive: (moveToId?: string) => void;
  archiving?: boolean;
};

// Figma 02.08 · Menu → "Archive form" → confirm and move institutes.
export function ArchiveDialog({
  open,
  onOpenChange,
  form,
  targets,
  onArchive,
  archiving = false,
}: ArchiveDialogProps) {
  const selectId = useId();
  const used = form.assignedInstituteIds.length;
  const [moveTo, setMoveTo] = useState(targets[0]?.id ?? "");
  const blocked = used > 0 && !moveTo;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconArchive}
      iconTone="danger"
      title="Archive this form?"
      description={
        used > 0
          ? `${plural(used, "institute")} use it now. Pick the form they move to. Applications already received are kept.`
          : "No institute uses it. Applications already received are kept."
      }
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
            disabled={blocked || archiving}
            onClick={() => onArchive(used > 0 ? moveTo : undefined)}
          >
            {archiving ? "Archiving…" : "Archive form"}
          </Button>
        </>
      }
    >
      {used > 0 &&
        (targets.length > 0 ? (
          <div className="grid gap-2">
            <Label htmlFor={selectId} className="font-semibold">
              Move institutes to
            </Label>
            <Select value={moveTo} onValueChange={setMoveTo}>
              <SelectTrigger
                id={selectId}
                className="w-full data-[size=default]:h-11"
              >
                <SelectValue placeholder="Choose a form" />
              </SelectTrigger>
              <SelectContent>
                {targets.map((target) => (
                  <SelectItem key={target.id} value={target.id}>
                    {target.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <p className="bg-muted/60 text-muted-foreground rounded-lg p-3 text-sm">
            Publish another form first so these institutes have one to move to.
          </p>
        ))}
    </DialogShell>
  );
}
