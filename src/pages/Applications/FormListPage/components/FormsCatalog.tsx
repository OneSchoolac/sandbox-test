import { errorMessage } from "@/api/errors";
import { getAssignedTemplate, listAdmissionForms, purgeFormFiles, setFormAvailability, type AdmissionCatalogItem } from "@/api/services/admissionsService";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { StatusBadge } from "@/components/StatusBadge";
import { dhakaInputs, dhakaIso, formatDhaka } from "@/utils/dhakaTime";
import { ShareApplyLink } from "./ShareApplyLink";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { QueryState } from "@/components/QueryState";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { DialogShell } from "@/components/DialogShell";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "react-toastify";

const formKey = ["admissions", "forms"];

export default function FormsCatalog() {
  const queryClient = useQueryClient();
  const forms = useQuery({ queryKey: formKey, queryFn: listAdmissionForms });
  const [editing, setEditing] = useState<AdmissionCatalogItem | null>(null);
  const [preview, setPreview] = useState<AdmissionCatalogItem | null>(null);
  const [classes, setClasses] = useState<string[]>([]);
  const [extraClasses, setExtraClasses] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [opens, setOpens] = useState({ date: "", time: "" });
  const [closes, setCloses] = useState({ date: "", time: "" });
  const [purging, setPurging] = useState<AdmissionCatalogItem | null>(null);
  const template = useQuery({
    queryKey: ["admissions", "template", preview?.id],
    queryFn: () => getAssignedTemplate(preview!.id),
    enabled: preview?.source === "template",
  });
  const save = useMutation({
    mutationFn: () => setFormAvailability(editing!.source, editing!.id,
      [...classes, ...extraClasses.split(",").map(value => value.trim()).filter(Boolean)], isOpen,
      editing!.source === "template"
        ? { opens_at: dhakaIso(opens.date, opens.time), closes_at: dhakaIso(closes.date, closes.time || "23:59") }
        : {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: formKey });
      setEditing(null);
      toast.success("Form availability updated");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const purge = useMutation({
    mutationFn: (form: AdmissionCatalogItem) => purgeFormFiles(form.source, form.id),
    onSuccess: (result) => {
      setPurging(null);
      toast.success(result.deleted ? `${result.deleted} file${result.deleted === 1 ? "" : "s"} deleted` : "No files to delete");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const edit = (form: AdmissionCatalogItem) => {
    setEditing(form);
    setClasses(form.classes.filter(value => form.available_classes.includes(value)));
    setExtraClasses(form.source === "legacy" ? form.classes.filter(value => !form.available_classes.includes(value)).join(", ") : "");
    setIsOpen(form.is_open);
    setOpens(dhakaInputs(form.opens_at));
    setCloses(dhakaInputs(form.closes_at));
  };
  const accepting = (form: AdmissionCatalogItem) => form.accepting ?? form.is_open;
  const state = (form: AdmissionCatalogItem) => {
    if (!form.available) return <StatusBadge>No longer assigned</StatusBadge>;
    if (accepting(form)) return <StatusBadge tone="success" dot>Accepting applications</StatusBadge>;
    if (form.is_open && form.opens_at && new Date(form.opens_at) > new Date())
      return <StatusBadge tone="warning" dot>Opens {formatDhaka(form.opens_at)}</StatusBadge>;
    if (form.is_open && form.closes_at) return <StatusBadge dot>Closed {formatDhaka(form.closes_at)}</StatusBadge>;
    return <StatusBadge>Closed</StatusBadge>;
  };

  return <>
    <section className="space-y-4">
      <ShareApplyLink />
      <div><h2 className="text-xl font-semibold">Forms available to this institute</h2>
        <p className="text-muted-foreground text-sm">OneSchool forms and forms built by your institute. Assign classes and open a form to receive applications.</p></div>
      <QueryState query={forms} label="admission forms">
        <div className="grid gap-3 md:grid-cols-2">
          {forms.data?.items.map(form => <article key={`${form.source}:${form.id}`} className="bg-card rounded-xl border p-4 space-y-3">
            <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{form.title}</h3>
              <p className="text-muted-foreground text-sm">{form.source === "template" ? `OneSchool form · v${form.version}` : "Institute form"}</p></div>
              {state(form)}</div>
            <p className="text-sm">{form.classes.length ? form.classes.join(", ") : "No classes assigned"}</p>
            {form.closes_at && accepting(form) && <p className="text-muted-foreground text-xs">Closes {formatDhaka(form.closes_at)}</p>}
            <div className="flex flex-wrap items-center gap-2">
              {form.available && <Button size="sm" variant="outline" onClick={() => edit(form)}>Classes & availability</Button>}
              {form.source === "template" ? form.available && <Button size="sm" variant="ghost" onClick={() => setPreview(form)}>Preview</Button>
                : <Button size="sm" variant="ghost" asChild><Link to="/applications/forms/$id" params={{ id: form.id }}>Preview</Link></Button>}
              <a className="text-primary text-sm underline" href={`/applications/overview?form_source=${form.source}&form_id=${form.id}`}>
                {form.application_count} application{form.application_count === 1 ? "" : "s"}
              </a>
              {!accepting(form) && form.application_count > 0 && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setPurging(form)}>Delete files of applicants not enrolled</Button>}
            </div>
          </article>)}
        </div>
        {!forms.data?.items.length && <p className="text-muted-foreground rounded-xl border p-6 text-sm">No forms are available yet. Ask OneSchool to assign a form or create an institute form below.</p>}
      </QueryState>
    </section>
    <DialogShell open={!!editing} onOpenChange={open => { if (!open) setEditing(null); }} title={editing ? `Set classes · ${editing.title}` : "Set classes"}
      description="One class can have only one open form at a time."
      footer={<><Button variant="outline" type="button" onClick={() => setEditing(null)}>Cancel</Button><Button disabled={save.isPending || ((isOpen || editing?.source === "template") && !classes.length && !extraClasses.trim())} onClick={() => save.mutate()}>{save.isPending ? "Saving..." : "Save"}</Button></>}>
      <div className="space-y-4">
        <div className="space-y-2"><p className="text-sm font-medium">Classes</p>
          {editing?.available_classes.map(name => <label key={name} className="flex items-center gap-2 text-sm"><Checkbox checked={classes.includes(name)} onCheckedChange={checked => setClasses(current => checked ? [...current, name] : current.filter(item => item !== name))} />{name}</label>)}
          {editing?.source === "legacy" && <label className="block text-sm">Other classes (comma separated)<input className="bg-background mt-1 w-full rounded-md border p-2" value={extraClasses} onChange={event => setExtraClasses(event.target.value)} placeholder="e.g. Alim 1st year" /></label>}
        </div>
        <label className="flex items-center gap-2 text-sm"><Checkbox checked={isOpen} onCheckedChange={checked => setIsOpen(checked === true)} />Open for applications</label>
        {editing?.source === "template" && <div className="grid gap-3">
          <p className="text-muted-foreground text-sm">Optional dates (Dhaka time). The form accepts applications only between them while it is open; turning it off always closes it.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2"><Label htmlFor="window-opens">Opens on</Label>
              <div className="flex gap-2"><Input id="window-opens" type="date" value={opens.date} onChange={event => setOpens({ ...opens, date: event.target.value })} />
                <Input type="time" aria-label="Opening time" value={opens.time} disabled={!opens.date} onChange={event => setOpens({ ...opens, time: event.target.value })} /></div></div>
            <div className="grid gap-2"><Label htmlFor="window-closes">Closes on</Label>
              <div className="flex gap-2"><Input id="window-closes" type="date" value={closes.date} onChange={event => setCloses({ ...closes, date: event.target.value })} />
                <Input type="time" aria-label="Closing time" value={closes.time} disabled={!closes.date} onChange={event => setCloses({ ...closes, time: event.target.value })} /></div></div>
          </div>
          {(opens.date || closes.date) && <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={() => { setOpens({ date: "", time: "" }); setCloses({ date: "", time: "" }); }}>Clear dates</Button>}
        </div>}
      </div>
    </DialogShell>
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
