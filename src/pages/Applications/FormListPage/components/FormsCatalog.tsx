import { errorMessage } from "@/api/errors";
import { getAssignedTemplate, listAdmissionForms, purgeFormFiles, setFormAvailability, type AdmissionCatalogItem } from "@/api/services/admissionsService";
import { formatDhaka } from "@/utils/dhakaTime";
import { FormStatusBadge } from "./FormStatusBadge";
import { SetClassesDialog } from "./SetClassesDialog";
import { ShareApplyLink } from "./ShareApplyLink";
import UpdateForm from "./FormsLists/UpdateForm";
import { useAdmissionFormApi, useSingleAdmissionFormApi } from "@/api/hooks/useAdmissionFormApi";
import { useAcademicYears } from "@/api/hooks/useSchool";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import TableBody from "@/components/common/Table/TableBody";
import TableCell from "@/components/common/Table/TableCell";
import TableHead from "@/components/common/Table/TableHead";
import TableHeader from "@/components/common/Table/TableHeader";
import TableRow from "@/components/common/Table/TableRow";
import { IconDots, IconEye, IconFileX, IconPencil, IconTrash } from "@tabler/icons-react";
import Drawer from "react-modern-drawer";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { QueryState } from "@/components/QueryState";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "react-toastify";

const formKey = ["admissions", "forms"];

