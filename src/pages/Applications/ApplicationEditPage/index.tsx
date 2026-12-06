import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import * as api from "@/api/services/admissionsService";
import { schoolKeys, useNumberGuidance, useSchoolMutation, useSections } from "@/api/hooks/useSchool";
import { listAcademicYears, listClassLevels } from "@/api/services/schoolService";
import { useAuth } from "@/hooks/useAuth";
import { QueryState } from "@/components/QueryState";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import Button from "@/components/common/Button";
import { NumberGuidance } from "@/components/NumberGuidance";

const route = getRouteApi("/applications/applications/$id");
const fieldClass = "bg-background w-full rounded border p-2";
export default function ApplicationEditPage() {
  const { id } = route.useParams();
  const query = useQuery({ queryKey: ["admissions", id], queryFn: () => api.getApplication(id) });
  return <Page><QueryState query={query} label="application">{query.data && <Review key={`${id}-${query.data.status}`} application={query.data} />}</QueryState></Page>;
}
function Review({ application: a }: { application: api.ApplicationDetail }) {
  const { can } = useAuth();
  const writable = can("admissions:update") && a.status !== "converted";
  const [responses, setResponses] = useState(a.responses);
  const [reason, setReason] = useState("");
  const [status, setStatus] = useState(a.status);
  const [note, setNote] = useState("");
  const [year, setYear] = useState("");
  const [section, setSection] = useState("");
  const [number, setNumber] = useState("");
  const [roll, setRoll] = useState("");
  const statuses = useQuery({ queryKey: ["admissions", "statuses"], queryFn: api.listStatuses });
  const notes = useQuery({ queryKey: ["admissions", a.id, "notes"], queryFn: () => api.listApplicationNotes(a.id) });
  const canEnroll = can("admissions:update") && can("students:manage") && a.status === "accepted";
  const years = useQuery({ queryKey: schoolKeys.years, queryFn: listAcademicYears, enabled: canEnroll });
  const classes = useQuery({ queryKey: schoolKeys.classLevels, queryFn: listClassLevels, enabled: canEnroll });
  const sections = useSections(year || undefined, !!year && canEnroll);
  const numberGuidance = useNumberGuidance(section || undefined, canEnroll);
  const mutation = useSchoolMutation({
    mutationFn: (action: "save" | "status" | "note" | "convert") => {
      if (action === "save") return api.updateApplication(a.id, responses, reason.trim());
      if (action === "status") return api.changeApplicationStatus(a.id, status, reason.trim());
      if (action === "note") return api.addApplicationNote(a.id, note.trim());
      return api.convertApplication(a.id, { academic_year_id: year, class_section_id: section, admission_number: number.trim(), roll_number: roll ? Number(roll) : null });
    },
    invalidate: [["admissions"], schoolKeys.students, schoolKeys.dashboard, ["school", "number-guidance"]],
    success: () => "Application updated",
    onSuccess: () => { setNote(""); setReason(""); },
  });
  const fields = a.form_snapshot.sections?.flatMap(s => s.fields) ?? [];
  const labels = new Map(fields.map(f => [f.key, f]));
  const keys = [...new Set([...fields.map(f => f.key), ...Object.keys(a.responses)])];
  return <>
    <PageHeader title={a.application_number} description={`${a.form_snapshot.title ?? "Admission application"}${a.form_version ? ` · v${a.form_version}` : ""} · ${a.status}`} actions={<Button asChild variant="outline"><Link to="/applications/overview">Back to applications</Link></Button>} />
    <section className="grid gap-4 rounded-xl border p-6"><h2 className="font-semibold">Application responses</h2>
      {keys.map(key => { const field = labels.get(key); const value = responses[key]; return <label key={key} className="grid gap-1 text-sm">{field?.label ?? key}
        {typeof value === "object" && value !== null ? <pre className="whitespace-pre-wrap rounded bg-muted p-2">{JSON.stringify(value, null, 2)}</pre> : typeof value === "boolean" ? <input type="checkbox" checked={value} disabled={!writable} onChange={e => setResponses({ ...responses, [key]: e.target.checked })} /> : field?.options?.length ? <select className={fieldClass} disabled={!writable} value={String(value ?? "")} onChange={e => setResponses({ ...responses, [key]: e.target.value })}><option value="">Choose</option>{field.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : <input className={fieldClass} disabled={!writable} value={String(value ?? "")} onChange={e => setResponses({ ...responses, [key]: typeof value === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value })} />}
      </label>; })}
      {writable && <><label className="grid gap-1">Reason for the change<input className={fieldClass} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label><Button disabled={mutation.isPending || !reason.trim()} onClick={() => mutation.mutate("save")}>Save responses</Button>
        <QueryState query={statuses} label="statuses"><label className="grid gap-1">Review status<select className={fieldClass} value={status} onChange={e => setStatus(e.target.value)}>{statuses.data?.items.filter(s => s.code !== "converted").map(s => <option key={s.code} value={s.code}>{s.label}</option>)}</select></label><Button disabled={mutation.isPending || status === a.status} onClick={() => mutation.mutate("status")}>Update status</Button></QueryState></>}
    </section>
    {canEnroll && <section className="grid gap-3 rounded-xl border p-6"><h2 className="font-semibold">Enroll accepted applicant</h2>
      <QueryState query={years} label="academic years"><label>Academic year<select className={fieldClass} value={year} onChange={e => { setYear(e.target.value); setSection(""); }}><option value="">Choose year</option>{years.data?.items.map(y => <option key={y.id} value={y.id}>{y.name}</option>)}</select></label></QueryState>
      {year && <QueryState query={sections} label="sections"><label>Section<select className={fieldClass} value={section} onChange={e => setSection(e.target.value)}><option value="">Choose section</option>{sections.data?.items.map(s => <option key={s.id} value={s.id}>{classes.data?.items.find(c => c.id === s.class_level_id)?.name ?? "Class"} · {s.name}</option>)}</select></label></QueryState>}
      <label>Admission number<input className={fieldClass} value={number} onChange={e => setNumber(e.target.value)} />
        <NumberGuidance kind="admission" data={numberGuidance.data} loading={numberGuidance.isPending} error={numberGuidance.isError} />
      </label>
      <label>Roll number (optional)<input type="number" min={1} step={1} className={fieldClass} value={roll} onChange={e => setRoll(e.target.value)} />
        {section && <NumberGuidance kind="roll" data={numberGuidance.data} loading={numberGuidance.isPending} error={numberGuidance.isError} />}
      </label>
      <Button disabled={mutation.isPending || !year || !section || !number.trim() || (!!roll && (!Number.isInteger(Number(roll)) || Number(roll) < 1))} onClick={() => mutation.mutate("convert")}>Create student record</Button>
    </section>}
    <section className="grid gap-3 rounded-xl border p-6"><h2 className="font-semibold">Internal notes</h2><QueryState query={notes} label="notes">{notes.data?.items.map((n, i) => <p key={i} className="border-b pb-3">{n.body}<span className="text-muted-foreground block text-xs">{new Date(n.created_at).toLocaleString()}</span></p>)}{!notes.data?.items.length && <p>No notes yet.</p>}</QueryState>
      {can("admissions:update") && <><label>Add a note<textarea className={fieldClass} maxLength={4000} value={note} onChange={e => setNote(e.target.value)} /></label><Button disabled={mutation.isPending || !note.trim()} onClick={() => mutation.mutate("note")}>Add note</Button></>}
    </section>
    <section className="rounded-xl border p-6"><h2 className="mb-3 font-semibold">History</h2>{a.events.map((e, i) => <p className="mb-2 text-sm" key={i}>{e.action} {e.to_status ? `→ ${e.to_status}` : ""} · {new Date(e.created_at).toLocaleString()}{e.reason ? ` · ${e.reason}` : ""}</p>)}</section>
  </>;
}
