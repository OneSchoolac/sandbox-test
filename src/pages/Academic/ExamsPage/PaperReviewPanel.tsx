import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { IconCheck, IconFileText, IconLockOpen, IconLock, IconPencil, IconX } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import { assessmentKeys, useMarks } from "@/api/hooks/useAssessments";
import {
  cancelPaperReopen,
  decideMarkChangeRequest,
  listExamChangeRequests,
  reopenPaper,
  submitPaper,
  type EntryProgressRow,
  type ExamDetail,
  type MarkChangeRequest,
} from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { Label } from "@/components/common/Label";
import RadioGroup from "@/components/common/RadioGroup";
import { Textarea } from "@/components/common/Textarea";
import { DialogShell } from "@/components/DialogShell";
import { FilterTabs } from "@/components/FilterTabs";
import { RadioField } from "@/components/RadioField";
import { StatusBadge } from "@/components/StatusBadge";
import { RequestChangeDialog } from "@/components/ResultWorkflow/RequestChangeDialog";
import { SubmitPaperDialog } from "@/components/ResultWorkflow/SubmitPaperDialog";
import { canLock, canReopen, canRequestChange, changeStatusTone, paperKey, paperName, paperStatusLabel, partLabel, valueLabel } from "./paperStatus";
import { placeName } from "@/utils/sections";
import { sortByRoll } from "@/lib/rollSort";

type PaperFilter = "all" | "waiting" | "submitted" | "reopened";
type Dialog =
  | { kind: "reopen"; paper: EntryProgressRow }
  | { kind: "cancel"; paper: EntryProgressRow }
  | { kind: "lock"; paper: EntryProgressRow }
  | { kind: "request"; paper: EntryProgressRow }
  | { kind: "decide"; request: MarkChangeRequest; decision: "approve" | "reject" }
  | null;

/** The paper lock → mark correction flow (ARD 0005 §Teacher results), for
 * both roles on the exam page.
 * - Admin: every paper; lock a complete draft for its teacher, reopen (whole
 *   or some students), cancel a reopen, decide change requests.
 * - Teacher: only the papers they mark (the API scopes the rows); open the
 *   marks sheet, submit, request a change, follow their requests. */
