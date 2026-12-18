import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import * as paperApi from "@/api/services/assessmentsService";
import {
  useMarks,
  useSaveMarks,
} from "@/api/hooks/useAssessments";
import type {
  TeacherResultPaperSummary,
  TeacherResultOverview,
  MarkInput,
  MarkParts,
  StudentMarkRow,
} from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Switch } from "@/components/common/Switch";
import Page from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { toneClass, toneDotClass, toneSurfaceClass, toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  IconArrowLeft,
  IconCalendar,
  IconCircleCheck,
  IconCloudUpload,
  IconInfoCircle,
  IconLock,
  IconLockOpen,
  IconPhoto,
  IconSearch,
  IconSend,
} from "@tabler/icons-react";
import { getRouteApi } from "@tanstack/react-router";
import { RequestChangeDialog } from "@/components/ResultWorkflow/RequestChangeDialog";
import { SubmitPaperDialog } from "@/components/ResultWorkflow/SubmitPaperDialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { useDebounced } from "@/hooks/useDebounced";
import { placeName } from "@/utils/sections";
import { ChipGroup } from "@/components/ChipGroup";
import { PaperTable } from "./PaperTable";
import { ClassTests } from "./ClassTests";
import { useAuth } from "@/hooks/useAuth";
import { RatingTable } from "./RatingTable";
import { isMarkComplete, sanitizeMark } from "./markEntry";
import { SortHeader } from "@/components/DataTable/SortHeader";
import { useRollSort } from "@/hooks/useRollSort";
import { ariaSort } from "@/lib/rollSort";
import { useSession } from "@/hooks/useSession";
import { ManualMarksGrid } from "@/components/ResultPolicy/ManualMarksGrid";

const route = getRouteApi("/marks-entry/");

type SelectedPaper = TeacherResultPaperSummary;
type TeacherExam = TeacherResultOverview["exams"][number];
type MarkDraft = Pick<StudentMarkRow, "student_id" | "entry_status" | "marks_obtained" | "parts">;

