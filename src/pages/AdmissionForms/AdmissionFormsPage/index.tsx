import Button from "@/components/common/Button";
import { allFields, localize } from "@/components/FormEngine/utils";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { IconPlus } from "@tabler/icons-react";
import { useState } from "react";
import { QueryState } from "@/components/QueryState";
import { useSendNotice } from "@/pages/Institutes/shared/store";
import { AddFieldDialog } from "./components/AddFieldDialog";
import { ArchiveDialog } from "./components/ArchiveDialog";
import { AssignDialog } from "./components/AssignDialog";
import { FieldDrawer } from "./components/FieldDrawer";
import { FormBuilder } from "./components/FormBuilder";
import { FormsList } from "./components/FormsList";
import { NewFormDialog } from "./components/NewFormDialog";
import { PreviewDialog } from "./components/PreviewDialog";
import { PublishDialog } from "./components/PublishDialog";
import { SectionDialog } from "./components/SectionDialog";
import {
  deleteField,
  deleteSection,
  saveField,
  saveSection,
  useArchiveForm,
  useAssignForm,
  useCreateForm,
  useDuplicateForm,
  useFormDefinition,
  useFormsState,
  usePublishForm,
} from "./store";
import { newField } from "./templates";
import type { FormsDialog } from "./type";

// Figma "02 · Menu 2 · Admission Forms" (02.00 – 02.08).
export default function AdmissionFormsPage() {
  const { query: formsQuery, forms: allForms } = useFormsState();
  const forms = allForms.filter((form) => form.status !== "archived");
  const [selectedId, setSelectedId] = useState("");
  const summary = forms.find((form) => form.id === selectedId) ?? forms[0];
  const { query: formQuery, form: selected } = useFormDefinition(summary?.id);
  const createForm = useCreateForm();
  const duplicateForm = useDuplicateForm();
  const publishForm = usePublishForm();
  const archiveForm = useArchiveForm();
  const assignForm = useAssignForm();
  const sendNotice = useSendNotice();

  // One overlay at a time; the last one stays mounted while it animates out.
  const [dialog, setDialog] = useState<FormsDialog | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const openDialog = (next: FormsDialog) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  };
  const close = () => setOpen(false);
  const shared = { open, onOpenChange: setOpen };

  const section =
    dialog && "sectionId" in dialog
      ? selected?.sections.find((item) => item.id === dialog.sectionId)
      : undefined;

  const duplicate = () => {
    if (!selected) return;
    duplicateForm.mutate(selected, {
      onSuccess: (copy) => setSelectedId(copy.id),
    });
  };

  return (
    <Page>
      <PageHeader
        title="Admission Forms"
        description="Build a form once and assign it to any institute. Each institute can use a different form."
        actions={
          <Button
            size="lg"
            className="px-4"
            onClick={() => openDialog({ kind: "new" })}
          >
            <IconPlus />
            New form
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[18.5rem_minmax(0,1fr)]">
        <QueryState query={formsQuery} label="forms" loadingClassName="h-96">
          <FormsList
            forms={forms}
            selectedId={summary?.id ?? ""}
            onSelect={setSelectedId}
          />
        </QueryState>
        {!summary ? (
          formsQuery.isSuccess && (
            <p className="text-muted-foreground py-16 text-center text-sm">
              No forms yet. Create one with “New form”.
            </p>
          )
        ) : selected ? (
          <FormBuilder
            form={selected}
            openDialog={openDialog}
            onDuplicate={duplicate}
          />
        ) : (
          <QueryState query={formQuery} label="this form" loadingClassName="h-[32rem]">
            {null}
          </QueryState>
        )}
      </div>

      {dialog?.kind === "new" && (
        <NewFormDialog
          key={session}
          {...shared}
          forms={forms}
          creating={createForm.isPending}
          onCreate={(values) =>
            createForm.mutate(values, {
              onSuccess: (form) => {
                setSelectedId(form.id);
                close();
              },
            })
          }
        />
      )}

      {selected && (
        <>
          {dialog?.kind === "preview" && (
            <PreviewDialog key={session} {...shared} form={selected} />
          )}
          {dialog?.kind === "publish" && (
            <PublishDialog
              key={session}
              {...shared}
              form={selected}
              publishing={publishForm.isPending}
              onPublish={(notifyAdmins) =>
                publishForm.mutate(selected, {
                  onSuccess: (published) => {
                    close();
                    if (notifyAdmins) {
                      sendNotice.mutate({
                        institute_ids: selected.assignedInstituteIds,
                        kind: "general",
                        channels: ["email"],
                        recipients: ["admin"],
                        subject: `Admission form updated: ${published.name}`,
                        body:
                          `OneSchool published version ${published.version} of “${published.name}”. ` +
                          "New applications use it from now on; applications already sent keep their answers.",
                      });
                    }
                  },
                })
              }
            />
          )}
          {dialog?.kind === "archive" && (
            <ArchiveDialog
              key={session}
              {...shared}
              form={selected}
              targets={forms.filter(
                (form) => form.id !== selected.id && form.status === "published"
              )}
              archiving={archiveForm.isPending}
              onArchive={(moveToId) =>
                archiveForm.mutate(
                  { form: selected, moveToId },
                  {
                    onSuccess: () => {
                      setSelectedId(
                        moveToId ??
                          forms.find((form) => form.id !== selected.id)?.id ??
                          ""
                      );
                      close();
                    },
                  }
                )
              }
            />
          )}
          {dialog?.kind === "assign" && (
            <AssignDialog
              key={session}
              {...shared}
              form={selected}
              saving={assignForm.isPending}
              onSave={(ids) =>
                assignForm.mutate(
                  { form: selected, instituteIds: ids },
                  { onSuccess: () => close() }
                )
              }
            />
          )}
          {dialog?.kind === "pickType" && section && (
            <AddFieldDialog
              key={session}
              {...shared}
              sectionTitle={localize(section.title)}
              onPick={(type) =>
                openDialog({
                  kind: "field",
                  sectionId: section.id,
                  field: newField(type),
                  isNew: true,
                })
              }
            />
          )}
          {dialog?.kind === "field" && section && (
            <FieldDrawer
              key={session}
              {...shared}
              section={section}
              field={dialog.field}
              isNew={dialog.isNew}
              takenKeys={allFields(selected.sections).map((field) => field.key)}
              onSave={(field) => {
                saveField(selected.id, section.id, field);
                close();
              }}
              onDelete={() => {
                deleteField(selected.id, dialog.field.id);
                close();
              }}
            />
          )}
          {dialog?.kind === "section" && (
            <SectionDialog
              key={session}
              {...shared}
              section={dialog.section}
              onSave={(title) => {
                saveSection(selected.id, { id: dialog.section?.id, title });
                close();
              }}
              onDelete={() => {
                if (dialog.section)
                  deleteSection(selected.id, dialog.section.id);
                close();
              }}
            />
          )}
        </>
      )}
    </Page>
  );
}