export function PaperReviewPanel({ exam, progress, focusRequests, actor }: { exam: ExamDetail; progress: EntryProgressRow[]; focusRequests: boolean; actor: "admin" | "teacher" }) {
  const [filter, setFilter] = useState<PaperFilter>("all");
  const [classFilter, setClassFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<"lock" | "cancel" | null>(null);
  const refresh = useRefreshExam(exam.id);
  const bulk = useMutation({
    mutationFn: async () => {
      const rows = papers.filter((row) => selected.includes(paperKey(row)) && (bulkAction === "lock" ? canLock(exam, row, "admin") : row.paper_status === "reopened"));
      let completed = 0;
      for (const row of rows) {
        if (bulkAction === "lock") await submitPaper(exam.id, row.class_section_id, row.subject_id);
        else await cancelPaperReopen(exam.id, row.class_section_id, row.subject_id);
        completed++;
      }
      return completed;
    },
    onSuccess: async (count) => { toast.success(`${count} paper${count === 1 ? "" : "s"} updated.`); setSelected([]); setBulkAction(null); await refresh(); },
    onError: async (error) => { toast.error(`Bulk action stopped: ${errorMessage(error)}. Refreshing paper statuses.`); setBulkAction(null); setSelected([]); await refresh(); },
  });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [session, setSession] = useState(0);
  const open = (next: NonNullable<Dialog>) => { setSession((n) => n + 1); setDialog(next); };
  const papers = useMemo(() => progress.filter((row) => row.total > 0), [progress]);
  const count = (f: PaperFilter) => papers.filter((row) => matches(row, f)).length;
  const visible = papers.filter((row) => matches(row, filter) && (classFilter === "all" || row.class_level_id === classFilter) && (subjectFilter === "all" || row.subject_id === subjectFilter) && (teacherFilter === "all" || (row.teacher_profile_id ?? "unassigned") === teacherFilter));
  const groups = Object.entries(visible.reduce<Record<string, EntryProgressRow[]>>((all, row) => {
    const key = row.class_level_id;
    (all[key] ??= []).push(row);
    return all;
  }, {}));
  const selectedRows = papers.filter((row) => selected.includes(paperKey(row)));
  const bulkEligible = selectedRows.filter((row) => bulkAction === "lock" ? canLock(exam, row, "admin") : row.paper_status === "reopened");
  const choices = (field: "class" | "subject" | "teacher") => Array.from(new Map(papers.map((row) => field === "class" ? [row.class_level_id, row.class_level_name] : field === "subject" ? [row.subject_id, row.subject_name] : [row.teacher_profile_id ?? "unassigned", row.teacher_name ?? "Unassigned"])).entries()).sort((a, b) => a[1].localeCompare(b[1]));

  return <>
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b p-6">
        {actor === "admin"
          ? <div><h2 className="text-base font-semibold">Paper submissions</h2><p className="text-muted-foreground mt-1 text-sm">Results can be published once every required paper is submitted. Reopen a paper to let its teacher correct marks, or lock a finished paper for its teacher.</p></div>
          : <div><h2 className="text-base font-semibold">Your papers</h2><p className="text-muted-foreground mt-1 text-sm">Submit each paper when every mark is in; it then locks. To fix a locked mark, request a change and the admin approves it.</p></div>}
        <FilterTabs value={filter} onValueChange={setFilter} items={[
          { value: "all", label: "All", count: count("all") },
          { value: "waiting", label: "Waiting", count: count("waiting") },
          { value: "submitted", label: "Submitted", count: count("submitted") },
          { value: "reopened", label: "Reopened", count: count("reopened") },
        ]} />
      </div>
      <div className="flex flex-wrap items-center gap-3 border-b px-6 py-3 text-sm">
        <label>Class <select aria-label="Filter papers by class" className="ml-1 rounded-md border bg-background p-2" value={classFilter} onChange={(event) => { setClassFilter(event.target.value); setSelected([]); }}><option value="all">All classes</option>{choices("class").map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>Subject <select aria-label="Filter papers by subject" className="ml-1 rounded-md border bg-background p-2" value={subjectFilter} onChange={(event) => { setSubjectFilter(event.target.value); setSelected([]); }}><option value="all">All subjects</option>{choices("subject").map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        {actor === "admin" && <label>Teacher <select aria-label="Filter papers by teacher" className="ml-1 rounded-md border bg-background p-2" value={teacherFilter} onChange={(event) => { setTeacherFilter(event.target.value); setSelected([]); }}><option value="all">All teachers</option>{choices("teacher").map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
        <span className="text-muted-foreground">{visible.length} papers</span>
      </div>
      {actor === "admin" && selectedRows.length > 0 && <div className="flex flex-wrap items-center gap-2 border-b px-6 py-3 text-sm"><strong>{selectedRows.length} selected</strong><Button size="sm" variant="outline" onClick={() => setBulkAction("lock")}>Lock complete drafts</Button><Button size="sm" variant="outline" onClick={() => setBulkAction("cancel")}>Cancel reopens</Button><Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button></div>}
      {visible.length === 0 ? <p className="text-muted-foreground p-8 text-center text-sm">No papers here.</p> : <div className="max-h-[420px] overflow-auto"><table className="w-full min-w-[760px] text-sm">
        <thead className="bg-muted/50 text-muted-foreground sticky top-0 text-left text-xs uppercase"><tr>{actor === "admin" && <th className="pl-4"><Checkbox aria-label="Select all visible papers" checked={visible.length > 0 && visible.every((row) => selected.includes(paperKey(row)))} onCheckedChange={(checked) => setSelected(checked ? Array.from(new Set([...selected, ...visible.map(paperKey)])) : selected.filter((key) => !visible.some((row) => paperKey(row) === key)))} /></th>}<th className="px-6 py-3 font-semibold">Subject</th>{actor === "admin" && <th className="px-4 py-3 font-semibold">Teacher</th>}<th className="px-4 py-3 text-right font-semibold">Entered</th><th className="px-4 py-3 font-semibold">Status</th><th className="px-6 py-3" /></tr></thead>
        {groups.map(([groupKey, rows]) => <tbody key={groupKey}><tr className="bg-muted/40 border-t"><th colSpan={actor === "admin" ? 6 : 4} className="px-6 py-2 text-left text-sm font-semibold">{rows[0].class_level_name} <span className="text-muted-foreground font-normal">· {rows.length} papers</span></th></tr>{rows.map((row) => {
          const status = paperStatusLabel[row.paper_status];
          return <tr key={paperKey(row)} className="border-t">
            {actor === "admin" && <td className="pl-4"><Checkbox aria-label={`Select ${paperName(row)}`} checked={selected.includes(paperKey(row))} onCheckedChange={(checked) => setSelected((current) => checked ? [...current, paperKey(row)] : current.filter((key) => key !== paperKey(row)))} /></td>}
            <td className="px-6 py-3"><p className="font-medium">{row.class_section_name} · {row.subject_name}</p>{!row.required && <p className="text-muted-foreground text-xs">Optional subject</p>}</td>
            {actor === "admin" && <td className="px-4 py-3">{row.teacher_name ?? <span className="text-muted-foreground">Unassigned</span>}</td>}
            <td className="px-4 py-3 text-right tabular-nums">{row.entered}/{row.total}</td>
            <td className="px-4 py-3"><StatusBadge tone={status.tone} dot>{status.label}</StatusBadge>{row.submitted_at && <p className="text-muted-foreground mt-1 text-xs">{new Date(row.submitted_at).toLocaleString()}</p>}</td>
            <td className="px-6 py-3"><div className="flex flex-wrap justify-end gap-2">
              {actor === "admin" ? <>
                {canLock(exam, row, "admin") && <Button size="sm" variant="outline" onClick={() => open({ kind: "lock", paper: row })}><IconLock />Lock paper</Button>}
                {row.paper_status === "reopened"
                  ? <Button size="sm" variant="outline" onClick={() => open({ kind: "cancel", paper: row })}><IconLock />Cancel reopen</Button>
                  : canReopen(exam, row) && <Button size="sm" variant="outline" onClick={() => open({ kind: "reopen", paper: row })}><IconLockOpen />Reopen</Button>}
              </> : <>
                {canLock(exam, row, "teacher") && <Button size="sm" onClick={() => open({ kind: "lock", paper: row })}><IconLock />{row.paper_status === "reopened" ? "Submit corrections" : "Submit"}</Button>}
                {canRequestChange(exam, row) && <Button size="sm" variant="outline" onClick={() => open({ kind: "request", paper: row })}><IconPencil />Request change</Button>}
                <Button size="sm" variant="ghost" asChild><Link to="/marks-entry" search={{ exam_id: exam.id, section_id: row.class_section_id, subject_id: row.subject_id }}><IconFileText />Marks sheet</Link></Button>
              </>}
            </div></td>
          </tr>;
        })}</tbody>)}
      </table></div>}
    </section>
    <ChangeRequests examId={exam.id} focus={focusRequests} actor={actor} onDecide={(request, decision) => open({ kind: "decide", request, decision })} />
    {dialog?.kind === "lock" && <SubmitPaperDialog key={session} examId={exam.id} sectionId={dialog.paper.class_section_id} subjectId={dialog.paper.subject_id} title={paperName(dialog.paper)} actor={actor} reopened={dialog.paper.paper_status === "reopened"} onClose={() => setDialog(null)} />}
    {dialog?.kind === "request" && <RequestChangeDialog key={session} examId={exam.id} sectionId={dialog.paper.class_section_id} subjectId={dialog.paper.subject_id} title={paperName(dialog.paper)} onClose={() => setDialog(null)} />}
    {dialog?.kind === "reopen" && <ReopenDialog key={session} examId={exam.id} paper={dialog.paper} onClose={() => setDialog(null)} />}
    {dialog?.kind === "cancel" && <CancelReopenDialog key={session} examId={exam.id} paper={dialog.paper} onClose={() => setDialog(null)} />}
    {dialog?.kind === "decide" && <DecisionDialog key={session} examId={exam.id} request={dialog.request} decision={dialog.decision} onClose={() => setDialog(null)} />}
    {bulkAction && <DialogShell open onOpenChange={(next) => !next && setBulkAction(null)} title={bulkAction === "lock" ? "Lock selected drafts" : "Cancel selected reopens"} description={`${bulkEligible.length} eligible of ${selectedRows.length} selected papers will be updated. Other statuses will be skipped.`} footer={<><Button variant="outline" onClick={() => setBulkAction(null)}>Back</Button><Button disabled={bulk.isPending || bulkEligible.length === 0} onClick={() => bulk.mutate()}>{bulk.isPending ? "Updating…" : `Update ${bulkEligible.length} papers`}</Button></>}>{bulkAction === "cancel" && <p className="text-sm">Marks already saved during a reopen will remain. Each paper will lock again.</p>}{bulkEligible.length === 0 && <p className="text-sm text-muted-foreground">Select {bulkAction === "lock" ? "complete draft papers" : "reopened papers"} to continue.</p>}</DialogShell>}
  </>;
}

function matches(row: EntryProgressRow, filter: PaperFilter) {
  if (filter === "all") return true;
  if (filter === "waiting") return row.paper_status === "draft" || row.paper_status === "not_started";
  return row.paper_status === filter;
}

function useRefreshExam(examId: string) {
  const client = useQueryClient();
  return () => Promise.all([
    client.invalidateQueries({ queryKey: assessmentKeys.all }),
    client.invalidateQueries({ queryKey: ["exam-change-requests", examId] }),
    client.invalidateQueries({ queryKey: ["school-notifications"] }),
  ]);
}

function ChangeRequests({ examId, focus, actor, onDecide }: { examId: string; focus: boolean; actor: "admin" | "teacher"; onDecide: (request: MarkChangeRequest, decision: "approve" | "reject") => void }) {
  const query = useQuery({ queryKey: ["exam-change-requests", examId], queryFn: () => listExamChangeRequests(examId) });
  const [filter, setFilter] = useState<"pending" | "all">("pending");
  const ref = useRef<HTMLElement>(null);
  // The progress cards above keep growing for a moment after load; scroll
  // once layout settles so a bell link lands on the queue.
  useEffect(() => {
    if (!focus || !query.isSuccess) return;
    const timer = window.setTimeout(() => ref.current?.scrollIntoView({ block: "start" }), 400);
    return () => window.clearTimeout(timer);
  }, [focus, query.isSuccess]);
  const items = (query.data?.items ?? []).filter((item) => filter === "all" || item.status === "pending");

  return <section ref={ref} id="change-requests" className="scroll-mt-20 overflow-hidden rounded-xl border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-3 border-b p-6">
      <div><h2 className="text-base font-semibold">{actor === "admin" ? "Mark change requests" : "Your change requests"}</h2><p className="text-muted-foreground mt-1 text-sm">{actor === "admin" ? "Teachers ask here after submitting. Approving updates the mark at once, including a published result." : "Requests you sent for locked marks. The admin approves or rejects each one; you get a notification either way."}</p></div>
      <FilterTabs value={filter} onValueChange={setFilter} items={[{ value: "pending", label: "Pending", count: query.data?.counts.pending ?? 0 }, { value: "all", label: "All", count: query.data?.items.length ?? 0 }]} />
    </div>
    {query.isPending ? <p className="text-muted-foreground p-6 text-sm">Loading requests…</p>
      : query.isError ? <p role="alert" className="text-destructive p-6 text-sm">Could not load requests. {errorMessage(query.error)}</p>
      : items.length === 0 ? <p className="text-muted-foreground p-8 text-center text-sm">{filter === "pending" ? "No requests are waiting." : "No change requests for this exam."}</p>
      : <ul className="divide-y">{items.map((item) => <li key={item.id} className="flex flex-wrap items-start gap-4 px-6 py-4 text-sm">
        <div className="min-w-0 flex-1">
          <p><strong>{item.student_name ?? "Student"}</strong>{item.roll_number !== null && <span className="text-muted-foreground"> · Roll {item.roll_number}</span>}{item.subject_name && <span className="text-muted-foreground"> · {placeName(item.class_level_name, item.class_section_name)} · {item.subject_name}</span>}</p>
          <p className="mt-1">{partLabel[item.part]}: <span className="tabular-nums">{valueLabel(item.current_value)}</span> → <strong className="tabular-nums">{valueLabel(item.proposed_value)}</strong>{item.proposed_total !== null && <span className="text-muted-foreground"> · new total {Number(item.proposed_total)}{item.proposed_grade ? ` (${item.proposed_grade})` : ""}</span>}</p>
          <p className="text-muted-foreground mt-1">Requested by {item.requested_by_name ?? "Teacher"} · {new Date(item.requested_at).toLocaleString()} · “{item.reason}”</p>
          {item.status === "pending" ? <p className="mt-1 text-sm">Waiting for an admin decision. The current mark remains in place.</p> : <p className="mt-1 text-sm">{item.status === "approved" ? "Applied" : "Rejected"} by {item.decided_by_name ?? "an admin"}{item.decided_at ? ` · ${new Date(item.decided_at).toLocaleString()}` : ""}{item.decision_note ? ` · ${item.decision_note}` : ""}</p>}
        </div>
        {item.status === "pending" && actor === "teacher"
          ? <StatusBadge tone={changeStatusTone.pending}>Waiting for admin</StatusBadge>
          : item.status === "pending"
          ? <div className="flex gap-2"><Button size="sm" onClick={() => onDecide(item, "approve")}><IconCheck />Approve</Button><Button size="sm" variant="outline" onClick={() => onDecide(item, "reject")}><IconX />Reject</Button></div>
          : <StatusBadge tone={changeStatusTone[item.status]}>{item.status === "approved" ? "Approved" : "Rejected"}</StatusBadge>}
      </li>)}</ul>}
  </section>;
}

function ReopenDialog({ examId, paper, onClose }: { examId: string; paper: EntryProgressRow; onClose: () => void }) {
  const marks = useMarks(examId, paper.class_section_id, paper.subject_id);
  const refresh = useRefreshExam(examId);
  const [scope, setScope] = useState<"whole" | "some">("some");
  const [selected, setSelected] = useState<string[]>([]);
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const reopen = useMutation({
    mutationFn: () => reopenPaper(examId, paper.class_section_id, paper.subject_id, reason.trim(), scope === "some" ? selected : undefined),
    onSuccess: async () => { toast.success(`${paperName(paper)} reopened. The teacher was notified.`); await refresh(); onClose(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const invalid = !reason.trim() || (scope === "some" && selected.length === 0);
  const rows = sortByRoll(marks.data?.items ?? [], (row) => row.roll_number);

  return <DialogShell open onOpenChange={(next) => !next && onClose()} size="lg" icon={IconLockOpen} title={`Reopen ${paperName(paper)}`}
    description="The teacher gets a notification and must submit the paper again. Until then the result can't be published."
    onSubmit={(event) => { event.preventDefault(); setTried(true); if (!invalid) reopen.mutate(); }}
    footer={<><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={reopen.isPending}>Reopen paper</Button></>}>
    <div className="grid gap-5">
      <RadioGroup value={scope} onValueChange={(value) => setScope(value as "whole" | "some")} className="grid gap-3">
        <RadioField value="some" label="Only some students" description="Only the rows you pick can be changed; every other mark stays locked." />
        <RadioField value="whole" label="The whole paper" description="The teacher can change any student's mark." />
      </RadioGroup>
      {scope === "some" && <div className="grid gap-2">
        <Label>Students to correct {selected.length > 0 && <span className="text-muted-foreground font-normal">({selected.length} selected)</span>}</Label>
        {marks.isPending ? <p className="text-muted-foreground text-sm">Loading students…</p> : marks.isError ? <p role="alert" className="text-destructive text-sm">{errorMessage(marks.error)}</p>
          : <div className="max-h-64 divide-y overflow-y-auto rounded-lg border">{rows.map((row) => {
            const checked = selected.includes(row.student_id);
            return <label key={row.student_id} className="hover:bg-muted/50 flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
              <Checkbox checked={checked} onCheckedChange={(next) => setSelected((list) => next ? [...list, row.student_id] : list.filter((id) => id !== row.student_id))} />
              <span className="text-muted-foreground w-12 tabular-nums">{row.roll_number ?? "—"}</span>
              <span className="flex-1">{row.name}</span>
              <span className="text-muted-foreground tabular-nums">{row.entry_status === "entered" ? Number(row.marks_obtained) : row.entry_status === "pending" ? "—" : row.entry_status}</span>
            </label>;
          })}</div>}
        {tried && selected.length === 0 && <p className="text-destructive text-sm">Pick at least one student.</p>}
      </div>}
      <div className="grid gap-2">
        <Label htmlFor="reopen-reason">Reason</Label>
        <Textarea id="reopen-reason" value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Roll 12 was marked absent by mistake; they sat the MCQ." aria-invalid={tried && !reason.trim()} />
        <p className="text-muted-foreground text-xs">The teacher sees this in their notification.</p>
      </div>
    </div>
  </DialogShell>;
}

function CancelReopenDialog({ examId, paper, onClose }: { examId: string; paper: EntryProgressRow; onClose: () => void }) {
  const marks = useMarks(examId, paper.class_section_id, paper.subject_id);
  const refresh = useRefreshExam(examId);
  const reopen = marks.data?.exam_subject.reopen;
  const cancel = useMutation({
    mutationFn: () => cancelPaperReopen(examId, paper.class_section_id, paper.subject_id),
    onSuccess: async (data) => { toast.success(data.changed_during_reopen ? "Paper locked again with the teacher's saved changes" : "Paper locked again; nothing had changed"); await refresh(); onClose(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const names = reopen?.student_ids ? (marks.data?.items ?? []).filter((row) => reopen.student_ids!.includes(row.student_id)).map((row) => `${row.roll_number ?? "—"} ${row.name}`) : [];

  return <DialogShell open onOpenChange={(next) => !next && onClose()} icon={IconLock} iconTone="warning" title="Cancel this reopen?"
    description={`${paperName(paper)} locks again and counts as submitted, without waiting for the teacher. Marks the teacher already saved stay as they are.`}
    footer={<><Button type="button" variant="outline" onClick={onClose}>Keep it open</Button><Button disabled={cancel.isPending || marks.isPending} onClick={() => cancel.mutate()}>Lock paper</Button></>}>
    {reopen && <dl className="bg-muted/40 grid gap-2 rounded-lg p-4 text-sm">
      <div><dt className="text-muted-foreground inline">Reopened: </dt><dd className="inline">{new Date(reopen.reopened_at).toLocaleString()}{reopen.reopened_by_name ? ` by ${reopen.reopened_by_name}` : ""}</dd></div>
      <div><dt className="text-muted-foreground inline">Reason: </dt><dd className="inline">{reopen.reason}</dd></div>
      <div><dt className="text-muted-foreground inline">Open rows: </dt><dd className="inline">{reopen.whole_paper ? "The whole paper" : names.join(", ")}</dd></div>
    </dl>}
  </DialogShell>;
}

function DecisionDialog({ examId, request, decision, onClose }: { examId: string; request: MarkChangeRequest; decision: "approve" | "reject"; onClose: () => void }) {
  const refresh = useRefreshExam(examId);
  const [note, setNote] = useState("");
  const decide = useMutation({
    mutationFn: () => decideMarkChangeRequest(examId, request.id, decision, note.trim() || undefined),
    onSuccess: async () => { toast.success(decision === "approve" ? "Change approved. The teacher was notified." : "Change rejected. The teacher was notified."); await refresh(); onClose(); },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const approve = decision === "approve";

  return <DialogShell open onOpenChange={(next) => !next && onClose()} icon={approve ? IconCheck : IconX} iconTone={approve ? "success" : "warning"}
    title={approve ? "Approve this change?" : "Reject this change?"}
    description={`${request.student_name ?? "Student"} · ${partLabel[request.part]}: ${valueLabel(request.current_value)} → ${valueLabel(request.proposed_value)}${approve && request.proposed_total !== null ? ` (new total ${Number(request.proposed_total)})` : ""}`}
    onSubmit={(event) => { event.preventDefault(); decide.mutate(); }}
    footer={<><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={decide.isPending}>{approve ? "Approve" : "Reject"}</Button></>}>
    <div className="grid gap-2">
      <Label htmlFor="decision-note">Note to the teacher <span className="text-muted-foreground font-normal">(optional)</span></Label>
      <Textarea id="decision-note" value={note} maxLength={1000} onChange={(event) => setNote(event.target.value)} placeholder={approve ? "e.g. Checked the script." : "e.g. Re-checked the script; the mark stands."} />
    </div>
  </DialogShell>;
}