function dateLabel(value: string | null) {
  if (!value) return "Date not set";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function deadlineLabel(value: string | null) {
  if (!value) return "No deadline";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function paperTitle(paper: SelectedPaper) {
  return `${paper.subject_name} · ${placeName(paper.class_level_name, paper.class_section_name)}`;
}

/** Stored paper status first: a complete draft still needs the teacher to submit. */
function statusFor(paper: Pick<SelectedPaper, "status" | "pending">, published: boolean) {
  if (paper.status === "reopened") return { label: "Reopened", tone: "purple" as const };
  if (published) return { label: "Published", tone: "success" as const };
  if (paper.status === "submitted") return { label: "Submitted", tone: "success" as const };
  if (paper.status === "not_started") return { label: "Not started", tone: "danger" as const };
  if (paper.pending === 0) return { label: "Ready to submit", tone: "brand" as const };
  return { label: "Draft", tone: "warning" as const };
}

function EmptyResults() {
  return (
    <section className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center">
      <span className={cn("flex size-12 items-center justify-center rounded-xl", toneClass.brand)}><IconCalendar /></span>
      <h2 className="mt-4 text-lg font-semibold text-foreground">No assigned result entry yet</h2>
      <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">When an admin opens marks entry for a subject assigned to you, it will appear here.</p>
    </section>
  );
}

function GradeScale({ bands }: { bands: TeacherResultOverview["grade_bands"] }) {
  return <aside className="rounded-xl border border-border bg-card p-5"><h2 className="text-base font-semibold">Grade scale</h2><div className="mt-4 grid gap-3">{bands.map((band) => <div key={band.grade} className="flex justify-between text-sm"><strong>{band.grade}</strong><span>{band.min_percent}–{band.max_percent}%</span><span>GP {Number(band.grade_point).toFixed(1)}</span></div>)}</div></aside>;
}

function Overview({ exams, onOpen }: { exams: TeacherExam[]; onOpen: (exam: TeacherExam, paper: SelectedPaper) => void }) {
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  useEffect(() => { if (!exams.some((exam) => exam.id === examId)) setExamId(exams[0]?.id ?? ""); }, [examId, exams]);
  const exam = exams.find((item) => item.id === examId) ?? exams[0];
  const [search, setSearch] = useState("");
  const [paperStatus, setPaperStatus] = useState<"all" | NonNullable<paperApi.TeacherPaperParams["paper_status"]>>("all");
  const [sortBy, setSortBy] = useState<NonNullable<paperApi.TeacherPaperParams["sort_by"]>>("class_subject");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const progress = useQuery({ queryKey: ["teacher-results", exam?.id], queryFn: () => paperApi.getTeacherResults(exam.id), enabled: !!exam });
  const query = useDebounced(search.trim(), 300);
  const isFiltered = !!query || paperStatus !== "all" || sortBy !== "class_subject" || sortOrder !== "asc";
  const filters: paperApi.TeacherPaperParams = { q: query || undefined, paper_status: paperStatus === "all" ? undefined : paperStatus, sort_by: sortBy, sort_order: sortOrder };
  const filtered = useQuery({ queryKey: ["teacher-results", exam?.id, filters], queryFn: () => paperApi.getTeacherResults(exam.id, filters), enabled: !!exam && isFiltered });
  const papers = progress.data?.papers ?? [];
  const visiblePapers = isFiltered ? filtered.data?.papers ?? [] : papers;
  // Class filter (client side): one chip per class the teacher marks in this exam.
  const [classId, setClassId] = useState("all");
  const classes = useMemo(() => {
    const out: { id: string; name: string; papers: number; submitted: number }[] = [];
    for (const paper of progress.data?.papers ?? []) {
      let item = out.find((row) => row.id === paper.class_level_id);
      if (!item) { item = { id: paper.class_level_id, name: paper.class_level_name, papers: 0, submitted: 0 }; out.push(item); }
      item.papers += 1;
      if (paper.status === "submitted") item.submitted += 1;
    }
    return out;
  }, [progress.data]);
  const classFilter = classes.some((item) => item.id === classId) ? classId : "all";
  const shownPapers = classFilter === "all" ? visiblePapers : visiblePapers.filter((paper) => paper.class_level_id === classFilter);
  const entered = papers.reduce((sum, row) => sum + row.entered, 0);
  const total = papers.reduce((sum, row) => sum + row.students, 0);
  const percent = total ? Math.round((entered / total) * 100) : 0;
  const ready = papers.filter((row) => row.status === "submitted").length;
  const active = papers.filter((row) => row.status === "draft" || row.status === "reopened").length;
  const notStarted = papers.filter((row) => row.status === "not_started").length;
  const reopened = papers.filter((row) => row.status === "reopened").length;

  if (!exam) return <EmptyResults />;
  return (
    <>
      <div>
        <h1 className="text-[30px] leading-[35px] font-semibold tracking-[-0.02em] text-foreground">Result</h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter marks for the subjects assigned to you. Marks are saved to the API; the admin publishes the final result.</p>
      </div>
      <QueryState query={progress} label="assigned subjects" loadingClassName="h-60">
        <section className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <label className="relative">
              <IconCalendar className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
              <select value={exam.id} onChange={(event) => setExamId(event.target.value)} className="h-9 min-w-[235px] rounded-lg border border-input bg-card pr-9 pl-9 text-sm font-semibold text-foreground outline-none focus:border-ring">
                {exams.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.academic_year_name}</option>)}
              </select>
            </label>
            <span className="text-sm text-muted-foreground">{dateLabel(exam.starts_on)} – {dateLabel(exam.ends_on)}</span>
            <span className="ml-auto"><StatusBadge tone={exam.status === "published" ? "success" : "warning"} dot>{exam.status === "published" ? "Published" : `Due ${deadlineLabel(exam.marks_deadline)}`}</StatusBadge></span>
          </div>
          <div className="mt-4 flex items-end gap-2"><strong className="text-2xl text-foreground">{entered}</strong><span className="pb-1 text-sm text-muted-foreground">of {total} marks entered</span><strong className="ml-auto pb-1 text-sm text-ring">{percent}%</strong></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-ring transition-[width]" style={{ width: `${percent}%` }} /></div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[{ count: ready, label: exam.status === "published" ? "Submitted · published" : "Submitted", color: toneDotClass.success }, { count: active, label: reopened ? `Draft · ${reopened} reopened` : "Draft", color: toneDotClass.warning }, { count: notStarted, label: "Not started", color: toneDotClass.danger }].map((stat) => <div key={stat.label} className="flex items-center gap-3 rounded-lg bg-muted/50 px-3.5 py-3"><span className={cn("size-2 rounded-full", stat.color)} /><div><p className="text-sm font-semibold text-foreground">{stat.count} {stat.count === 1 ? "subject" : "subjects"}</p><p className="text-xs text-muted-foreground">{stat.label}</p></div></div>)}
          </div>
        </section>

        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,920px)_320px]">
          <section className="overflow-hidden rounded-xl border border-border bg-card">
            <header className="flex flex-wrap items-center gap-3 px-6 py-5">
              <div className="mr-auto"><h2 className="text-base font-semibold text-foreground">Your subjects</h2><p className="mt-1 text-[13px] text-muted-foreground">{shownPapers.length} of {papers.length} class-subjects in {exam.name}</p></div>
              <label className="relative"><span className="sr-only">Search subjects or classes</span><IconSearch className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Subject or class" className="w-52 pl-9" /></label>
              <label><span className="sr-only">Filter paper status</span><select value={paperStatus} onChange={(event) => setPaperStatus(event.target.value as typeof paperStatus)} className="h-9 rounded-lg border border-input bg-card px-3 text-sm"><option value="all">All statuses</option><option value="not_started">Not started</option><option value="draft">Draft</option><option value="reopened">Reopened</option><option value="submitted">Submitted</option></select></label>
              {classes.length > 1 && (
                <div className="w-full overflow-x-auto">
                  <ChipGroup type="single" aria-label="Filter by class" value={classFilter} onValueChange={setClassId} className="flex-nowrap"
                    options={[{ value: "all", label: `All classes · ${papers.length}` }, ...classes.map((item) => ({ value: item.id, label: <span className="inline-flex items-center gap-1.5">{item.name}<span className={cn("text-xs font-normal tabular-nums", item.submitted === item.papers ? toneTextClass.success : "text-muted-foreground")}>{item.submitted}/{item.papers}</span></span> }))]} />
                </div>
              )}
            </header>
            {isFiltered && filtered.isPending ? <p className="border-t px-6 py-12 text-center text-sm text-muted-foreground">Loading subjects…</p> : isFiltered && filtered.isError ? <p className="border-t px-6 py-12 text-center text-sm text-destructive">Could not load subjects.</p> : shownPapers.length === 0 ? <p className="border-t px-6 py-12 text-center text-sm text-muted-foreground">{papers.length ? "No subjects match these filters." : "No assigned papers in this exam."}</p> : <PaperTable papers={shownPapers} grouped={sortBy === "class_subject"} sortBy={sortBy} sortOrder={sortOrder} onSort={(key) => { setSortBy(key); setSortOrder(sortBy === key && sortOrder === "asc" ? "desc" : "asc"); }} statusOf={(paper) => statusFor(paper, exam.status === "published")} deadline={deadlineLabel(exam.marks_deadline)} onOpen={(paper) => onOpen(exam, paper)} />}
          </section>
          <GradeScale bands={progress.data?.grade_bands ?? []} />
        </div>
      </QueryState>
    </>
  );
}

