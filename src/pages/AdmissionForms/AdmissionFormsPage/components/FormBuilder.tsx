import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { fieldTypes, pickerOrder } from "@/components/FormEngine/fieldTypes";
import { diffSections, hasChanges } from "@/components/FormEngine/utils";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { useInstitutes } from "@/pages/Institutes/shared/store";
import type { AdmissionFormDefinition, FieldTypeId } from "@/types/formBuilder";
import { IconEye } from "@tabler/icons-react";
import { formatDistanceToNow } from "date-fns";
import { formBadge, moveField } from "../store";
import { formSummary } from "../summary";
import { newField } from "../templates";
import type { OpenDialog } from "../type";
import { FormActionsMenu } from "./FormActionsMenu";
import { SectionBlock } from "./SectionBlock";

const overlineClassName =
  "text-muted-foreground text-xs font-semibold tracking-wider uppercase";

type FormBuilderProps = {
  form: AdmissionFormDefinition;
  openDialog: OpenDialog;
  onDuplicate: () => void;
};

// Figma 02.00 · builder: header actions, sections, "Add a field" panel.
export function FormBuilder({
  form,
  openDialog,
  onDuplicate,
}: FormBuilderProps) {
  const institutes = useInstitutes();
  const badge = formBadge(form);
  const changes = diffSections(form.publishedSections, form.sections);
  const neverPublished = form.version === 0;
  const canPublish = neverPublished || hasChanges(changes);
  const usedBy = institutes.filter((item) =>
    form.assignedInstituteIds.includes(item.id)
  );
  const lastSection = form.sections.at(-1);

  const addField = (type: FieldTypeId, sectionId: string) =>
    openDialog({
      kind: "field",
      sectionId,
      field: newField(type),
      isNew: true,
    });

  const meta = [
    formSummary(form),
    neverPublished ? "Never published" : `Published v${form.version}`,
    canPublish && !neverPublished ? "unpublished changes" : undefined,
    `edited ${formatDistanceToNow(new Date(form.updatedAt), { addSuffix: true })}`,
  ].filter(Boolean);

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <header className="flex flex-col gap-4 border-b px-6 py-5 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{form.name}</h2>
            <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
          </div>
          <p className="text-muted-foreground text-sm">{meta.join(" · ")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            className="px-4"
            onClick={() => openDialog({ kind: "preview" })}
          >
            <IconEye />
            Preview
          </Button>
          <Button
            size="lg"
            className="px-4"
            disabled={!canPublish}
            title={canPublish ? undefined : "No changes since the last publish"}
            onClick={() => openDialog({ kind: "publish" })}
          >
            {neverPublished ? "Publish" : "Publish changes"}
          </Button>
          <FormActionsMenu
            onDuplicate={onDuplicate}
            onAssign={() => openDialog({ kind: "assign" })}
            onArchive={() => openDialog({ kind: "archive" })}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_16.5rem]">
        <div className="bg-muted/30 flex flex-col gap-5 p-4 md:p-5">
          {form.sections.map((section, index) => (
            <SectionBlock
              key={section.id}
              section={section}
              index={index}
              onEditField={(field) =>
                openDialog({
                  kind: "field",
                  sectionId: section.id,
                  field,
                  isNew: false,
                })
              }
              onAddField={() =>
                openDialog({ kind: "pickType", sectionId: section.id })
              }
              onEditSection={() => openDialog({ kind: "section", section })}
              onMoveField={(from, to) =>
                moveField(form.id, section.id, from, to)
              }
            />
          ))}
          <Button
            variant="outline"
            size="lg"
            className="w-full border-dashed bg-transparent font-semibold shadow-none dark:bg-transparent"
            onClick={() => openDialog({ kind: "section" })}
          >
            + Add section
          </Button>
        </div>

        <aside className="flex flex-col gap-6 border-t p-5 lg:border-t-0 lg:border-l">
          <div className="flex flex-col gap-3">
            <h3 className={overlineClassName}>Add a field</h3>
            <div className="grid grid-cols-2 gap-2">
              {pickerOrder.map((type) => (
                <Button
                  key={type}
                  variant="outline"
                  size="sm"
                  disabled={!lastSection}
                  title={
                    lastSection
                      ? `Adds to “${lastSection.title.en}”`
                      : undefined
                  }
                  className="justify-start font-medium"
                  onClick={() => lastSection && addField(type, lastSection.id)}
                >
                  + {fieldTypes[type].label}
                </Button>
              ))}
            </div>
            <p className="text-muted-foreground text-xs">
              Institute admins browse available forms and favorite or pin the
              ones they use. They can’t change a form’s fields.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className={`${overlineClassName} flex justify-between`}>
              Used by
              <span className="tracking-normal tabular-nums">
                {usedBy.length}
              </span>
            </h3>
            {usedBy.length > 0 ? (
              <ul className="flex flex-col gap-2.5">
                {usedBy.slice(0, 6).map((institute) => (
                  <li
                    key={institute.id}
                    className="flex items-center gap-2.5 text-sm"
                  >
                    <InitialsAvatar
                      initials={institute.initials}
                      tone={institute.avatarTone}
                      shape="square"
                      className="size-6"
                    />
                    <span className="truncate">{institute.name}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">Not assigned yet.</p>
            )}
            <Button
              variant="link"
              className="text-ring h-auto justify-start p-0 font-semibold"
              onClick={() => openDialog({ kind: "assign" })}
            >
              Assign to institutes
            </Button>
          </div>

          <p className="bg-ring/10 text-ring rounded-lg p-3 text-xs leading-relaxed">
            Institute admins pick this form per class, then favorite or pin it
            for quick access. They can set it live or archive it, but can’t
            change its fields.
          </p>
        </aside>
      </div>
    </Card>
  );
}