export default function FormsCatalog() {
  const forms = useQuery({ queryKey: formKey, queryFn: listAdmissionForms });
  const [editing, setEditing] = useState<AdmissionCatalogItem | null>(null);
  const [preview, setPreview] = useState<AdmissionCatalogItem | null>(null);
  const [purging, setPurging] = useState<AdmissionCatalogItem | null>(null);
  const [deleting, setDeleting] = useState<AdmissionCatalogItem | null>(null);
  const [formEditId, setFormEditId] = useState<string>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { deleteForm } = useAdmissionFormApi();
  const formDetail = useSingleAdmissionFormApi(formEditId);
  const years = useAcademicYears();
  const template = useQuery({
    queryKey: ["admissions", "template", preview?.id],
    queryFn: () => getAssignedTemplate(preview!.id),
    enabled: preview?.source === "template",
  });
  const purge = useMutation({
    mutationFn: (form: AdmissionCatalogItem) => purgeFormFiles(form.source, form.id),
    onSuccess: (result) => {
      setPurging(null);
      toast.success(result.deleted ? `${result.deleted} file${result.deleted === 1 ? "" : "s"} deleted` : "No files to delete");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const accepting = (form: AdmissionCatalogItem) => form.accepting ?? form.is_open;
  // Never show the raw id.
  const session = (form: AdmissionCatalogItem) => {
    if (!form.academic_year_id) return "Not set";
    if (years.isPending) return "…";
    return years.data?.items.find(year => year.id === form.academic_year_id)?.name ?? "—";
  };

  return <>
    <ShareApplyLink readmission={forms.data?.items.some(form => form.purpose === "readmission")} />
    <QueryState query={forms} label="admission forms">
      {forms.data?.items.length ? <div className="bg-card overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Form</TableHead>
              <TableHead>Academic year</TableHead>
              <TableHead>Classes</TableHead>
              <TableHead className="text-right">Applications</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-4"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {forms.data.items.map(form => <TableRow key={`${form.source}:${form.id}`}>
              <TableCell className="min-w-48 py-3 pl-4 whitespace-normal">
                <p className="font-medium">{form.title}</p>
                <p className="text-muted-foreground text-xs">{form.source === "template" ? `OneSchool form · v${form.version}` : "Institute form"}</p>
              </TableCell>
              <TableCell>{session(form)}</TableCell>
              <TableCell className="min-w-40 whitespace-normal">
                {form.classes.length ? form.classes.join(", ") : <span className="text-muted-foreground">None</span>}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {form.application_count ? <a className="text-primary dark:text-ring font-medium underline underline-offset-4"
                  aria-label={`${form.application_count} application${form.application_count === 1 ? "" : "s"} for ${form.title}`}
                  href={`/applications/overview?form_source=${form.source}&form_id=${form.id}`}>{form.application_count}</a>
                  : <span className="text-muted-foreground">0</span>}
              </TableCell>
              <TableCell>
                <FormStatusBadge form={form} />
                {form.closes_at && accepting(form) && <p className="text-muted-foreground mt-1 text-xs">Closes {formatDhaka(form.closes_at)}</p>}
              </TableCell>
              <TableCell className="pr-4">
                <div className="flex items-center justify-end gap-2">
                  {form.available && <Button size="sm" variant="outline" onClick={() => setEditing(form)}>Set classes</Button>}
                  {(form.available || form.source === "legacy") && <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <IconDots />
                        <span className="sr-only">More actions for {form.title}</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64 p-1.5">
                      <DropdownMenuItem className="py-2" onSelect={() => form.source === "template"
                        ? setPreview(form)
                        : void navigate({ to: "/applications/forms/$id", params: { id: form.id } })}>
                        <IconEye />Preview
                      </DropdownMenuItem>
                      {form.source === "legacy" && <DropdownMenuItem className="py-2" onSelect={() => setFormEditId(form.id)}>
                        <IconPencil />Edit form
                      </DropdownMenuItem>}
                      {((!accepting(form) && form.application_count > 0) || form.source === "legacy") && <DropdownMenuSeparator />}
                      {!accepting(form) && form.application_count > 0 && <DropdownMenuItem variant="destructive" className="py-2" onSelect={() => setPurging(form)}>
                        <IconFileX />Delete applicants' files
                      </DropdownMenuItem>}
                      {/* The database refuses to delete a form that has applications. */}
                      {form.source === "legacy" && <DropdownMenuItem variant="destructive" className="py-2" disabled={form.application_count > 0} onSelect={() => setDeleting(form)}>
                        <IconTrash />{form.application_count > 0 ? "Can't delete: has applications" : "Delete form"}
                      </DropdownMenuItem>}
                    </DropdownMenuContent>
                  </DropdownMenu>}
                </div>
              </TableCell>
            </TableRow>)}
          </TableBody>
        </table>
      </div> : <p className="text-muted-foreground rounded-xl border p-6 text-sm">No forms yet. Create one with New form, or ask OneSchool to assign a form.</p>}
    </QueryState>
    <Drawer open={!!formEditId} direction="right" className="max-w-[600px] !w-full !bg-background overflow-auto p-4" onClose={() => setFormEditId(undefined)}>
      {formDetail.isFetching ? "Loading..." : formDetail.data ? <UpdateForm key={formDetail.data.id} data={formDetail.data} /> : null}
    </Drawer>
    <DialogShell open={!!deleting} onOpenChange={open => { if (!open) setDeleting(null); }} title="Delete form?" iconTone="danger"
      description={deleting ? `Deletes “${deleting.title}”. This can't be undone.` : ""}
      footer={<><Button variant="outline" type="button" onClick={() => setDeleting(null)}>Cancel</Button><Button variant="destructive" disabled={deleteForm.isPending} onClick={() => deleting && deleteForm.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}>{deleteForm.isPending ? "Deleting…" : "Delete form"}</Button></>} />
    {editing && <SetClassesDialog key={`${editing.source}:${editing.id}`} form={editing}
      forms={forms.data?.items ?? []} years={years.data?.items ?? []} onClose={() => setEditing(null)}
      onSave={async input => {
        await setFormAvailability(editing.source, editing.id, input);
        await queryClient.invalidateQueries({ queryKey: formKey });
      }} />}
    <DialogShell open={!!purging} onOpenChange={open => { if (!open) setPurging(null); }} title="Delete applicants' files?" iconTone="danger"
      description={purging ? `Deletes the photos and documents uploaded with “${purging.title}” by applicants who were not accepted or enrolled. Accepted and enrolled applicants keep theirs. This can't be undone.` : ""}
      footer={<><Button variant="outline" type="button" onClick={() => setPurging(null)}>Cancel</Button><Button variant="destructive" disabled={purge.isPending} onClick={() => purging && purge.mutate(purging)}>{purge.isPending ? "Deleting…" : "Delete files"}</Button></>} />
    <DialogShell open={!!preview} onOpenChange={open => { if (!open) setPreview(null); }} size="xl"
      title={preview ? `Preview · ${preview.title}` : "Preview"}
      description="This is the published form. Preview answers are not submitted."
      footer={<Button variant="outline" onClick={() => setPreview(null)}>Close</Button>}>
      <QueryState query={template} label="published form">
        {template.data && <FormRenderer sections={template.data.sections} settings={template.data.settings}
          context={{ applyingClass: preview?.classes[0] }} onComplete={() => toast.info("Preview finished — nothing was saved")} />}
      </QueryState>
    </DialogShell>
  </>;
}
