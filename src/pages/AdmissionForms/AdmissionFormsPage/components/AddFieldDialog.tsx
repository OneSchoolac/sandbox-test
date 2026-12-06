import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { fieldTypes, pickerOrder } from "@/components/FormEngine/fieldTypes";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import type { FieldTypeId } from "@/types/formBuilder";

type AddFieldDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sectionTitle: string;
  onPick: (type: FieldTypeId) => void;
};

// Figma 02.06 · "+ Add field to …" → pick a field type.
export function AddFieldDialog({
  open,
  onOpenChange,
  sectionTitle,
  onPick,
}: AddFieldDialogProps) {
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Add a field"
      description={`To “${sectionTitle}”. Pick a type; you set the label next.`}
      footer={
        <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {pickerOrder.map((type) => {
          const meta = fieldTypes[type];
          const Icon = meta.icon;
          return (
            <li key={type}>
              <button
                type="button"
                onClick={() => onPick(type)}
                className="hover:border-ring/50 hover:bg-ring/5 focus-visible:ring-ring/50 flex w-full items-center gap-3 rounded-lg border p-3.5 text-left outline-none focus-visible:ring-[3px]"
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-md",
                    toneClass.brand
                  )}
                >
                  <Icon className="size-4.5" />
                </span>
                <span className="grid">
                  <span className="text-sm font-semibold">{meta.label}</span>
                  <span className="text-muted-foreground text-xs">
                    {meta.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </DialogShell>
  );
}
