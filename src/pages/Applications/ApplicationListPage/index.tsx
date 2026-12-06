import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { listAdmissionForms, listApplications, listStatuses, type FormSource } from "@/api/services/admissionsService";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";

export default function ApplicationsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [formKey, setFormKey] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("form_source");
    const id = params.get("form_id");
    return id && (source === "legacy" || source === "template") ? `${source}:${id}` : "";
  });
  const selectedForm = formKey ? { source: formKey.split(":")[0] as FormSource, id: formKey.split(":")[1] } : undefined;
  const forms = useQuery({ queryKey: ["admissions", "forms"], queryFn: listAdmissionForms });
  const query = useQuery({ queryKey: ["admissions", "list", page, status, formKey], queryFn: () => listApplications(page, status, selectedForm) });
  const statuses = useQuery({ queryKey: ["admissions", "statuses"], queryFn: listStatuses });
  return <Page>
    <PageHeader title="Admission Management" description="Review submitted applications, update their status and enroll accepted applicants." />
    <div className="flex flex-wrap gap-4">
    <QueryState query={forms} label="admission forms"><label className="flex items-center gap-3">Form
      <select className="bg-background rounded border p-2" value={formKey} onChange={e => { setFormKey(e.target.value); setPage(1); }}>
        <option value="">All forms</option>{forms.data?.items.map(form => <option key={`${form.source}:${form.id}`} value={`${form.source}:${form.id}`}>{form.title} · {form.source === "template" ? "OneSchool" : "Institute"}</option>)}
      </select>
    </label></QueryState>
    <QueryState query={statuses} label="admission statuses"><label className="flex items-center gap-3">Status
      <select className="bg-background rounded border p-2" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
        <option value="">All statuses</option>{statuses.data?.items.map(s => <option key={s.code} value={s.code}>{s.label}</option>)}
      </select>
    </label></QueryState>
    </div>
    <QueryState query={query} label="applications">
      <div className="overflow-x-auto rounded-xl border"><table className="w-full text-left text-sm">
        <thead className="bg-muted"><tr>{["Application", "Applicant", "Form", "Submitted", "Status"].map(h => <th className="p-4" key={h}>{h}</th>)}</tr></thead>
        <tbody>{query.data?.items.map(a => <tr className="border-t" key={a.id}>
          <td className="p-4"><Link className="text-primary underline" to="/applications/applications/$id" params={{ id: a.id }}>{a.application_number}</Link></td>
          <td className="p-4">{String(a.responses.student_name ?? a.responses.applicant_name ?? a.responses.name ?? a.responses.given_name ?? "—")}</td>
          <td className="p-4">{a.form_title}{a.form_version ? ` · v${a.form_version}` : ""}</td>
          <td className="p-4">{new Date(a.submitted_at).toLocaleDateString()}</td><td className="p-4">{statuses.data?.items.find(s => s.code === a.status)?.label ?? a.status}</td>
        </tr>)}</tbody>
      </table>{!query.data?.items.length && <p className="p-8 text-center text-muted-foreground">No applications match these filters.</p>}</div>
      <div className="flex items-center gap-3"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page} · {query.data?.total ?? 0} applications</span><Button variant="outline" disabled={page * 20 >= (query.data?.total ?? 0)} onClick={() => setPage(page + 1)}>Next</Button></div>
    </QueryState>
  </Page>;
}
