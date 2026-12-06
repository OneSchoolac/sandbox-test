import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { diffSections } from "@/components/FormEngine/utils";
import type { AdmissionFormDefinition } from "@/types/formBuilder";
import { IconInfoCircle } from "@tabler/icons-react";
import { useState } from "react";
import { plural } from "../summary";

type PublishDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: AdmissionFormDefinition;
  onPublish: (notifyAdmins: boolean) => void;
  publishing?: boolean;
};

// Figma 02.04 · "Publish changes" → confirm with a summary of what changed.
export function PublishDialog({
  open,
  onOpenChange,
  form,
  onPublish,
  publishing = false,
}: PublishDialogProps) {
  const [notify, setNotify] = useState(true);
  const changes = diffSections(form.publishedSections, form.sections);
  const nextVersion = `v${form.version + 1}`;
  const used = form.assignedInstituteIds.length;

  const rows = [
    { label: "Fields added", value: changes.added },
    { label: "Fields changed", value: changes.changed },
    ...(changes.removed
      ? [{ label: "Fields removed", value: changes.removed }]
      : []),
    { label: "New version", value: nextVersion },
  ];

  const description =
    form.version === 0
      ? `“${form.name}” becomes available to institutes. You can keep editing and publish new versions later.`
      : `${used > 0 ? `${plural(used, "institute")} use` : "No institutes use"} “${form.name}”. New applications use the new version; applications already sent keep their answers.`;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconInfoCircle}
      title={form.version === 0 ? "Publish this form?" : "Publish changes?"}
      description={description}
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
            size="lg"
            disabled={publishing}
            onClick={() => onPublish(notify && used > 0)}
          >
            Publish {nextVersion}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <dl className="bg-muted/60 grid gap-2.5 rounded-lg p-4 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-semibold tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        {used > 0 && (
          <CheckboxField
            checked={notify}
            onCheckedChange={setNotify}
            label="Email institute admins about the change"
          />
        )}
      </div>
    </DialogShell>
  );
}
