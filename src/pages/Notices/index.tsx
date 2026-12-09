import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/clients/apiClient";
import { call } from "@/api/services/identityService";
import { useSchoolMutation, schoolKeys } from "@/api/hooks/useSchool";
import { useAuth } from "@/hooks/useAuth";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";
import { DialogShell } from "@/components/DialogShell";
import { formatDate } from "@/pages/Academic/shared/utils";
type Notice = { id: string; title: string; body: string; audience: string; status: string; published_on: string | null; expires_on: string | null };
// Readers (teachers, students, guardians) only ever get current notices for their audience
// from the API, so they see when it was posted and until when, not audience/status.
const readerMeta = (n: Notice) => [n.published_on && `Posted ${formatDate(n.published_on)}`, n.expires_on && `Until ${formatDate(n.expires_on)}`].filter(Boolean).join(" · ");
export default function NoticesPage() {
  const { can } = useAuth();
  const manage = can("notices:publish");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Notice | "new" | null>(null);
  const query = useQuery({ queryKey: ["school", "notices", page], queryFn: () => call<{ items: Notice[]; total: number }>(apiClient.get("/notices", { params: { page, page_size: 20 } })) });
  const action = useSchoolMutation({ mutationFn: ({ id, action }: { id: string; action: "publish" | "archive" }) => call(apiClient.post(`/notices/${id}/${action}`, {})), invalidate: [["school", "notices"], schoolKeys.dashboard], success: (_, variables) => variables.action === "publish" ? "Notice published" : "Notice archived" });
  return <Page><PageHeader title="Notices" description={manage ? "School announcements for students, families and staff." : "Current announcements from your school."} actions={manage && <Button onClick={() => setEditor("new")}>Create notice</Button>} />
    <QueryState query={query} label="notices"><div className="grid gap-4">{query.data?.items.map(n => <article key={n.id} className="rounded-xl border p-6"><h2 className="text-lg font-semibold">{n.title}</h2><p className="text-muted-foreground mb-3 text-sm">{manage ? <>{n.audience} · {n.status}{n.expires_on ? ` · expires ${n.expires_on}` : ""}</> : readerMeta(n)}</p><p className="whitespace-pre-wrap">{n.body}</p>{manage && <div className="mt-4 flex gap-2">{n.status === "draft" && <><Button variant="outline" onClick={() => setEditor(n)}>Edit draft</Button><Button disabled={action.isPending} onClick={() => action.mutate({ id: n.id, action: "publish" })}>Publish now</Button></>}{n.status !== "archived" && <Button variant="outline" disabled={action.isPending} onClick={() => action.mutate({ id: n.id, action: "archive" })}>Archive</Button>}</div>}</article>)}{!query.data?.items.length && <p className="text-muted-foreground rounded-xl border p-8 text-center text-sm">{manage ? "No notices to show." : "No current notices from your school."}</p>}</div>
    <div className="flex items-center gap-3"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={page * 20 >= (query.data?.total ?? 0)} onClick={() => setPage(page + 1)}>Next</Button></div></QueryState>
    {editor && <Editor key={editor === "new" ? "new" : editor.id} notice={editor === "new" ? undefined : editor} close={() => setEditor(null)} />}
  </Page>;
}
function Editor({ notice, close }: { notice?: Notice; close: () => void }) {
  const [title, setTitle] = useState(notice?.title ?? "");
  const [body, setBody] = useState(notice?.body ?? "");
  const [audience, setAudience] = useState(notice?.audience ?? "all");
  const [expires, setExpires] = useState(notice?.expires_on ?? "");
  const save = useSchoolMutation({ mutationFn: () => {
    const data = { title: title.trim(), body: body.trim(), audience, expires_on: expires || null };
    return call(notice ? apiClient.patch(`/notices/${notice.id}`, data) : apiClient.post("/notices", data));
  }, invalidate: [["school", "notices"]], success: () => "Draft saved", onSuccess: close });
  const input = "bg-background w-full rounded border p-2";
  return <DialogShell open onOpenChange={open => { if (!open && !save.isPending) close(); }} title={notice ? "Edit draft" : "Create notice"} footer={<Button disabled={save.isPending || !title.trim() || !body.trim()} onClick={() => save.mutate()}>Save draft</Button>}>
    <div className="grid gap-4"><label>Title<input className={input} maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></label><label>Message<textarea className={`${input} min-h-40`} maxLength={20000} value={body} onChange={e => setBody(e.target.value)} /></label><label>Audience<select className={input} value={audience} onChange={e => setAudience(e.target.value)}>{["all", "students", "guardians", "teachers", "staff"].map(a => <option key={a}>{a}</option>)}</select></label><label>Expiry (optional)<input type="date" className={input} value={expires} onChange={e => setExpires(e.target.value)} /></label></div>
  </DialogShell>;
}
