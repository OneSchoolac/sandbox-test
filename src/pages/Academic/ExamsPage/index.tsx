import { getRouteApi, Link } from "@tanstack/react-router";
import { useAcademicYears, useInstituteSubjects, useSections } from "@/api/hooks/useSchool";
import type { ApiSection } from "@/api/services/schoolService";
import {
  useCreateExam,
  useDeleteExam,
  useDuplicateExam,
  useEntryProgress,
  useExam,
  useExams,
  useOpenMarksEntry,
  usePatchExam,
  useRemindTeachers,
  useSubjectDefaults,
  useUpdateExamSetup,
} from "@/api/hooks/useAssessments";
import type { EntryProgressRow, ExamDetail, ExamPhase, ExamType, PassBy } from "@/api/services/assessmentsService";
import { PaperReviewPanel } from "./PaperReviewPanel";
import { SubjectAttendeesSheet } from "./SubjectAttendeesSheet";
import type { ApiInstituteSubject } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { Input } from "@/components/common/Input";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { FilterSelect } from "@/components/FilterSelect";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useClassStructure, type ClassStructure } from "@/pages/Academic/shared/school";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconArrowRight,
  IconBell,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronRight,
  IconDots,
  IconEdit,
  IconFilter,
  IconMessage2,
  IconPlus,
  IconAward,
  IconSearch,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { isHiddenSection, sectionCount } from "@/utils/sections";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "@/hooks/useSession";
import { SessionEmptyState } from "@/components/SessionEmptyState";

const route = getRouteApi("/exams/");

type Step = 1 | 2 | 3;
type View = "list" | "create" | "detail";
type SubjectRule = {
  classId: string;
  subjectId: string;
  fullMarks: number;
  passBy: PassBy;
  passMark: number;
  saveDefault: boolean;
  examDate: string;
  writtenMarks: number;
  mcqMarks: number;
  practicalMarks: number;
  writtenPassMark: number | null;
  mcqPassMark: number | null;
  practicalPassMark: number | null;
};

type Exam = {
  name: string;
  type: ExamType;
  academicYearId: string;
  starts: string;
  ends: string;
  publishDate: string;
  classIds: string[];
  selectedSectionIds: Record<string, string[] | null>;
  rules: SubjectRule[];
};

const emptyDraft = (): Exam => ({
  name: "",
  type: "annual",
  academicYearId: "",
  starts: "",
  ends: "",
  publishDate: "",
  classIds: [],
  selectedSectionIds: {},
  rules: [],
});

