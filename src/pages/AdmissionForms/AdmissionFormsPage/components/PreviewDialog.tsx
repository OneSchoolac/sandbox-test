import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FilterSelect } from "@/components/FilterSelect";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { useInstitutes } from "@/pages/Institutes/shared/store";
import type { AdmissionFormDefinition, Locale } from "@/types/formBuilder";
import { useState } from "react";
import { toast } from "react-toastify";
import { levelMeta } from "../templates";

type PreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: AdmissionFormDefinition;
};

const ADMISSION_YEAR = new Date().getFullYear() + 1;

// Figma 02.03 · Applicant preview: steps with Back / Next; nothing is saved.
// The class and language pickers let the owner check "Show for" rules and Bangla labels.
export function PreviewDialog({
  open,
  onOpenChange,
  form,
}: PreviewDialogProps) {
  const institutes = useInstitutes();
  const institute =
    institutes.find((item) => form.assignedInstituteIds.includes(item.id)) ??
    institutes[0];
  const classes = levelMeta[form.level].classes;
  const [applyingClass, setApplyingClass] = useState(
    classes.includes("Class 6") ? "Class 6" : classes[0]
  );
  const [locale, setLocale] = useState<Locale>("en");

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title={`Preview · ${form.name}`}
      description="This is what applicants see on the institute’s website. Nothing you type here is saved."
      footer={
        <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
          Close preview
        </Button>
      }
    >
      {form.sections.length === 0 ? (
        <p className="text-muted-foreground py-10 text-center text-sm">
          Add a section and some fields to preview this form.
        </p>
      ) : (
        <FormRenderer
          // Restart from step 1 when the audience or language changes.
          key={`${applyingClass}-${locale}`}
          sections={form.sections}
          settings={form.settings}
          context={{ applyingClass }}
          locale={locale}
          completeLabel="Submit application"
          onComplete={() => toast.info("Preview finished — nothing was saved")}
          header={
            <div className="flex flex-wrap items-center gap-3">
              {institute && (
                <InitialsAvatar
                  initials={institute.initials}
                  tone={institute.avatarTone}
                  shape="square"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{institute?.name}</p>
                <p className="text-muted-foreground text-sm">
                  Online admission {ADMISSION_YEAR} · {applyingClass}
                </p>
              </div>
              {form.settings.languages.includes("bn") && (
                <ChipGroup
                  type="single"
                  aria-label="Language"
                  value={locale}
                  onValueChange={setLocale}
                  options={[
                    { value: "en", label: "English" },
                    { value: "bn", label: "বাংলা" },
                  ]}
                />
              )}
              <FilterSelect
                label="Preview as"
                value={applyingClass}
                onValueChange={setApplyingClass}
                options={classes.map((name) => ({ value: name, label: name }))}
              />
            </div>
          }
        />
      )}
    </DialogShell>
  );
}