/** A paper that isn't split stores only `marks_obtained` (`parts` is null):
 * show it in the paper's single part column. */
function makeDraft(row: StudentMarkRow, single: keyof MarkParts | null): MarkDraft {
  const empty: MarkParts = { written: null, mcq: null, practical: null };
  const parts = row.parts ?? (single && row.marks_obtained !== null ? { ...empty, [single]: Number(row.marks_obtained) } : empty);
  return { student_id: row.student_id, entry_status: row.entry_status, marks_obtained: row.marks_obtained, parts };
}

function singlePart(sheet: paperApi.MarksSheet | undefined): keyof MarkParts | null {
  if (!sheet || sheet.exam_subject.split) return null;
  return (["written", "mcq", "practical"] as const).find((part) => Number(sheet.exam_subject.parts[part].full_marks) > 0) ?? null;
}

function numeric(value: string): number | null { return value === "" ? null : Number(value); }

function MarksSheetView({ exam, paper, onBack }: { exam: TeacherExam; paper: SelectedPaper; onBack: () => void }) {
  const query = useMarks(exam.id, paper.class_section_id, paper.subject_id);
  const save = useSaveMarks();
  const [drafts, setDrafts] = useState<Record<string, MarkDraft>>({});
  const [filter, setFilter] = useState<"all" | "left" | "done" | "errors">("all");
  const [search, setSearch] = useState("");
  const client = useQueryClient();
  const [dialog, setDialog] = useState<{ kind: "submit" } | { kind: "request"; studentId?: string } | null>(null);
  const [uploadStudent, setUploadStudent] = useState<string | undefined>();
  const scripts = useQuery({ queryKey: ["paper-scripts", exam.id, paper.class_section_id, paper.subject_id], queryFn: () => paperApi.listAnswerScripts(exam.id, paper.class_section_id, paper.subject_id) });
  const refresh = async () => { await Promise.all([client.invalidateQueries({ queryKey: ["assessments"] }), client.invalidateQueries({ queryKey: ["teacher-results"] }), client.invalidateQueries({ queryKey: ["paper-scripts"] })]); };
  const upload = useMutation({ mutationFn: (files: File[]) => paperApi.uploadAnswerScripts(exam.id, paper.class_section_id, paper.subject_id, files, uploadStudent), onSuccess: result => { toast.success(`${result.items.length} pages uploaded`); if (result.rejected.length) toast.error(`${result.rejected.length} pages rejected`); void refresh(); }, onError: e => toast.error(errorMessage(e)) });
  const assign = useMutation({ mutationFn: ({ scriptId, studentId }: { scriptId: string; studentId: string }) => paperApi.assignAnswerScript(exam.id, paper.class_section_id, paper.subject_id, scriptId, studentId), onSuccess: () => { toast.success("Page assigned"); void refresh(); }, onError: e => toast.error(errorMessage(e)) });
  const [cellErrors, setCellErrors] = useState<Record<string, string>>({});
  const markInputs = useRef<Record<string, HTMLInputElement | null>>({});
  // Edit count per student not yet saved: a refetch must not wipe what the
  // teacher is still typing (or what is still on its way to the API).
  const dirty = useRef<Record<string, number>>({});
  // Raw text of the focused box, so "45." or "4.0" survive while typing.
  const [editing, setEditing] = useState<{ key: string; text: string } | null>(null);
  const readOnly = query.data?.exam_subject.locked ?? false;
  const descriptive = query.data?.exam_subject.result_scheme === "descriptive";
  const sheetStatus = query.data?.exam_subject.status ?? paper.status;
  const reopen = query.data?.exam_subject.reopen ?? null;
  // A partial reopen leaves the other rows locked: those can still get a change request.
  const requestable = (query.data?.items ?? []).filter((row) => !row.editable);
  const badge = statusFor({ status: sheetStatus, pending: 0 }, query.data?.exam.status === "published");

  useEffect(() => {
    if (!query.data) return;
    const data = query.data;
    const single = singlePart(data);
    setDrafts((current) => Object.fromEntries(data.items.map((row) => [row.student_id, dirty.current[row.student_id] && current[row.student_id] ? current[row.student_id] : makeDraft(row, single)])));
  }, [query.data]);

  // Roll order by default; the Roll header flips it (arrow keys follow the shown order).
  const rollSort = useRollSort(query.data?.items ?? [], (row) => row.roll_number);
  const rows = rollSort.sorted;
  const visible = rows.filter((row) => {
    const matchesSearch = `${row.roll_number ?? ""} ${row.name}`.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    // Saved status, not the draft: a row must not vanish from "Left" mid-typing.
    if (filter === "left") return row.entry_status === "pending";
    if (filter === "done") return row.entry_status !== "pending";
    if (filter === "errors") return Object.keys(cellErrors).some((key) => key.startsWith(row.student_id));
    return true;
  });
  const complete = rows.filter((row) => (drafts[row.student_id]?.entry_status ?? row.entry_status) !== "pending").length;
  const absent = rows.filter((row) => (drafts[row.student_id]?.entry_status ?? row.entry_status) === "absent").length;
  const parts = query.data?.exam_subject.parts;
  const activeParts = parts ? (["written", "mcq", "practical"] as const).filter((part) => Number(parts[part].full_marks) > 0) : [];

  const moveToMark = (rowIndex: number, part: keyof MarkParts, direction: -1 | 1) => {
    for (let index = rowIndex + direction; index >= 0 && index < visible.length; index += direction) {
      const row = visible[index];
      const draft = drafts[row.student_id] ?? makeDraft(row, singlePart(query.data));
      if (!row.editable || draft.entry_status === "absent") continue;
      const input = markInputs.current[`${row.student_id}-${part}`];
      if (input && !input.disabled) {
        input.focus();
        return;
      }
    }
  };

  // Row by row: written → mcq → practical, then the next student. Skips absent
  // and locked rows. Deferred a frame so the blur-save sees the last digit.
  const moveNext = (rowIndex: number, part: keyof MarkParts) => {
    const cells = visible.flatMap((row, index) => activeParts.map((p) => ({ row, index, part: p })));
    const start = cells.findIndex((cell) => cell.index === rowIndex && cell.part === part);
    requestAnimationFrame(() => {
      for (const cell of cells.slice(start + 1)) {
        const input = markInputs.current[`${cell.row.student_id}-${cell.part}`];
        if (input && !input.disabled) {
          input.focus();
          return;
        }
      }
      markInputs.current[`${visible[rowIndex]?.student_id}-${part}`]?.blur();
    });
  };

  const markDirty = (studentId: string) => { dirty.current[studentId] = (dirty.current[studentId] ?? 0) + 1; };

  const setPart = (studentId: string, part: keyof MarkParts, value: string) => {
    markDirty(studentId);
    setDrafts((current) => {
      const row = current[studentId];
      const nextParts = { ...(row.parts ?? { written: null, mcq: null, practical: null }), [part]: numeric(value) };
      return { ...current, [studentId]: { ...row, marks_obtained: query.data?.exam_subject.split ? row.marks_obtained : numeric(value), parts: nextParts, entry_status: "entered" } };
    });
    const max = Number(parts?.[part].full_marks ?? 0);
    const next = numeric(value);
    setCellErrors((current) => { const copy = { ...current }; const key = `${studentId}-${part}`; if (next !== null && next > max) copy[key] = `${part.toUpperCase()} max is ${max}`; else delete copy[key]; return copy; });
  };

  const persistDraft = (draft: MarkDraft) => {
    if (readOnly || !rows.find(row => row.student_id === draft.student_id)?.editable) return;
    if (!draft || draft.entry_status === "pending" || Object.keys(cellErrors).some((key) => key.startsWith(draft.student_id))) return;
    if (draft.entry_status === "entered" && activeParts.some((part) => draft.parts?.[part] === null)) return;
    const mark: MarkInput = draft.entry_status === "entered"
      ? { student_id: draft.student_id, entry_status: "entered", marks_obtained: query.data?.exam_subject.split ? null : draft.marks_obtained, parts: query.data?.exam_subject.split ? draft.parts : null }
      : { student_id: draft.student_id, entry_status: draft.entry_status, marks_obtained: null, parts: null };
    // Not save.mutate: fast entry fires overlapping saves, and every one must
    // land (mutate's per-call callbacks only run for the latest call).
    const version = dirty.current[draft.student_id];
    save.mutateAsync({ examId: exam.id, sectionId: paper.class_section_id, subjectId: paper.subject_id, marks: [mark] })
      .then(() => { if (dirty.current[draft.student_id] === version) delete dirty.current[draft.student_id]; })
      .catch(() => undefined); // the hook already shows the error toast
  };
  const persist = (studentId: string) => { const draft = drafts[studentId]; if (draft && dirty.current[studentId]) persistDraft(draft); };

  return (
    <>
      {dialog?.kind === "submit" && <SubmitPaperDialog examId={exam.id} sectionId={paper.class_section_id} subjectId={paper.subject_id} title={paperTitle(paper)} actor="teacher" reopened={!!reopen} onClose={() => setDialog(null)} />}
      {dialog?.kind === "request" && <RequestChangeDialog examId={exam.id} sectionId={paper.class_section_id} subjectId={paper.subject_id} title={paperTitle(paper)} studentId={dialog.studentId} onClose={() => setDialog(null)} />}
      <input id="paper-photo-upload" type="file" accept="image/jpeg,image/png" multiple className="hidden" onChange={e => { const files = Array.from(e.target.files ?? []); if (files.length) upload.mutate(files); e.target.value = ""; }} />
      <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><IconArrowLeft className="size-4" />Result <span className="text-muted-foreground">/</span> {exam.name} <span className="text-muted-foreground">/</span> <strong className="text-foreground">{paperTitle(paper)}</strong></button>
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h1 className="text-[30px] leading-[35px] font-semibold tracking-[-0.02em] text-foreground">{paper.subject_name} · {placeName(paper.class_level_name, paper.class_section_name)}</h1><StatusBadge tone={badge.tone} dot>{badge.label}</StatusBadge></div>{descriptive ? <p className="mt-1 text-sm text-muted-foreground">Rate each child: Excellent · Very good · Good · Needs improvement. Remarks are optional.</p> : <p className="mt-1 text-sm text-muted-foreground">Full marks {Number(query.data?.exam_subject.full_marks ?? 0)} · Pass {Number(query.data?.exam_subject.pass_mark ?? 0)} · {activeParts.map((part) => `${part[0].toUpperCase()}${part.slice(1)} ${Number(parts?.[part].full_marks ?? 0)}`).join(" · ")}</p>}</div>
        <div className="flex items-center gap-2"><span className="mr-1 flex items-center gap-1.5 text-xs text-muted-foreground">{save.isPending ? <><span className="size-3 animate-spin rounded-full border-2 border-ring border-t-transparent" />Saving…</> : <><IconCircleCheck className={cn("size-4", toneTextClass.success)} />Saved to API</>}</span><Button variant="outline" onClick={() => { setUploadStudent(undefined); document.getElementById("paper-photo-upload")?.click(); }} disabled={readOnly || upload.isPending}><IconCloudUpload />Upload photos</Button>{readOnly ? <Button variant="outline" onClick={() => setDialog({ kind: "request" })}>Request a change</Button> : <Button disabled={complete !== rows.length} onClick={() => setDialog({ kind: "submit" })}><IconSend />{reopen ? "Submit corrections" : "Review & submit"}</Button>}</div>
      </div>
      {readOnly && <div className="flex gap-2 rounded-lg border border-border bg-card px-3.5 py-3 text-[13px] text-muted-foreground"><IconLock className="size-[18px] shrink-0" />{query.data?.exam_subject.submitted_at ? `Submitted ${new Date(query.data.exam_subject.submitted_at).toLocaleString()}${query.data.exam_subject.submitted_by_name ? ` by ${query.data.exam_subject.submitted_by_name}` : ""}. ` : ""}This paper is locked. Request a change for a student below.</div>}
      {reopen && <div className={cn("flex gap-2 rounded-lg border px-3.5 py-3 text-[13px]", toneSurfaceClass.purple, toneTextClass.purple)}><IconLockOpen className="size-[18px] shrink-0" /><div><p className="font-semibold">{reopen.reopened_by_name ?? "The admin"} reopened {reopen.whole_paper ? "this paper" : `${reopen.student_ids?.length ?? 0} ${reopen.student_ids?.length === 1 ? "student" : "students"}`} for correction.</p><p className="mt-0.5">Reason: {reopen.reason}</p><p className="mt-0.5">{reopen.whole_paper ? "You can change any mark." : "Only the highlighted rows can be changed; ask for a change for anyone else."} Submit again when done — the result can't be published until you do.</p></div></div>}
      <QueryState query={query} label="marks sheet" loadingClassName="h-[520px]">
        <section className="rounded-xl border border-border bg-card px-4 py-4">
          <div className="flex items-center gap-4">
            <div className="text-sm"><strong className="text-foreground">{complete} of {rows.length} done</strong><div className="mt-2 h-2 w-[370px] max-w-[45vw] overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-ring" style={{ width: `${rows.length ? (complete / rows.length) * 100 : 0}%` }} /></div></div>
            <div className="ml-auto grid grid-cols-3 divide-x text-center text-xs text-muted-foreground"><span className="px-4"><strong className="block text-base text-foreground">{complete}</strong>{descriptive ? "Rated" : "Marks"}</span><span className="px-4"><strong className="block text-base text-foreground">{absent}</strong>Absent</span><span className="px-4"><strong className="block text-base text-foreground">{rows.length - complete}</strong>Left</span></div>
          </div>
        </section>
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
            <div className="flex rounded-lg bg-muted p-1 text-xs font-semibold">{(["all", "left", "done", "errors"] as const).map((key) => { const count = key === "all" ? rows.length : key === "left" ? rows.length - complete : key === "done" ? complete : Object.keys(cellErrors).length; return <button key={key} type="button" onClick={() => setFilter(key)} className={cn("rounded-md px-3 py-1.5 capitalize text-muted-foreground", filter === key && "bg-card text-foreground shadow-sm")}>{key} {count}</button>; })}</div>
            <span className={cn("ml-auto hidden items-center gap-1 text-xs text-muted-foreground", !descriptive && "lg:flex")}><IconInfoCircle className="size-4" />Jumps to the next box once a mark is complete · ↵ = waiting for a digit, press Enter to move on · ↑/↓ → next student</span>
            <label className="relative"><IconSearch className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Roll or name" className="w-40 pl-9" /></label>
          </header>
          {descriptive ? <RatingTable key={query.dataUpdatedAt} rows={visible} rollSort={rollSort} readOnly={readOnly} onSave={(mark) => save.mutate({ examId: exam.id, sectionId: paper.class_section_id, subjectId: paper.subject_id, marks: [mark] })} /> : <div className="overflow-x-auto"><table className="w-full min-w-[1080px] text-sm"><thead className="bg-muted/50 text-left text-[11px] tracking-[.03em] text-muted-foreground uppercase"><tr><th className="w-[72px] px-4 py-3 font-semibold" aria-sort={ariaSort(rollSort.direction)}><SortHeader label="Roll" direction={rollSort.direction} onToggle={rollSort.toggle} /></th><th className="px-4 py-3 font-semibold">Student</th>{activeParts.map((part) => <th key={part} className="w-[120px] px-3 py-3 text-right font-semibold">{part} /{Number(parts?.[part].full_marks ?? 0)}</th>)}<th className="w-[90px] px-3 py-3 text-right font-semibold">Total</th><th className="w-[80px] px-3 py-3 text-center font-semibold">Grade</th><th className="w-[130px] px-3 py-3 font-semibold">Answer script</th><th className="w-[90px] px-4 py-3 text-center font-semibold">Absent</th></tr></thead><tbody>{visible.map((row, rowIndex) => { const draft = drafts[row.student_id] ?? makeDraft(row, singlePart(query.data)); const isAbsent = draft.entry_status === "absent"; const total = isAbsent ? null : activeParts.reduce((sum, part) => sum + Number(draft.parts?.[part] ?? 0), 0); const hasError = Object.keys(cellErrors).some((key) => key.startsWith(row.student_id)); return <tr key={row.student_id} className={cn("h-[52px] border-t", reopen && !reopen.whole_paper && row.editable && toneSurfaceClass.purple, hasError && "bg-destructive/10")}><td className="px-4 text-muted-foreground">{row.roll_number ?? "—"}</td><td className="px-4 font-semibold text-foreground">{row.name}</td>{activeParts.map((part) => { const key = `${row.student_id}-${part}`; const max = Number(parts?.[part].full_marks ?? 0); const waiting = editing?.key === key && editing.text !== "" && !cellErrors[key] && !isMarkComplete(editing.text, max); return <td key={part} className="px-3"><div className="ml-auto w-[72px]"><div className="relative"><Input ref={(input) => { markInputs.current[key] = input; }} type="text" inputMode="decimal" enterKeyHint="next" autoComplete="off" aria-label={`${row.name} ${part} marks out of ${max}`} value={editing?.key === key ? editing.text : String(draft.parts?.[part] ?? "")} disabled={readOnly || !row.editable || isAbsent} aria-invalid={!!cellErrors[key]} onFocus={(event) => { setEditing({ key, text: String(draft.parts?.[part] ?? "") }); event.currentTarget.select(); }} onChange={(event) => { const text = sanitizeMark(event.target.value); setEditing({ key, text }); setPart(row.student_id, part, text); const typed = (event.nativeEvent as InputEvent).inputType?.startsWith("insert"); if (typed && isMarkComplete(text, max)) moveNext(rowIndex, part); }} onBlur={() => { setEditing(null); persist(row.student_id); }} onKeyDown={(event) => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); moveToMark(rowIndex, part, event.key === "ArrowUp" ? -1 : 1); } else if (event.key === "Enter") { event.preventDefault(); if (cellErrors[key]) return; moveNext(rowIndex, part); } }} className="h-9 pl-6 text-right tabular-nums" />{waiting && <kbd aria-hidden className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-[11px] text-muted-foreground" title="Press Enter to move on">↵</kbd>}</div>{cellErrors[key] && <span className="sr-only">{cellErrors[key]}</span>}</div></td>; })}<td className={cn("px-3 text-right font-medium", hasError ? "text-destructive" : "text-foreground")}>{isAbsent ? "Absent" : draft.entry_status === "pending" ? "—" : total}</td><td className="px-3 text-center">{isAbsent ? <StatusBadge>Abs</StatusBadge> : row.grade ? <StatusBadge tone={row.passed ? "success" : "danger"}>{row.grade}</StatusBadge> : "—"}</td><td className="px-3"><button type="button" onClick={() => { setUploadStudent(row.student_id); document.getElementById("paper-photo-upload")?.click(); }} disabled={readOnly} className="flex items-center gap-1.5 text-xs font-medium text-ring hover:underline"><IconPhoto className="size-4" />{row.answer_scripts?.length ? `${row.answer_scripts.length} pages` : "Add"}</button></td><td className="px-4 text-center"><Switch checked={isAbsent} disabled={readOnly || !row.editable} onCheckedChange={(checked) => { markDirty(row.student_id); const next: MarkDraft = { ...draft, entry_status: checked ? "absent" : "pending", marks_obtained: checked ? null : draft.marks_obtained, parts: checked ? { written: null, mcq: null, practical: null } : draft.parts }; setDrafts((current) => ({ ...current, [row.student_id]: next })); if (checked) persistDraft(next); }} /></td></tr>; })}</tbody></table></div>}
          {visible.length === 0 && <div className="border-t py-12 text-center text-sm text-muted-foreground">No students match this filter.</div>}
        </section>
      </QueryState>
      {scripts.data?.items.length ? <section className="rounded-xl border bg-card p-4"><h2 className="font-semibold">Answer scripts</h2><div className="mt-3 flex flex-wrap gap-3">{scripts.data.items.map(script => <a key={script.id} href={script.content_url} target="_blank" rel="noreferrer" className="text-sm text-ring underline">{script.original_name}{script.status === "unmatched" ? " · unmatched" : ` · roll ${script.roll_number}`}</a>)}</div>{scripts.data.items.filter(script => script.status === "unmatched").map(script => <label key={script.id} className="mt-2 flex items-center gap-2 text-sm">Assign {script.original_name}<select defaultValue="" disabled={readOnly || assign.isPending} className="rounded border p-1" onChange={e => { if (e.target.value) assign.mutate({ scriptId: script.id, studentId: e.target.value }); }}><option value="">Choose student</option>{rows.map(row => <option key={row.student_id} value={row.student_id}>Roll {row.roll_number ?? "—"} · {row.name}</option>)}</select></label>)}</section> : null}
      {requestable.length > 0 && (readOnly || reopen) && <section className="rounded-xl border bg-card p-4"><h2 className="font-semibold">Request a change</h2><div className="mt-2 flex flex-wrap gap-2">{requestable.map(row => <Button key={row.student_id} variant="outline" size="sm" onClick={() => setDialog({ kind: "request", studentId: row.student_id })}>{row.roll_number ?? "—"} {row.name}</Button>)}</div></section>}
    </>
  );
}

export default function ResultsPage() {
  const session = useSession();
  const { can } = useAuth();
  const examsQuery = useQuery({ queryKey: ["teacher-results"], queryFn: () => paperApi.getTeacherResults() });
  const exams = useMemo(() => examsQuery.data?.exams ?? [], [examsQuery.data?.exams]);
  const [selected, setSelected] = useState<{ exam: TeacherExam; paper: SelectedPaper } | null>(null);
  // Bell notifications link to one paper: open it, then drop the link so
  // "back" shows the overview.
  const link = route.useSearch();
  const navigate = route.useNavigate();
  const linked = useQuery({ queryKey: ["teacher-results", link.exam_id], queryFn: () => paperApi.getTeacherResults(link.exam_id), enabled: !!link.exam_id && !!link.section_id && !!link.subject_id, retry: false });
  useEffect(() => {
    if (!link.exam_id || !(linked.isSuccess || linked.isError)) return;
    const exam = linked.data?.exams.find((item) => item.id === link.exam_id);
    const paper = linked.data?.papers.find((item) => item.class_section_id === link.section_id && item.subject_id === link.subject_id);
    if (exam && paper) setSelected({ exam, paper });
    else toast.error("That paper is no longer assigned to you.");
    void navigate({ search: {}, replace: true });
  }, [link.exam_id, link.section_id, link.subject_id, linked.isSuccess, linked.isError, linked.data, navigate]);
  return (
    <Page className="result-page gap-6">
      {can("marks:class_test") && <ClassTests />}
      <QueryState query={examsQuery} label="results" loadingClassName="h-[720px]">
        {selected ? <MarksSheetView key={`${selected.exam.id}:${selected.paper.class_section_id}:${selected.paper.subject_id}`} exam={selected.exam} paper={selected.paper} onBack={() => setSelected(null)} /> : exams.length ? <Overview exams={exams} onOpen={(exam, paper) => setSelected({ exam, paper })} /> : <><div><h1 className="text-[30px] leading-[35px] font-semibold text-foreground">Result</h1><p className="mt-1 text-sm text-muted-foreground">Enter marks for the subjects assigned to you.</p></div><EmptyResults /></>}
      </QueryState>
      {!selected && session.year && can("marks:manual") && <ManualMarksGrid yearId={session.year.id} />}
    </Page>
  );
}