const dateLabel = (value: string) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${value}T00:00:00`)
  );
};

function Stepper({ step }: { step: Step }) {
  const labels = ["Details & classes", "Subjects & pass marks", "Review"];
  return (
    <ol className="flex flex-wrap items-center gap-3 text-sm">
      {labels.map((label, index) => {
        const number = (index + 1) as Step;
        const done = number < step;
        const active = number === step;
        return (
          <li key={label} className="flex items-center gap-3">
            {index > 0 && <span className={cn("h-px w-12", done ? "bg-emerald-500" : "bg-border")} />}
            <span className={cn("flex size-7 items-center justify-center rounded-full font-semibold", active && "bg-blue-600 text-white", done && "bg-emerald-50 text-emerald-700", !active && !done && "bg-muted text-muted-foreground")}>
              {done ? <IconCheck className="size-4" /> : number}
            </span>
            <span className={cn(active ? "font-semibold" : "text-muted-foreground", done && "text-foreground")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      {children}
      {hint && <span className="text-muted-foreground text-xs font-normal">{hint}</span>}
    </label>
  );
}

function DatePickerField({ value, onChange, placeholder = "Select date" }: { value: string; onChange: (value: string) => void; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const open = () => {
    ref.current?.focus();
    ref.current?.showPicker?.();
  };
  return (
    <button type="button" onClick={open} className="border-input focus-visible:border-ring focus-visible:ring-ring/50 flex h-11 w-full items-center gap-3 rounded-md border bg-background px-3 text-left text-sm shadow-xs outline-none focus-visible:ring-[3px]">
      <IconCalendar className="text-muted-foreground size-5 shrink-0" />
      <span className={cn("flex-1", !value && "text-muted-foreground")}>{value ? dateLabel(value) : placeholder}</span>
      <input ref={ref} type="date" value={value} onChange={(event) => onChange(event.target.value)} className="pointer-events-none absolute h-0 w-0 opacity-0" tabIndex={-1} />
    </button>
  );
}

function SearchableSession({ value, years, onChange }: { value: string; years: { id: string; name: string }[]; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = years.find((year) => year.id === value);
  const [query, setQuery] = useState(selected?.name ?? "");
  const options = years.filter((year) => year.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="relative">
      <div className="border-input focus-within:border-ring focus-within:ring-ring/50 flex h-11 items-center rounded-md border bg-background shadow-xs focus-within:ring-[3px]">
        <input value={query} onFocus={() => setOpen(true)} onChange={(event) => { setQuery(event.target.value); setOpen(true); }} placeholder="Search session" className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
        <button type="button" aria-label="Open sessions" className="h-full px-3" onClick={() => setOpen((current) => !current)}><IconChevronDown className="text-muted-foreground size-4" /></button>
      </div>
      {open && <div className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-md border bg-popover p-1 shadow-lg">{options.length ? options.map((year) => <button type="button" key={year.id} className={cn("flex w-full items-center justify-between rounded-sm px-3 py-2 text-left text-sm hover:bg-accent", value === year.id && "font-semibold")} onMouseDown={(event) => event.preventDefault()} onClick={() => { onChange(year.id); setQuery(year.name); setOpen(false); }}>{year.name}{value === year.id && <IconCheck className="size-4 text-blue-600" />}</button>) : <p className="text-muted-foreground px-3 py-2 text-sm">No matching session</p>}</div>}
    </div>
  );
}

function EmptyExams({ canManage, onCreate }: { canManage: boolean; onCreate: () => void }) {
  return (
    <div className="flex min-h-72 items-center justify-center rounded-xl border bg-card">
      <SessionEmptyState what="exams" description="Or create one here: choose its classes, sections, subjects, dates and pass marks." action={canManage && <Button onClick={onCreate}><IconPlus />Create exam</Button>} />
    </div>
  );
}

export default function ExamsPage() {
  const { can } = useAuth();
  const canManage = can("exams:manage");
  const structure = useClassStructure();
  const yearsQuery = useAcademicYears();
  const subjectsQuery = useInstituteSubjects();
  const subjects = subjectsQuery.data?.items ?? [];
  const link = route.useSearch();
  const navigate = route.useNavigate();
  const [view, setView] = useState<View>(link.exam_id ? "detail" : "list");
  const [step, setStep] = useState<Step>(1);
  const [draft, setDraft] = useState<Exam>(emptyDraft);
  const [selectedId, setSelectedId] = useState<string | null>(link.exam_id ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [phase, setPhase] = useState<ExamPhase | undefined>();
  const [search, setSearch] = useState("");
  const sectionsQuery = useSections(draft.academicYearId, !!draft.academicYearId);
  const selectedExamSectionIds = useMemo(() => draft.classIds.flatMap((classId) =>
    draft.selectedSectionIds[classId]
      ?? (sectionsQuery.data?.items ?? []).filter((section) => section.class_level_id === classId).map((section) => section.id)
  ), [draft.classIds, draft.selectedSectionIds, sectionsQuery.data?.items]);
  const session = useSession();
  // Exams of the session picked in the top bar.
  const examsQuery = useExams({ academic_year_id: session.year?.id, phase, q: search || undefined, page_size: 100 });
  const examQuery = useExam(selectedId);
  const defaultsQuery = useSubjectDefaults(
    draft.classIds,
    selectedExamSectionIds,
    view === "create" && step === 2 && sectionsQuery.isSuccess
  );
  const createMutation = useCreateExam();
  const updateMutation = useUpdateExamSetup();
  const deleteMutation = useDeleteExam();
  const duplicateMutation = useDuplicateExam();
  const patchMutation = usePatchExam();

  const classNames = (exam: Exam) => exam.classIds.map((id) => structure.classes.find((item) => item.id === id)?.name).filter(Boolean).join(", ");

  const startCreate = () => {
    setEditingId(null);
    setDraft({ ...emptyDraft(), academicYearId: session.year?.id ?? yearsQuery.data?.items.find((year) => year.is_current)?.id ?? "" });
    setStep(1);
    setView("create");
  };

  // A bell notification (`/exams?exam_id=…`) opens that exam, even when the
  // page is already showing another one.
  useEffect(() => {
    if (!link.exam_id) return;
    setSelectedId(link.exam_id);
    setView("detail");
  }, [link.exam_id, link.tab]);

  useEffect(() => {
    if (!defaultsQuery.data || draft.rules.length) return;
    setDraft((current) => ({ ...current, rules: defaultsQuery.data.items.map((item) => ({
      classId: item.class_level_id,
      subjectId: item.subject_id,
      fullMarks: Number(item.full_marks),
      passBy: item.pass_by,
      passMark: Number(item.pass_value),
      saveDefault: false,
      examDate: "",
      writtenMarks: Number(item.parts.written.full_marks),
      mcqMarks: Number(item.parts.mcq.full_marks),
      practicalMarks: Number(item.parts.practical.full_marks),
      writtenPassMark: item.parts.written.pass_mark === null ? null : Number(item.parts.written.pass_mark),
      mcqPassMark: item.parts.mcq.pass_mark === null ? null : Number(item.parts.mcq.pass_mark),
      practicalPassMark: item.parts.practical.pass_mark === null ? null : Number(item.parts.practical.pass_mark),
    })) }));
  }, [defaultsQuery.data, draft.rules.length]);

  const createExam = (status: "draft" | "scheduled" = "scheduled") => {
    const body = {
      academic_year_id: draft.academicYearId, name: draft.name, exam_type: draft.type,
      starts_on: draft.starts, ends_on: draft.ends, publish_on: draft.publishDate, status,
      classes: draft.classIds.map((classId) => ({ class_level_id: classId, class_section_ids: draft.selectedSectionIds[classId] ?? null })),
      subjects: draft.rules.map((rule) => ({
        class_level_id: rule.classId, subject_id: rule.subjectId, exam_date: rule.examDate || null,
        full_marks: rule.fullMarks, pass_by: rule.passBy, pass_value: rule.passMark,
        parts: {
          written: { full_marks: rule.writtenMarks, pass_mark: rule.passBy === "marks" ? rule.writtenPassMark : null },
          mcq: { full_marks: rule.mcqMarks, pass_mark: rule.passBy === "marks" ? rule.mcqPassMark : null },
          practical: { full_marks: rule.practicalMarks, pass_mark: rule.passBy === "marks" ? rule.practicalPassMark : null },
        }, save_as_default: rule.saveDefault,
      })),
    };
    const done = (exam: ExamDetail) => { setEditingId(null); setSelectedId(exam.id); setView("detail"); };
    if (editingId) updateMutation.mutate({ id: editingId, body }, { onSuccess: done });
    else createMutation.mutate(body, { onSuccess: done });
  };

  const editExam = (exam: ExamDetail) => {
    setEditingId(exam.id);
    setDraft({
      name: exam.name, type: exam.exam_type ?? "annual", academicYearId: exam.academic_year_id,
      starts: exam.starts_on ?? "", ends: exam.ends_on ?? "", publishDate: exam.publish_on ?? "",
      classIds: exam.classes.map((item) => item.class_level_id),
      selectedSectionIds: Object.fromEntries(exam.classes.map((item) => [item.class_level_id, item.section_scope === "selected" ? item.sections.map((section) => section.id) : null])),
      rules: exam.subjects.map((rule) => ({
        classId: rule.class_level_id, subjectId: rule.subject_id, fullMarks: Number(rule.full_marks), passBy: rule.pass_by,
        passMark: Number(rule.pass_value), saveDefault: false, examDate: rule.exam_date ?? "",
        writtenMarks: Number(rule.parts.written.full_marks), mcqMarks: Number(rule.parts.mcq.full_marks), practicalMarks: Number(rule.parts.practical.full_marks),
        writtenPassMark: rule.parts.written.pass_mark, mcqPassMark: rule.parts.mcq.pass_mark, practicalPassMark: rule.parts.practical.pass_mark,
      })),
    });
    setStep(1); setView("create");
  };

  if (view === "create") {
    return (
      <Page>
        <button className="text-muted-foreground flex w-fit items-center gap-1 text-sm hover:text-foreground" onClick={() => setView("list")}>Exams <IconChevronRight className="size-4" /> <span className="font-semibold text-foreground">Create exam</span></button>
        <PageHeader title="Create exam" description="Teachers see the exam on their dashboard once you save. You can change dates until marks entry opens." />
        <Stepper step={step} />
        <QueryState query={structure.query} label="classes" loadingClassName="h-96">
          <QueryState query={subjectsQuery} label="subjects" loadingClassName="h-96">
            {step === 1 && (
              <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(260px,0.8fr)]">
                <div className="grid gap-6">
                  <section className="grid gap-5 rounded-xl border bg-card p-6">
                    <h2 className="text-base font-semibold">Exam details</h2>
                    <Field label="Exam name"><Input className="h-11" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Annual exam 2026" /></Field>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field label="Type"><select className="h-11 rounded-md border bg-background px-3" value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as ExamType })}><option value="annual">Annual</option><option value="half_yearly">Half-yearly</option><option value="term">Term</option><option value="test">Test</option><option value="model_test">Model test</option></select></Field>
                      <Field label="Session"><SearchableSession value={draft.academicYearId} years={yearsQuery.data?.items ?? []} onChange={(academicYearId) => setDraft({ ...draft, academicYearId })} /></Field>
                      <Field label="Starts"><DatePickerField value={draft.starts} onChange={(starts) => setDraft({ ...draft, starts })} /></Field>
                      <Field label="Ends"><DatePickerField value={draft.ends} onChange={(ends) => setDraft({ ...draft, ends })} /></Field>
                    </div>
                    <Field label="Planned result publish date" hint="Students and guardians can check the result after you publish it manually."><DatePickerField value={draft.publishDate} onChange={(publishDate) => setDraft({ ...draft, publishDate })} /></Field>
                  </section>
                  <ClassSelector draft={draft} onChange={setDraft} structure={structure} sections={sectionsQuery.data?.items ?? []} />
                </div>
                <aside className="h-fit rounded-xl border bg-card p-6"><h2 className="text-base font-semibold">What happens next</h2><ol className="text-muted-foreground mt-4 grid gap-4 text-sm">{["Set full marks, pass marks and an optional exam date for every subject.", "Teachers who teach these classes see the scheduled exam.", "You open marks entry when the papers are ready.", "You review and publish; the publish date is the plan shown to staff."].map((item, index) => <li key={item} className="flex gap-3"><span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-600">{index + 1}</span>{item}</li>)}</ol></aside>
              </div>
            )}
            {step === 2 && <RulesEditor draft={draft} subjects={subjects} classes={structure.classes} onChange={setDraft} />}
            {step === 3 && <Review draft={draft} classes={classNames(draft)} session={yearsQuery.data?.items.find((year) => year.id === draft.academicYearId)?.name ?? "—"} />}
          </QueryState>
        </QueryState>
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => step === 1 ? setView("list") : setStep((step - 1) as Step)}>{step > 1 && <IconArrowLeft />} {step === 1 ? "Cancel" : "Back"}</Button>
          {step === 1 && <Button disabled={!draft.name || !draft.academicYearId || !draft.starts || !draft.ends || !draft.publishDate || draft.classIds.length === 0} onClick={() => { setDraft((current) => ({ ...current, rules: [] })); setStep(2); }}>Next: subjects & pass marks <IconArrowRight /></Button>}
          {step === 2 && <Button disabled={draft.rules.length === 0 || defaultsQuery.isPending || draft.rules.some((rule) => rule.writtenMarks + rule.mcqMarks + rule.practicalMarks !== rule.fullMarks)} onClick={() => setStep(3)}>Next: review <IconArrowRight /></Button>}
          {step === 3 && <><Button variant="outline" disabled={createMutation.isPending} onClick={() => createExam("draft")}>Save draft</Button><Button disabled={createMutation.isPending} onClick={() => createExam("scheduled")}><IconCheck />Create exam</Button></>}
        </div>
      </Page>
    );
  }

  if (view === "detail" && selectedId) return <ExamDetailView examId={selectedId} query={examQuery} years={yearsQuery.data?.items ?? []} focusRequests={link.exam_id === selectedId && link.tab === "requests"} onBack={() => { setView("list"); if (link.exam_id) void navigate({ search: {}, replace: true }); }} onEdit={editExam} />;

  return (
    <Page>
      <PageHeader title="Exams" description={canManage ? "Each exam lists its classes and subjects on teachers’ dashboards so they can enter marks." : "Exams with papers you mark. Open one to submit papers and follow mark changes."} actions={canManage && <Button size="lg" onClick={startCreate}><IconPlus />Create exam</Button>} />
      <QueryState query={examsQuery} label="exams" loadingClassName="h-80">
        {(examsQuery.data?.items.length ?? 0) === 0 && !phase && !search ? <EmptyExams canManage={canManage} onCreate={startCreate} /> : <section className="overflow-hidden rounded-xl border bg-card"><div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div className="flex flex-wrap rounded-lg bg-muted p-1 text-sm font-semibold">{([{ key: undefined, label: "All" }, { key: "upcoming", label: "Upcoming" }, { key: "marks_entry", label: "Marks entry" }, { key: "result_ready", label: "Result ready" }, { key: "published", label: "Published" }, { key: "cancelled", label: "Cancelled" }] as { key: ExamPhase | undefined; label: string }[]).map((tab) => <button key={tab.label} onClick={() => setPhase(tab.key)} className={cn("rounded-md px-3 py-2 text-muted-foreground", phase === tab.key && "bg-background text-foreground shadow-xs")}>{tab.label} {examsQuery.data?.counts[tab.key ?? "all"] ?? 0}</button>)}</div><label className="relative"><IconSearch className="text-muted-foreground absolute top-2.5 left-3 size-4" /><Input className="w-56 pl-9" placeholder="Exam name" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div><div className="overflow-x-auto"><table className="w-full min-w-[1020px] text-sm"><thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["Exam", "Classes", "Dates", "Subjects", "Marks entry", "Result", ""].map((label) => <th key={label} className="px-5 py-3 font-semibold uppercase">{label}</th>)}</tr></thead><tbody>{(examsQuery.data?.items ?? []).map((exam) => <tr key={exam.id} className="border-t"><td className="px-5 py-4"><button className="font-semibold hover:text-blue-600" onClick={() => { setSelectedId(exam.id); setView("detail"); }}>{exam.name}</button><p className="text-muted-foreground mt-0.5 text-xs">{exam.exam_type?.replace("_", " ") ?? "Exam"} · {exam.academic_year_name}</p></td><td className="max-w-56 truncate px-5 py-4">{exam.class_levels.map((item) => item.name).join(", ")}</td><td className="px-5 py-4">{dateLabel(exam.starts_on ?? "")} – {dateLabel(exam.ends_on ?? "")}</td><td className="px-5 py-4 text-right">{exam.subject_count}</td><td className="px-5 py-4">{exam.marks_entry ? `${exam.marks_entry.percent}%` : <StatusBadge tone="warning">Not open</StatusBadge>}</td><td className="px-5 py-4"><StatusBadge tone={exam.phase === "published" ? "success" : exam.phase === "result_ready" ? "brand" : "neutral"}>{exam.phase.replace("_", " ")}</StatusBadge>{exam.status !== "published" && exam.published_class_count > 0 && <p className="text-muted-foreground mt-1 text-xs">{exam.published_class_count} of {exam.class_levels.length} classes published</p>}</td><td className="px-5 py-4"><DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><IconDots /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => { setSelectedId(exam.id); setView("detail"); }}>Open exam</DropdownMenuItem>{canManage && <><DropdownMenuItem disabled={yearsQuery.data?.items.length === 0} onClick={() => { const target = yearsQuery.data?.items.find((year) => year.id !== exam.academic_year_id); if (target) duplicateMutation.mutate({ id: exam.id, academicYearId: target.id }); }}>Duplicate for another year</DropdownMenuItem><DropdownMenuItem className="text-destructive" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(exam.id, { onError: () => patchMutation.mutate({ id: exam.id, body: { status: "cancelled" } }) })}><IconTrash />Delete</DropdownMenuItem></>}</DropdownMenuContent></DropdownMenu></td></tr>)}</tbody></table></div></section>}
      </QueryState>
    </Page>
  );
}

function ClassSelector({ draft, onChange, structure, sections }: { draft: Exam; onChange: (exam: Exam) => void; structure: ClassStructure; sections: ApiSection[] }) {
  const groups = structure.departments.map((department) => ({ ...department, classes: structure.classes.filter((item) => item.departmentId === department.id) }));
  const unassigned = structure.classes.filter((item) => !item.departmentId);
  if (unassigned.length) groups.push({ id: "unassigned", code: "", name: "Other classes", name_bn: null, level: null, groups: [], head_teacher_profile_id: null, sort_order: 999, classes: unassigned });
  const toggleMany = (ids: string[]) => {
    const allSelected = ids.every((id) => draft.classIds.includes(id));
    const classIds = allSelected ? draft.classIds.filter((id) => !ids.includes(id)) : [...new Set([...draft.classIds, ...ids])];
    const selectedSectionIds = { ...draft.selectedSectionIds };
    ids.filter((id) => !classIds.includes(id)).forEach((id) => delete selectedSectionIds[id]);
    onChange({ ...draft, classIds, selectedSectionIds });
  };
  const toggleSection = (classId: string, sectionId: string) => {
    const all = sections.filter((item) => item.class_level_id === classId).map((item) => item.id);
    const current = draft.selectedSectionIds[classId] ?? all;
    const next = current.includes(sectionId) ? current.filter((id) => id !== sectionId) : [...current, sectionId];
    onChange({ ...draft, selectedSectionIds: { ...draft.selectedSectionIds, [classId]: next.length === all.length ? null : next } });
  };
  return <section className="rounded-xl border bg-card p-6"><div className="mb-5 flex items-start justify-between"><div><h2 className="text-base font-semibold">Which classes sit this exam?</h2><p className="text-muted-foreground mt-1 text-sm">Select a department, group, class, or limit a class to particular sections.</p></div><button type="button" className="text-sm font-semibold text-blue-600" onClick={() => toggleMany(structure.classes.map((item) => item.id))}>Select all</button></div><div className="grid gap-5">{groups.filter((group) => group.classes.length).map((group) => { const ids = group.classes.map((item) => item.id); const allSelected = ids.every((id) => draft.classIds.includes(id)); return <div key={group.id} className="grid gap-2"><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => toggleMany(ids)} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", allSelected && "border-blue-300 bg-blue-50 text-blue-700")}>{allSelected && "✓ "}{group.name} · all</button>{group.groups.map((name) => { const groupIds = group.classes.filter((item) => item.name.toLowerCase().includes(name.toLowerCase())).map((item) => item.id); if (!groupIds.length) return null; const selected = groupIds.every((id) => draft.classIds.includes(id)); return <button type="button" key={name} onClick={() => toggleMany(groupIds)} className={cn("rounded-full border px-2.5 py-1 text-xs font-semibold", selected ? "border-blue-300 bg-blue-50 text-blue-700" : "text-muted-foreground")}>{selected && "✓ "}{name}</button>; })}</div><div className="grid gap-2 pl-2">{group.classes.map((item) => { const active = draft.classIds.includes(item.id); const classSections = sections.filter((section) => section.class_level_id === item.id); const chosen = draft.selectedSectionIds[item.id]; return <div key={item.id}><button type="button" className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", active && "border-blue-300 bg-blue-50 text-blue-700")} onClick={() => toggleMany([item.id])}>{active && "✓ "}{item.name}</button>{active && classSections.length > 1 && <div className="mt-2 ml-3 flex flex-wrap items-center gap-2"><span className="text-muted-foreground text-xs">Sections:</span>{classSections.map((section) => { const picked = chosen === null || chosen === undefined || chosen.includes(section.id); return <button type="button" key={section.id} onClick={() => toggleSection(item.id, section.id)} className={cn("rounded-md border px-2 py-1 text-xs", picked && "border-blue-300 bg-blue-50 text-blue-700")}>{picked && "✓ "}{section.name}</button>; })}</div>}</div>; })}</div></div>; })}</div></section>;
}

function RulesEditor({ draft, subjects, classes, onChange }: { draft: Exam; subjects: ApiInstituteSubject[]; classes: ClassStructure["classes"]; onChange: (exam: Exam) => void }) {
  const selectedClasses = classes.filter((item) => draft.classIds.includes(item.id));
  const [activeClassId, setActiveClassId] = useState(selectedClasses[0]?.id ?? "");
  const activeClass = selectedClasses.find((item) => item.id === activeClassId) ?? selectedClasses[0];
  const rules = draft.rules.filter((rule) => rule.classId === activeClass?.id);
  const update = (subjectId: string, patch: Partial<SubjectRule>) => onChange({ ...draft, rules: draft.rules.map((rule) => rule.classId === activeClass?.id && rule.subjectId === subjectId ? { ...rule, ...patch } : rule) });
  return <section className="overflow-hidden rounded-xl border bg-card">
    <div className="flex flex-col gap-4 border-b p-6 lg:flex-row lg:items-center lg:justify-between">
      <div><h2 className="text-base font-semibold">Subjects & pass marks · {activeClass?.name}</h2><p className="text-muted-foreground mt-1 text-sm">Each class uses its API-supplied defaults. Parts must add up to full marks.</p></div>
      <div className="flex max-w-full overflow-x-auto rounded-lg bg-muted p-1">{selectedClasses.map((item) => <button type="button" key={item.id} onClick={() => setActiveClassId(item.id)} className={cn("shrink-0 rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground", activeClass?.id === item.id && "bg-background text-foreground shadow-xs")}>{item.name}</button>)}</div>
    </div>
    <div className="overflow-x-auto"><table className="w-full min-w-[1280px] text-sm">
      <thead className="bg-muted/50 text-left text-xs text-muted-foreground"><tr>{["Subject", "Exam date", "Full", "Pass by", "Pass value", "Written / MCQ / Practical", "Part pass marks", "Default"].map((label) => <th key={label} className="px-4 py-3 font-semibold uppercase">{label}</th>)}</tr></thead>
      <tbody>{rules.map((rule) => {
        const subject = subjects.find((item) => item.id === rule.subjectId);
        if (!subject) return null;
        const hasPractical = (subject.practical_marks ?? 0) > 0;
        const total = rule.writtenMarks + rule.mcqMarks + rule.practicalMarks;
        const derived = (part: number) => Math.ceil(part * rule.passMark / 100);
        return <tr key={`${rule.classId}-${rule.subjectId}`} className={cn("border-t", total !== rule.fullMarks && "bg-red-50/60")}>
          <td className="px-4 py-3"><p className="font-semibold">{subject.name_en}</p><p className="text-muted-foreground text-xs">{activeClass?.name} · {subject.code}</p></td>
          <td className="px-4 py-3"><div className="w-40"><DatePickerField value={rule.examDate} onChange={(examDate) => update(rule.subjectId, { examDate })} /></div></td>
          <td className="px-4 py-3"><Input className="w-20 text-right" type="number" value={rule.fullMarks} onChange={(event) => update(rule.subjectId, { fullMarks: Number(event.target.value) })} /></td>
          <td className="px-4 py-3"><div className="flex rounded-lg bg-muted p-1"><button type="button" className={cn("rounded-md px-3 py-1.5 font-semibold", rule.passBy === "percentage" && "bg-background shadow-xs")} onClick={() => update(rule.subjectId, { passBy: "percentage" })}>%</button><button type="button" className={cn("rounded-md px-3 py-1.5 font-semibold", rule.passBy === "marks" && "bg-background shadow-xs")} onClick={() => update(rule.subjectId, { passBy: "marks" })}>Marks</button></div></td>
          <td className="px-4 py-3"><Input className="w-24 text-right" type="number" value={rule.passMark} onChange={(event) => update(rule.subjectId, { passMark: Number(event.target.value) })} /></td>
          <td className="px-4 py-3"><div className="flex items-center gap-1"><Input aria-label="Written marks" className="w-16 text-right" type="number" value={rule.writtenMarks} onChange={(event) => update(rule.subjectId, { writtenMarks: Number(event.target.value) })} /><span>/</span><Input aria-label="MCQ marks" className="w-16 text-right" type="number" value={rule.mcqMarks} onChange={(event) => update(rule.subjectId, { mcqMarks: Number(event.target.value) })} /><span>/</span>{hasPractical ? <Input aria-label="Practical marks" className="w-16 text-right" type="number" value={rule.practicalMarks} onChange={(event) => update(rule.subjectId, { practicalMarks: Number(event.target.value) })} /> : <span className="text-muted-foreground flex w-16 justify-center">—</span>}</div>{total !== rule.fullMarks && <p className="mt-1 text-xs text-red-700">Parts total {total}; expected {rule.fullMarks}</p>}</td>
          <td className="px-4 py-3">{rule.passBy === "percentage" ? <span className="text-muted-foreground text-xs">{derived(rule.writtenMarks)} / {derived(rule.mcqMarks)} / {hasPractical ? derived(rule.practicalMarks) : "—"}</span> : <div className="flex items-center gap-1"><Input aria-label="Written pass mark" className="w-16 text-right" type="number" value={rule.writtenPassMark ?? ""} onChange={(event) => update(rule.subjectId, { writtenPassMark: event.target.value ? Number(event.target.value) : null })} /><span>/</span><Input aria-label="MCQ pass mark" className="w-16 text-right" type="number" value={rule.mcqPassMark ?? ""} onChange={(event) => update(rule.subjectId, { mcqPassMark: event.target.value ? Number(event.target.value) : null })} />{hasPractical && <><span>/</span><Input aria-label="Practical pass mark" className="w-16 text-right" type="number" value={rule.practicalPassMark ?? ""} onChange={(event) => update(rule.subjectId, { practicalPassMark: event.target.value ? Number(event.target.value) : null })} /></>}</div>}</td>
          <td className="px-4 py-3 text-center"><Checkbox checked={rule.saveDefault} onCheckedChange={(checked: boolean | "indeterminate") => update(rule.subjectId, { saveDefault: checked === true })} /></td>
        </tr>;
      })}</tbody>
    </table></div>
    {rules.length === 0 && <div className="text-muted-foreground p-8 text-center text-sm">No institute subjects are assigned to this class.</div>}
  </section>;
}

function Review({ draft, classes, session }: { draft: Exam; classes: string; session: string }) {
  return <section className="grid gap-5 rounded-xl border bg-card p-6"><div><h2 className="text-lg font-semibold">Review exam</h2><p className="text-muted-foreground text-sm">Check the setup before creating the exam.</p></div><dl className="grid gap-4 md:grid-cols-2"><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Exam</dt><dd className="mt-1 font-semibold">{draft.name}</dd></div><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Type & session</dt><dd className="mt-1">{draft.type.replace("_", " ")} · {session}</dd></div><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Dates</dt><dd className="mt-1">{dateLabel(draft.starts)} – {dateLabel(draft.ends)}</dd></div><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Planned publish date</dt><dd className="mt-1">{dateLabel(draft.publishDate)}</dd></div><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Classes</dt><dd className="mt-1">{classes}</dd></div><div><dt className="text-xs font-semibold uppercase text-muted-foreground">Class-subject rules</dt><dd className="mt-1">{draft.rules.length} configured</dd></div></dl></section>;
}

function ExamDetailView({ examId, query, years, focusRequests, onBack, onEdit }: { examId: string; query: ReturnType<typeof useExam>; years: { id: string; name: string }[]; focusRequests: boolean; onBack: () => void; onEdit: (exam: ExamDetail) => void }) {
  const openMutation = useOpenMarksEntry();
  const remindMutation = useRemindTeachers();
  const duplicateMutation = useDuplicateExam();
  const progressQuery = useEntryProgress(examId, query.data?.status === "marks_entry" || query.data?.status === "published");
  return <Page><QueryState query={query} label="exam" loadingClassName="h-96">{query.data && <ExamDetailContent exam={query.data} progress={progressQuery.data?.items ?? []} progressQuery={progressQuery} onBack={onBack} onEdit={() => onEdit(query.data!)} onOpen={() => openMutation.mutate(examId)} onRemind={() => remindMutation.mutate(examId)} onDuplicate={() => { const target = years.find((year) => year.id !== query.data?.academic_year_id); if (target) duplicateMutation.mutate({ id: examId, academicYearId: target.id }); }} pending={openMutation.isPending || remindMutation.isPending} focusRequests={focusRequests} />}</QueryState></Page>;
}

function ExamDetailContent({ exam, progress, progressQuery, onBack, onEdit, onOpen, onRemind, onDuplicate, pending, focusRequests }: { exam: ExamDetail; progress: EntryProgressRow[]; progressQuery: ReturnType<typeof useEntryProgress>; onBack: () => void; onEdit: () => void; onOpen: () => void; onRemind: () => void; onDuplicate: () => void; pending: boolean; focusRequests: boolean }) {
  const waiting = exam.marks_entry?.unsubmitted_required ?? 0;
  const resultNote = exam.status === "marks_entry" && waiting ? `${waiting} ${waiting === 1 ? "paper" : "papers"} not submitted yet` : `Planned ${dateLabel(exam.publish_on ?? "")}`;
  const reminderBlocked = !!exam.last_reminder_at && Date.now() - new Date(exam.last_reminder_at).getTime() < 24 * 60 * 60 * 1000;
  const { can } = useAuth();
  const canManage = can("exams:manage");
  const actor = can("results:publish") ? "admin" : "teacher";
  // A teacher's figures cover only the papers they mark (the progress rows are scoped by the API).
  const mineEntered = progress.reduce((sum, row) => sum + row.entered, 0);
  const mineTotal = progress.reduce((sum, row) => sum + row.total, 0);
  const mineSubmitted = progress.filter((row) => row.paper_status === "submitted").length;
  const stats: [string, string, string][] = actor === "admin"
    ? [["Marks entered", exam.marks_entry ? `${exam.marks_entry.percent}%` : "Not open", exam.marks_entry ? `${exam.marks_entry.entered} of ${exam.marks_entry.total} entries` : "Open marks entry manually"], ["Subjects", String(exam.subject_count), "Class-subject rules"], ["Classes", String(exam.class_levels.length), `${exam.class_section_count} sections`], ["Result", exam.status !== "published" && exam.published_class_count ? `${exam.published_class_count} of ${exam.class_levels.length}` : exam.phase.replace("_", " "), exam.status !== "published" && exam.published_class_count ? "classes published" : resultNote]]
    : [["Your marks entered", mineTotal ? `${Math.round((mineEntered / mineTotal) * 100)}%` : "—", `${mineEntered} of ${mineTotal} entries`], ["Your papers", String(progress.length), `${mineSubmitted} submitted`], ["Marks deadline", exam.marks_deadline ? new Date(exam.marks_deadline).toLocaleDateString() : "Not set", "Submit before the admin publishes"], ["Result", exam.status === "published" ? "published" : exam.status === "marks_entry" ? "marks entry" : exam.phase.replace("_", " "), exam.status === "published" ? "Locked marks change by request" : `Planned ${dateLabel(exam.publish_on ?? "")}`]];
  return <><button className="text-muted-foreground flex w-fit items-center gap-1 text-sm hover:text-foreground" onClick={onBack}>Exams <IconChevronRight className="size-4" /> <span className="font-semibold text-foreground">{exam.name}</span></button><PageHeader title={exam.name} description={`${exam.class_levels.map((item) => item.name).join(", ")} · ${dateLabel(exam.starts_on ?? "")} – ${dateLabel(exam.ends_on ?? "")}`} actions={canManage && <>{exam.status === "scheduled" && <Button disabled={pending} onClick={onOpen}>Open marks entry</Button>}{exam.status === "marks_entry" && <Button variant="outline" disabled={pending || reminderBlocked} title={reminderBlocked ? "Teachers can be reminded once every 24 hours" : undefined} onClick={onRemind}><IconBell />Remind teachers</Button>}{can("messages:send") && (exam.status === "scheduled" || exam.status === "marks_entry") && <Button variant="outline" asChild><Link to="/messages" search={{ template: "exam_ahead", exam_id: exam.id, class_level_ids: exam.class_levels.map((item) => item.id).join(",") }}><IconMessage2 />Message guardians</Link></Button>}<Button variant="outline" onClick={onDuplicate}>Duplicate</Button>{(exam.status === "draft" || exam.status === "scheduled") && <Button variant="outline" onClick={onEdit}><IconEdit />Edit</Button>}</>} />{actor === "admin" && (exam.readmission_missing?.length ?? 0) > 0 && <div role="status" className={cn("flex flex-wrap items-center gap-3 rounded-lg p-3 text-sm", toneClass.warning)}><IconAlertTriangle className="size-4 shrink-0" /><span className="min-w-0 flex-1">No re-admission form is attached for <strong>{exam.readmission_missing!.join(", ")}</strong>. After the result, guardians of promoted and kept-back students can&apos;t re-admit until one is attached.</span><Button size="sm" variant="outline" asChild><Link to="/applications/forms">Attach a form</Link></Button></div>}<div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, note]) => <section key={label} className="rounded-xl border bg-card p-5"><p className="text-muted-foreground text-sm">{label}</p><p className="mt-4 text-3xl font-bold capitalize">{value}</p><p className="mt-2 text-sm">{note}</p></section>)}</div>{actor === "admin" && (exam.status === "marks_entry" || exam.status === "published") && <section className="flex flex-col gap-3 rounded-xl border bg-card p-6 md:flex-row md:items-center"><div className="min-w-0 flex-1"><h2 className="text-base font-semibold">Results</h2><p className="text-muted-foreground mt-1 text-sm">{exam.published_class_count} of {exam.classes.length} classes published. Check marks sheets, publish each class and print report cards on the Results page.</p></div><Button asChild><Link to="/results" search={{ exam_id: exam.id }}><IconAward />View results</Link></Button></section>}<section className="overflow-hidden rounded-xl border bg-card"><div className="border-b p-6"><h2 className="text-base font-semibold">Marks entry by class and subject</h2><p className="text-muted-foreground mt-1 text-sm">{actor === "admin" ? "One row per class. Scroll its subject list to review every section and teacher." : "Your classes and subjects in this exam."}</p></div>{exam.status === "marks_entry" || exam.status === "published" ? <QueryState query={progressQuery} label="entry progress" loadingClassName="h-48"><EntryProgressMatrix examId={exam.id} progress={progress} canEnterMarks={actor === "teacher" && can("marks:enter")} /></QueryState> : <div className="flex min-h-40 items-center justify-center p-8 text-center text-sm text-muted-foreground">Open marks entry to see class and subject progress.</div>}</section>{(exam.status === "marks_entry" || exam.status === "published") && progressQuery.isSuccess && <PaperReviewPanel exam={exam} progress={progress} focusRequests={focusRequests} actor={actor} />}</>;
}


type ProgressFilter = "all" | "complete" | "in_progress" | "not_started" | "unassigned";

type SubjectProgress = {
  id: string;
  code: string;
  name: string;
  sections: string[];
  teachers: string[];
  unassigned: number;
  entered: number;
  total: number;
  pending: number;
  percent: number;
};

type ClassProgress = {
  id: string;
  name: string;
  sections: string[];
  subjects: SubjectProgress[];
};

function EntryProgressMatrix({ examId, progress, canEnterMarks }: { examId: string; progress: EntryProgressRow[]; canEnterMarks: boolean }) {
  const [query, setQuery] = useState("");
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState<ProgressFilter>("all");
  const [selected, setSelected] = useState<{ classId: string; subjectId: string } | null>(null);
  const selectedRows = selected
    ? progress.filter((row) => row.class_level_id === selected.classId && row.subject_id === selected.subjectId)
    : [];

  const classes = useMemo<ClassProgress[]>(() => {
    const grouped = new Map<string, ClassProgress>();
    progress.forEach((row) => {
      let classGroup = grouped.get(row.class_level_id);
      if (!classGroup) {
        classGroup = { id: row.class_level_id, name: row.class_level_name, sections: [], subjects: [] };
        grouped.set(row.class_level_id, classGroup);
      }
      if (!classGroup.sections.includes(row.class_section_name)) classGroup.sections.push(row.class_section_name);
      let subject = classGroup.subjects.find((item) => item.id === row.subject_id);
      if (!subject) {
        subject = { id: row.subject_id, code: row.subject_code, name: row.subject_name, sections: [], teachers: [], unassigned: 0, entered: 0, total: 0, pending: 0, percent: 0 };
        classGroup.subjects.push(subject);
      }
      if (!subject.sections.includes(row.class_section_name)) subject.sections.push(row.class_section_name);
      if (row.teacher_name && !subject.teachers.includes(row.teacher_name)) subject.teachers.push(row.teacher_name);
      if (!row.teacher_name) subject.unassigned += 1;
      subject.entered += row.entered;
      subject.total += row.total;
      subject.pending += row.pending;
      subject.percent = subject.total ? Math.round(subject.entered / subject.total * 100) : 0;
    });
    return Array.from(grouped.values()).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [progress]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return classes.flatMap((classGroup) => {
      if (classId !== "all" && classGroup.id !== classId) return [];
      const classMatches = classGroup.name.toLowerCase().includes(normalizedQuery);
      const subjects = classGroup.subjects.filter((subject) => {
        const statusMatches = status === "all"
          || (status === "complete" && subject.percent === 100)
          || (status === "in_progress" && subject.percent > 0 && subject.percent < 100)
          || (status === "not_started" && subject.percent === 0)
          || (status === "unassigned" && subject.unassigned > 0);
        const searchMatches = !normalizedQuery || classMatches || [subject.name, subject.code, ...subject.sections, ...subject.teachers].some((value) => value.toLowerCase().includes(normalizedQuery));
        return statusMatches && searchMatches;
      });
      return subjects.length ? [{ ...classGroup, subjects }] : [];
    });
  }, [classes, classId, query, status]);

  const filtersActive = query !== "" || classId !== "all" || status !== "all";
  const clearFilters = () => { setQuery(""); setClassId("all"); setStatus("all"); };

  if (progress.length === 0) return <p className="text-muted-foreground p-8 text-center text-sm">No papers have been materialized for this exam.</p>;

  return <div>
    <div className="flex flex-col gap-3 border-b bg-muted/20 px-4 py-4 lg:flex-row lg:items-center lg:px-6">
      <SearchInput className="min-w-0 flex-1 lg:max-w-sm" placeholder="Search class, subject or teacher" value={query} onChange={(event) => setQuery(event.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect label="Class" value={classId} onValueChange={setClassId} options={[{ value: "all", label: "All classes", short: "All" }, ...classes.map((item) => ({ value: item.id, label: item.name }))]} />
        <FilterSelect label="Progress" icon={IconFilter} value={status} onValueChange={(value) => setStatus(value as ProgressFilter)} options={[
          { value: "all", label: "All progress", short: "All" },
          { value: "complete", label: "Complete" },
          { value: "in_progress", label: "In progress" },
          { value: "not_started", label: "Not started" },
          { value: "unassigned", label: "Teacher unassigned", short: "Unassigned" },
        ]} />
        {filtersActive && <Button variant="ghost" size="sm" onClick={clearFilters}><IconX />Clear</Button>}
      </div>
    </div>
    <div className="flex items-center justify-between border-b px-4 py-2 text-xs text-muted-foreground lg:px-6">
      <span>{filtered.length} of {classes.length} classes</span>
      <span>Subjects scroll horizontally</span>
    </div>
    <div className="divide-y">
      {filtered.map((classGroup) => <div key={classGroup.id} className="grid min-w-0 md:grid-cols-[180px_minmax(0,1fr)]">
        <div className="border-b bg-muted/20 px-4 py-4 md:border-r md:border-b-0 lg:px-6">
          <p className="font-semibold">{classGroup.name}</p>
          <p className="mt-1 text-xs text-muted-foreground">{sectionCount(classGroup.sections)}</p>
          <p className="mt-2 text-xs text-muted-foreground">{classGroup.sections.filter((name) => !isHiddenSection(name)).join(", ")}</p>
        </div>
        <div className="min-w-0 overflow-x-auto p-3 lg:p-4">
          <div className="flex w-max min-w-full gap-3">
            {classGroup.subjects.map((subject) => <SubjectProgressCard key={subject.id} subject={subject} onClick={() => setSelected({ classId: classGroup.id, subjectId: subject.id })} />)}
          </div>
        </div>
      </div>)}
    </div>
    {filtered.length === 0 && <div className="flex min-h-40 flex-col items-center justify-center p-8 text-center"><p className="font-medium">No matching class-subjects</p><p className="text-muted-foreground mt-1 text-sm">Try another search or clear the filters.</p>{filtersActive && <Button className="mt-4" variant="outline" size="sm" onClick={clearFilters}>Clear filters</Button>}</div>}
    {selected && selectedRows.length > 0 && (
      <SubjectAttendeesSheet
        key={`${selected.classId}:${selected.subjectId}`}
        examId={examId}
        className={selectedRows[0].class_level_name}
        subjectName={selectedRows[0].subject_name}
        sections={selectedRows}
        canEnterMarks={canEnterMarks}
        onClose={() => setSelected(null)}
      />
    )}
  </div>;
}

function SubjectProgressCard({ subject, onClick }: { subject: SubjectProgress; onClick: () => void }) {
  const tone = subject.percent === 100 ? "success" : subject.percent > 0 ? "brand" : "warning";
  const teacherLabel = subject.teachers.length ? subject.teachers.join(", ") : "Teacher unassigned";
  return <button type="button" onClick={onClick} aria-label={`View ${subject.name} attendees`} className="w-64 shrink-0 rounded-lg border bg-background p-3 text-left shadow-xs transition-colors hover:border-primary/50 hover:bg-muted/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0"><p className="truncate font-semibold" title={subject.name}>{subject.name}</p><p className="mt-0.5 text-xs text-muted-foreground">{subject.code} · {sectionCount(subject.sections)}</p></div>
      <StatusBadge tone={tone}>{subject.percent}%</StatusBadge>
    </div>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", subject.percent === 100 ? "bg-emerald-500" : subject.percent > 0 ? "bg-blue-600" : "bg-amber-500")} style={{ width: `${subject.percent}%` }} /></div>
    <div className="mt-3 flex items-center justify-between text-xs"><span className="text-muted-foreground">Entered</span><span className="font-semibold tabular-nums">{subject.entered} / {subject.total}</span></div>
    <p className={cn("mt-2 truncate text-xs", subject.unassigned ? "text-amber-700" : "text-muted-foreground")} title={teacherLabel}>{teacherLabel}{subject.unassigned > 0 && subject.teachers.length > 0 ? ` · ${subject.unassigned} unassigned` : ""}</p>
  </button>;
}
