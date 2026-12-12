import { useExams } from "@/api/hooks/useAssessments";
import { useMessageOptions, useMessagePreview, useSendMessage } from "@/api/hooks/useMessages";
import { errorMessage } from "@/api/errors";
import { listStudents } from "@/api/services/schoolService";
import type { AudienceType, MessageChannel, MessageInput, MessageOptions, MessageRecipients, MessageTemplateId } from "@/api/services/messagesService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Textarea } from "@/components/common/Textarea";
import { ChipGroup } from "@/components/ChipGroup";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconAlertTriangle, IconSend, IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { channelLabel, recipientsLabel, smsParts, TOKENS } from "../utils";

export type ComposerPreset = { template?: MessageTemplateId; examId?: string; classLevelIds?: string[] };

type Picked = { id: string; label: string };

function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-2.5">
      <div><h3 className="text-sm font-semibold">{title}</h3>{hint && <p className="text-muted-foreground text-xs">{hint}</p>}</div>
      {children}
    </section>
  );
}

/** Communication → Messages composer (owner decision 2026-12-12). */
export function Composer({ preset, onClose }: { preset: ComposerPreset; onClose: () => void }) {
  const options = useMessageOptions();
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">New message</SheetTitle>
          <SheetDescription>SMS, WhatsApp or email to guardians and students. Each student's message is filled in with their own name and class.</SheetDescription>
        </SheetHeader>
        <QueryState query={options} label="message options" loadingClassName="m-6 h-96">
          {options.data && <ComposerForm options={options.data} preset={preset} onClose={onClose} />}
        </QueryState>
      </SheetContent>
    </Sheet>
  );
}

