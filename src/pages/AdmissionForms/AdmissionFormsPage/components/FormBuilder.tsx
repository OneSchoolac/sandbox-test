import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { fieldTypes, pickerOrder } from "@/components/FormEngine/fieldTypes";
import { diffSections, hasChanges } from "@/components/FormEngine/utils";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { useInstitutes } from "@/pages/Institutes/shared/store";
import type { AdmissionFormDefinition, FieldTypeId } from "@/types/formBuilder";
import { cn } from "@/lib/utils";
import { IconBuildingCommunity, IconEye } from "@tabler/icons-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { formBadge, moveField } from "../store";
import { assignmentStatus, formSummary, plural } from "../summary";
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
  const assignmentOf = (id: string) =>
    form.assignments?.find((item) => item.instituteId === id);
  const openCount = (form.assignments ?? []).filter(
    (item) => item.isOpen && item.classes.length
  ).length;
  const [showAll, setShowAll] = useState(false);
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
        <div className="flex flex-wrap items-center gap-2">
          {/* Assigning is the step after publishing: keep it in plain sight,
              and highlighted while no institute has the form. */}
          <Button
            variant="outline"
            size="lg"
            className={cn(
              "px-4",
              usedBy.length === 0 &&
                form.status === "published" &&
                "border-ring/50 bg-ring/10 text-ring hover:bg-ring/15 hover:text-ring"
            )}
            onClick={() => openDialog({ kind: "assign" })}
          >
            <IconBuildingCommunity />
            {usedBy.length === 0
              ? "Assign to institutes"
              : `Assigned · ${usedBy.length}`}
          </Button>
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
            {usedBy.length > 0 && (
              <p className="text-muted-foreground -mt-1 text-xs">
                {openCount > 0
                  ? `Open at ${plural(openCount, "institute")}`
                  : "Not open anywhere yet"}
              </p>
            )}
            {usedBy.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {(showAll ? usedBy : usedBy.slice(0, 6)).map((institute) => {
                  const status = assignmentStatus(assignmentOf(institute.id));
                  return (
                    <li key={institute.id} className="flex gap-2.5 text-sm">
                      <InitialsAvatar
                        initials={institute.initials}
                        tone={institute.avatarTone}
                        shape="square"
                        className="size-6"
                      />
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="truncate">{institute.name}</span>
                        {status.detail && (
                          <span className="text-muted-foreground truncate text-xs">
                            {status.detail}
                          </span>
                        )}
                      </span>
                      <StatusBadge tone={status.tone} className="shrink-0">
                        {status.label}
                      </StatusBadge>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">Not assigned yet.</p>
            )}
            {usedBy.length > 6 && (
              <Button
                variant="link"
                className="text-muted-foreground h-auto justify-start p-0 text-xs"
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? "Show fewer" : `Show all ${usedBy.length}`}
              </Button>
            )}
            <Button
              variant="link"
              className="text-ring h-auto justify-start p-0 font-semibold"
              onClick={() => openDialog({ kind: "assign" })}
            >
              {usedBy.length ? "Change institutes" : "Assign to institutes"}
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