function ComposerForm({ options, preset, onClose }: { options: MessageOptions; preset: ComposerPreset; onClose: () => void }) {
  const templates = options.templates.filter((t) => t.id !== "result_published" || preset.examId);
  const initialTemplate = templates.find((t) => t.id === preset.template) ?? templates[0];
  const [template, setTemplate] = useState<MessageTemplateId>(initialTemplate.id);
  const [language, setLanguage] = useState<"en" | "bn">("bn");
  const [body, setBody] = useState(initialTemplate.bn);
  const [subject, setSubject] = useState("");
  const [recipients, setRecipients] = useState<MessageRecipients>("guardians");
  const [channels, setChannels] = useState<MessageChannel[]>(options.channels.includes("sms") ? ["sms"] : options.channels.slice(0, 1));
  const levelChoices = options.class_levels;
  const presetLevels = levelChoices.filter((lv) => preset.classLevelIds?.includes(lv.id));
  const [audienceType, setAudienceType] = useState<AudienceType>(
    presetLevels.length && options.school_wide ? "class_levels" : "sections"
  );
  const [picked, setPicked] = useState<Picked[]>(
    presetLevels.length
      ? options.school_wide
        ? presetLevels.map((lv) => ({ id: lv.id, label: lv.name }))
        : presetLevels.flatMap((lv) => lv.sections.map((s) => ({ id: s.id, label: s.label })))
      : []
  );
  const [examId, setExamId] = useState(preset.examId ?? "");
  const needsExam = template === "exam_ahead" || template === "result_published";
  const exams = useExams({ page_size: 100 });
  const send = useSendMessage();

  const pickTemplate = (id: MessageTemplateId) => {
    const next = options.templates.find((t) => t.id === id);
    setTemplate(id);
    if (next) setBody(next[language]);
  };
  const pickLanguage = (value: "en" | "bn") => {
    setLanguage(value);
    const current = options.templates.find((t) => t.id === template);
    // Only swap text the sender hasn't edited.
    if (current && (body === current.en || body === current.bn)) setBody(current[value]);
  };
  const changeAudience = (type: AudienceType) => { setAudienceType(type); setPicked([]); };
  const togglePick = (item: Picked) =>
    setPicked((current) => current.some((p) => p.id === item.id) ? current.filter((p) => p.id !== item.id) : [...current, item]);

  const input: MessageInput | null = useMemo(() => {
    if (!body.trim() || !channels.length) return null;
    if (audienceType !== "school" && !picked.length) return null;
    if (template === "result_published" && !examId) return null;
    return {
      template, recipients, channels, body: body.trim(), subject: subject.trim() || null, exam_id: needsExam && examId ? examId : null,
      audience: { type: audienceType, ids: audienceType === "school" ? [] : picked.map((p) => p.id), labels: audienceType === "school" ? [] : picked.map((p) => p.label) },
    };
  }, [audienceType, body, channels, examId, needsExam, picked, recipients, subject, template]);
  const preview = useMessagePreview(useDebounced(input, 500));
  const count = smsParts(body);
  const audienceTypes: { value: AudienceType; label: string }[] = [
    ...(options.school_wide ? [{ value: "school" as const, label: "Whole school" }, { value: "class_levels" as const, label: "Classes" }] : []),
    { value: "sections", label: "Sections" },
    { value: "students", label: "Students" },
  ];
  const p = preview.data;
  const canSend = !!input && !!p && p.recipients > 0 && !preview.isFetching && !send.isPending;

  return (
    <>
      <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 py-5">
        <Section title="Template" hint="Starting text you can edit. Attendance, fees and leave aren't in OneSchool yet, so you send those by hand.">
          <ChipGroup type="single" aria-label="Template" value={template} onValueChange={pickTemplate} options={templates.map((t) => ({ value: t.id, label: t.label }))} />
        </Section>

        {needsExam && (
          <Section title="Exam">
            <select className="bg-background h-10 rounded-md border px-3 text-sm" value={examId} onChange={(event) => setExamId(event.target.value)}>
              <option value="">Choose an exam</option>
              {(exams.data?.items ?? []).filter((e) => e.status !== "cancelled" && e.status !== "draft").map((e) => <option key={e.id} value={e.id}>{e.name} · {e.academic_year_name}</option>)}
            </select>
          </Section>
        )}

        <Section title="Who gets it" hint={options.school_wide ? undefined : "You can message the sections you teach or lead."}>
          <ChipGroup type="single" aria-label="Audience" value={audienceType} onValueChange={changeAudience} options={audienceTypes} />
          {audienceType === "class_levels" && (
            <div className="flex flex-wrap gap-1.5">{levelChoices.map((lv) => { const on = picked.some((x) => x.id === lv.id); const students = lv.sections.reduce((sum, s) => sum + s.student_count, 0); return <button type="button" key={lv.id} onClick={() => togglePick({ id: lv.id, label: lv.name })} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", on ? "border-ring/40 bg-ring/10 text-ring" : "text-foreground/80")}>{lv.name} <span className="text-muted-foreground font-normal">· {students}</span></button>; })}</div>
          )}
          {audienceType === "sections" && (
            <div className="grid gap-2">{levelChoices.map((lv) => (
              <div key={lv.id} className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground w-24 shrink-0 text-xs font-semibold">{lv.name}</span>
                {lv.sections.map((s) => { const on = picked.some((x) => x.id === s.id); return <button type="button" key={s.id} onClick={() => togglePick({ id: s.id, label: s.label })} className={cn("rounded-full border px-3 py-1 text-sm font-semibold", on ? "border-ring/40 bg-ring/10 text-ring" : "text-foreground/80")}>{lv.uses_sections ? s.name : "All"} <span className="text-muted-foreground font-normal">· {s.student_count}</span></button>; })}
              </div>
            ))}{levelChoices.length === 0 && <p className="text-muted-foreground text-sm">No sections to message in the current academic year.</p>}</div>
          )}
          {audienceType === "students" && <StudentPicker picked={picked} onToggle={togglePick} />}
          {audienceType !== "school" && audienceType !== "students" && picked.length > 0 && <p className="text-muted-foreground text-xs">{picked.length} selected</p>}
        </Section>

        <div className="grid gap-6 md:grid-cols-2">
          <Section title="Send to">
            <ChipGroup type="single" aria-label="Recipients" value={recipients} onValueChange={setRecipients} options={(Object.keys(recipientsLabel) as MessageRecipients[]).map((value) => ({ value, label: recipientsLabel[value] }))} />
          </Section>
          <Section title="Channels" hint={options.channels.includes("whatsapp") ? undefined : "WhatsApp isn't set up for your school yet."}>
            <ChipGroup type="multiple" aria-label="Channels" value={channels} onValueChange={setChannels} options={options.channels.map((value) => ({ value, label: channelLabel[value] }))} />
          </Section>
        </div>

        <Section title="Message">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">{TOKENS.filter((t) => t.token !== "{exam}" || needsExam).map((t) => <button type="button" key={t.token} onClick={() => setBody((current) => `${current}${current.endsWith(" ") || !current ? "" : " "}${t.token}`)} className="bg-muted hover:bg-accent rounded-md px-2 py-1 font-mono text-xs" title={`Insert ${t.label}`}>{t.token}</button>)}</div>
            <div className="flex shrink-0 rounded-lg bg-muted p-1 text-xs font-semibold">{(["bn", "en"] as const).map((value) => <button type="button" key={value} onClick={() => pickLanguage(value)} className={cn("rounded-md px-2.5 py-1", value === language ? "bg-background shadow-xs" : "text-muted-foreground")}>{value === "bn" ? "বাংলা" : "English"}</button>)}</div>
          </div>
          {channels.includes("email") && <Input placeholder="Email subject (optional)" maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} />}
          <Textarea className="min-h-32" maxLength={1000} value={body} onChange={(event) => setBody(event.target.value)} />
          <p className="text-muted-foreground text-xs">{count.length} characters · about {count.parts} SMS part{count.parts === 1 ? "" : "s"} per student{count.unicode ? " (Bangla: 70 characters per part)" : ""}. Names make each message a little longer.</p>
        </Section>

        <section className="bg-muted/40 grid gap-3 rounded-xl border p-4 text-sm">
          <h3 className="font-semibold">Before you send</h3>
          {!input ? <p className="text-muted-foreground">Choose who gets it, a channel and the text to see who it reaches.</p>
            : preview.isError ? <p className="text-destructive">{errorMessage(preview.error)}</p>
            : !p ? <p className="text-muted-foreground">Checking…</p>
            : (
              <>
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <span><b>{p.students}</b> students</span>
                  <span><b>{p.recipients}</b> messages{Object.entries(p.by_channel).length > 0 && ` (${Object.entries(p.by_channel).map(([c, n]) => `${n} ${channelLabel[c as MessageChannel]}`).join(", ")})`}</span>
                  {p.unreachable > 0 && <span className={toneTextClass.warning}><b>{p.unreachable}</b> without a {recipients === "students" ? "" : "guardian "}phone/email</span>}
                  {p.no_result > 0 && <span><b>{p.no_result}</b> without a published result</span>}
                </div>
                {(channels.includes("sms") || channels.includes("whatsapp")) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Uses <b>{p.sms_parts}</b> SMS parts{p.quota_left !== null && <> of <b>{p.quota_left}</b> left this year</>}</span>
                    {!p.quota_ok && <StatusBadge tone="danger"><IconAlertTriangle className="size-3.5" />Not enough quota: SMS/WhatsApp will be skipped, email still goes</StatusBadge>}
                  </div>
                )}
                {p.disabled_channels.length > 0 && <p className={toneTextClass.warning}>{p.disabled_channels.map((c) => channelLabel[c]).join(", ")} isn't set up; those messages will be skipped.</p>}
                {p.sample && <div className="bg-background rounded-lg border p-3"><p className="text-muted-foreground mb-1 text-xs">First message</p><p className="whitespace-pre-wrap">{p.sample}</p></div>}
              </>
            )}
        </section>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
        <Button variant="outline" disabled={send.isPending} onClick={onClose}>Cancel</Button>
        <Button disabled={!canSend} onClick={() => input && send.mutate(input, { onSuccess: onClose })}><IconSend />Send{p ? ` ${p.recipients}` : ""}</Button>
      </SheetFooter>
    </>
  );
}

function StudentPicker({ picked, onToggle }: { picked: Picked[]; onToggle: (item: Picked) => void }) {
  const [q, setQ] = useState("");
  const term = useDebounced(q.trim(), 300);
  const search = useQuery({
    queryKey: ["messages", "student-search", term],
    queryFn: () => listStudents({ q: term, status: "enrolled", page_size: 8 }),
    enabled: term.length >= 2,
  });
  return (
    <div className="grid gap-2">
      {picked.length > 0 && <div className="flex flex-wrap gap-1.5">{picked.map((p) => <span key={p.id} className="border-ring/40 bg-ring/10 text-ring flex items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-sm font-semibold">{p.label}<button type="button" onClick={() => onToggle(p)} className="hover:bg-ring/20 rounded-full p-0.5"><IconX className="size-3.5" /><span className="sr-only">Remove {p.label}</span></button></span>)}</div>}
      <Input placeholder="Search by name or admission number" value={q} onChange={(event) => setQ(event.target.value)} />
      {term.length >= 2 && (
        <ul className="divide-y rounded-lg border text-sm">
          {(search.data?.items ?? []).map((row) => {
            const name = [row.student.given_name, row.student.family_name].filter(Boolean).join(" ");
            const on = picked.some((p) => p.id === row.student.id);
            return <li key={row.student.id}><button type="button" onClick={() => onToggle({ id: row.student.id, label: name })} className={cn("hover:bg-accent flex w-full items-center justify-between px-3 py-2 text-left", on && "font-semibold")}><span>{name}<span className="text-muted-foreground ml-2 text-xs">{row.student.admission_number}</span></span>{on && <span className="text-ring text-xs">Added</span>}</button></li>;
          })}
          {search.isSuccess && search.data.items.length === 0 && <li className="text-muted-foreground px-3 py-2">No students found</li>}
          {search.isPending && <li className="text-muted-foreground px-3 py-2">Searching…</li>}
        </ul>
      )}
    </div>
  );
}
