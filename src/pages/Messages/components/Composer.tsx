import { useExams } from "@/api/hooks/useAssessments";
import { useMessageOptions, useMessagePreview, useSendMessage } from "@/api/hooks/useMessages";
import { errorMessage } from "@/api/errors";
import { listStudents, type ApiStudentRow } from "@/api/services/schoolService";
import type { AudienceType, MessageChannel, MessageInput, MessageOptions, MessagePreview, MessageRecipients, MessageTemplateId } from "@/api/services/messagesService";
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
import { formatCount } from "@/i18n/format";
import { IconAlertTriangle, IconSend, IconX } from "@tabler/icons-react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { countSms, type SmsCount } from "@/lib/sms";
import { useTranslation } from "react-i18next";
import { channelLabel, TOKENS } from "../utils";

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
  const { t } = useTranslation("messages");
  const options = useMessageOptions();
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">{t("composer.title")}</SheetTitle>
          <SheetDescription>{t("composer.description")}</SheetDescription>
        </SheetHeader>
        <QueryState query={options} label={t("composer.loadLabel")} loadingClassName="m-6 h-96">
          {options.data && <ComposerForm options={options.data} preset={preset} onClose={onClose} />}
        </QueryState>
      </SheetContent>
    </Sheet>
  );
}

type Lang = "en" | "bn";
const LANGS: Lang[] = ["bn", "en"];

function ComposerForm({ options, preset, onClose }: { options: MessageOptions; preset: ComposerPreset; onClose: () => void }) {
  const { t } = useTranslation("messages");
  const templates = options.templates.filter((t) => t.id !== "result_published" || preset.examId);
  const initialTemplate = templates.find((t) => t.id === preset.template) ?? templates[0];
  const [template, setTemplate] = useState<MessageTemplateId>(initialTemplate.id);
  const [language, setLanguage] = useState<Lang>("bn");
  // One text per language; each recipient gets the one in their language.
  const [bodies, setBodies] = useState<Record<Lang, string>>({ en: initialTemplate.en, bn: initialTemplate.bn });
  const body = bodies[language];
  const setBody = (update: (current: string) => string) =>
    setBodies((current) => ({ ...current, [language]: update(current[language]) }));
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
    const next = options.templates.find((item) => item.id === id);
    setTemplate(id);
    if (next) setBodies({ en: next.en, bn: next.bn });
  };
  const changeAudience = (type: AudienceType) => { setAudienceType(type); setPicked([]); setExcluded(new Set()); };
  // Picking sections sends to every student in them unless some are unticked below.
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const sectionIds = audienceType === "sections" ? picked.map((item) => item.id) : [];
  const rosters = useQueries({
    queries: sectionIds.map((id) => ({
      queryKey: ["messages", "section-roster", id],
      queryFn: () => listStudents({ class_section_id: id, status: "enrolled", page_size: 100 }),
      staleTime: 60_000,
    })),
  });
  const roster = rosters.flatMap((query) => query.data?.items ?? []);
  const rosterLoading = rosters.some((query) => query.isPending);
  const chosen = roster.filter((row) => !excluded.has(row.student.id));
  const narrowed = audienceType === "sections" && excluded.size > 0 && !rosterLoading;
  const togglePick = (item: Picked) =>
    setPicked((current) => current.some((p) => p.id === item.id) ? current.filter((p) => p.id !== item.id) : [...current, item]);

  const en = bodies.en.trim();
  const bn = bodies.bn.trim();
  const input: MessageInput | null = useMemo(() => {
    if ((!en && !bn) || !channels.length) return null;
    if (audienceType !== "school" && !picked.length) return null;
    if (narrowed && !chosen.length) return null;
    if (template === "result_published" && !examId) return null;
    return {
      // `body` is required: with only Bangla text, it carries the Bangla.
      template, recipients, channels, body: en || bn, body_bn: en ? bn || null : null, subject: subject.trim() || null, exam_id: needsExam && examId ? examId : null,
      audience: narrowed
        ? { type: "students", ids: chosen.map((row) => row.student.id), labels: chosen.map((row) => studentName(row)) }
        : { type: audienceType, ids: audienceType === "school" ? [] : picked.map((p) => p.id), labels: audienceType === "school" ? [] : picked.map((p) => p.label) },
    };
    // `chosen` is derived from `roster` + `excluded`; key on those ids only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audienceType, bn, channels, en, examId, needsExam, picked, recipients, subject, template, narrowed, chosen.map((row) => row.student.id).join(",")]);
  const preview = useMessagePreview(useDebounced(input, 500));
  const paid = channels.includes("sms") || channels.includes("whatsapp");
  const audienceTypes: { value: AudienceType; label: string }[] = [
    ...(options.school_wide ? (["school", "class_levels"] as const).map((value) => ({ value, label: t(`composer.audience.${value}`) })) : []),
    ...(["sections", "students"] as const).map((value) => ({ value, label: t(`composer.audience.${value}`) })),
  ];
  const p = preview.data;
  const canSend = !!input && !!p && p.recipients > 0 && !preview.isFetching && !send.isPending;

  return (
    <>
      <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 py-5">
        <Section title={t("composer.template")} hint={t("composer.templateHint")}>
          <ChipGroup type="single" aria-label={t("composer.template")} value={template} onValueChange={pickTemplate} options={templates.map((item) => ({ value: item.id, label: t(`composer.templates.${item.id}`) }))} />
        </Section>

        {needsExam && (
          <Section title={t("composer.exam")}>
            <select className="bg-background h-10 rounded-md border px-3 text-sm" value={examId} onChange={(event) => setExamId(event.target.value)}>
              <option value="">{t("composer.chooseExam")}</option>
              {(exams.data?.items ?? []).filter((e) => e.status !== "cancelled" && e.status !== "draft").map((e) => <option key={e.id} value={e.id}>{e.name} · {e.academic_year_name}</option>)}
            </select>
          </Section>
        )}

        <Section title={t("composer.who")} hint={options.school_wide ? undefined : t("composer.whoHintTeacher")}>
          <ChipGroup type="single" aria-label={t("composer.who")} value={audienceType} onValueChange={changeAudience} options={audienceTypes} />
          {audienceType === "class_levels" && (
            <div className="flex flex-wrap gap-1.5">{levelChoices.map((lv) => { const on = picked.some((x) => x.id === lv.id); const students = lv.sections.reduce((sum, s) => sum + s.student_count, 0); return <button type="button" key={lv.id} onClick={() => togglePick({ id: lv.id, label: lv.name })} className={cn("rounded-full border px-3 py-1.5 text-sm font-semibold", on ? "border-ring/40 bg-ring/10 text-ring" : "text-foreground/80")}>{lv.name} <span className="text-muted-foreground font-normal">· {students}</span></button>; })}</div>
          )}
          {audienceType === "sections" && (
            <div className="grid gap-2">{levelChoices.map((lv) => (
              <div key={lv.id} className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground w-24 shrink-0 text-xs font-semibold">{lv.name}</span>
                {lv.sections.map((s) => { const on = picked.some((x) => x.id === s.id); return <button type="button" key={s.id} onClick={() => togglePick({ id: s.id, label: s.label })} className={cn("rounded-full border px-3 py-1 text-sm font-semibold", on ? "border-ring/40 bg-ring/10 text-ring" : "text-foreground/80")}>{lv.uses_sections ? s.name : t("composer.allSections")} <span className="text-muted-foreground font-normal">· {s.student_count}</span></button>; })}
              </div>
            ))}{levelChoices.length === 0 && <p className="text-muted-foreground text-sm">{t("composer.noSections")}</p>}</div>
          )}
          {audienceType === "students" && <StudentPicker picked={picked} onToggle={togglePick} />}
          {audienceType !== "school" && audienceType !== "students" && picked.length > 0 && <p className="text-muted-foreground text-xs">{t("composer.selected", { count: picked.length })}</p>}
          {audienceType === "sections" && picked.length > 0 && (
            <SectionRoster
              rows={roster}
              loading={rosterLoading}
              excluded={excluded}
              onChange={setExcluded}
            />
          )}
        </Section>

        <div className="grid gap-6 md:grid-cols-2">
          <Section title={t("composer.sendTo")}>
            <ChipGroup type="single" aria-label={t("composer.sendTo")} value={recipients} onValueChange={setRecipients} options={(["guardians", "students", "both"] as MessageRecipients[]).map((value) => ({ value, label: t(`composer.recipients.${value}`) }))} />
          </Section>
          <Section title={t("composer.channels")} hint={options.channels.includes("whatsapp") ? undefined : t("composer.noWhatsapp")}>
            <ChipGroup type="multiple" aria-label={t("composer.channels")} value={channels} onValueChange={setChannels} options={options.channels.map((value) => ({ value, label: channelLabel[value] }))} />
          </Section>
        </div>

        <Section title={t("composer.message")} hint={t("composer.messageHint")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">{TOKENS.filter((item) => item.token !== "{exam}" || needsExam).map((item) => <button type="button" key={item.token} onClick={() => setBody((current) => `${current}${current.endsWith(" ") || !current ? "" : " "}${item.token}`)} className="bg-muted hover:bg-accent rounded-md px-2 py-1 font-mono text-xs" title={t("composer.insert", { label: t(`composer.tokens.${item.token}`) })}>{item.token}</button>)}</div>
            <div role="tablist" aria-label={t("composer.message")} className="bg-muted flex shrink-0 rounded-lg p-1 text-xs font-semibold">{LANGS.map((value) => <button type="button" role="tab" aria-selected={value === language} key={value} onClick={() => setLanguage(value)} className={cn("rounded-md px-2.5 py-1", value === language ? "bg-background shadow-xs" : "text-muted-foreground")}>{value === "bn" ? "বাংলা" : "English"}{!bodies[value].trim() && " ·"}</button>)}</div>
          </div>
          {channels.includes("email") && <Input placeholder={t("composer.subject")} maxLength={200} value={subject} onChange={(event) => setSubject(event.target.value)} />}
          <Textarea lang={language} aria-label={t("composer.textFor", { language: t(`languages.${language}`) })} className="min-h-32" maxLength={1000} value={body} onChange={(event) => setBodies((current) => ({ ...current, [language]: event.target.value }))} />
          {!body.trim() ? <p className="text-muted-foreground text-xs">{t("composer.emptyText")}</p>
            : paid && <LiveCount count={countSms(body)} readers={preview.data?.sms.by_locale[language]?.recipients} />}
        </Section>

        <section className="bg-muted/40 grid gap-3 rounded-xl border p-4 text-sm">
          <h3 className="font-semibold">{t("composer.before")}</h3>
          {!input ? <p className="text-muted-foreground">{t("composer.beforeEmpty")}</p>
            : preview.isError ? <p className="text-destructive">{errorMessage(preview.error)}</p>
            : !p ? <p className="text-muted-foreground">{t("composer.checking")}</p>
            : (
              <>
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                  <span>{t("composer.students", { count: p.students })}</span>
                  <span>{t("composer.messages", { count: p.recipients })}{Object.entries(p.by_channel).length > 0 && ` (${Object.entries(p.by_channel).map(([c, n]) => `${formatCount(n)} ${channelLabel[c as MessageChannel]}`).join(", ")})`}</span>
                  {p.unreachable > 0 && <span className={toneTextClass.warning}>{t(recipients === "students" ? "composer.unreachable" : "composer.unreachableGuardian", { count: p.unreachable })}</span>}
                  {p.no_result > 0 && <span>{t("composer.noResult", { count: p.no_result })}</span>}
                </div>
                {paid && (
                  <div className="grid gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{p.quota_left !== null ? t("composer.smsTotalQuota", { count: p.sms.total, left: p.quota_left }) : t("composer.smsTotal", { count: p.sms.total })}</span>
                      {!p.quota_ok && <StatusBadge tone="danger"><IconAlertTriangle className="size-3.5" />{t("composer.notEnough")}</StatusBadge>}
                    </div>
                    {Object.keys(p.sms.by_locale).length > 1 && (
                      <ul className="text-muted-foreground text-xs">
                        {LANGS.map((lang) => {
                          const row = p.sms.by_locale[lang];
                          return row ? <li key={lang}>{t("composer.byLanguage", { language: t(`languages.${lang}`), count: row.segments, recipients: t("composer.count.readers", { count: row.recipients }) })}</li> : null;
                        })}
                      </ul>
                    )}
                  </div>
                )}
                {p.disabled_channels.length > 0 && <p className={toneTextClass.warning}>{t("composer.notSetUp", { channels: p.disabled_channels.map((c) => channelLabel[c]).join(", ") })}</p>}
                <SamplePreview preview={p} language={language} />
              </>
            )}
        </section>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
        <Button variant="outline" disabled={send.isPending} onClick={onClose}>{t("composer.cancel")}</Button>
        <Button disabled={!canSend} onClick={() => input && send.mutate(input, { onSuccess: onClose })}><IconSend />{p ? t("composer.sendCount", { count: p.recipients }) : t("composer.send")}</Button>
      </SheetFooter>
    </>
  );
}

const studentName = (row: ApiStudentRow) =>
  [row.student.given_name, row.student.family_name].filter(Boolean).join(" ");

/** The first message in the language being edited, so the English tab shows English. */
function SamplePreview({ preview, language }: { preview: MessagePreview; language: Lang }) {
  const { t } = useTranslation("messages");
  const samples = preview.samples;
  // Older API without per-language samples: fall back to the first message.
  const own = samples ? samples[language] : preview.sample;
  const other: Lang = language === "en" ? "bn" : "en";
  const fallback = samples?.[other];
  if (!own && !fallback) return null;
  const languageName = t(`languages.${language}`);
  return (
    <div className="bg-background grid gap-1 rounded-lg border p-3">
      <p className="text-muted-foreground text-xs">
        {!samples ? t("composer.first") : t("composer.firstIn", { language: own ? languageName : t(`languages.${other}`) })}
      </p>
      {!own && (
        <p className={cn("text-xs", toneTextClass.warning)}>
          {t("composer.noReaders", { language: languageName, other: t(`languages.${other}`) })}
        </p>
      )}
      <p className="whitespace-pre-wrap" lang={samples ? (own ? language : other) : undefined}>{own ?? fallback}</p>
    </div>
  );
}

/** Students of the picked sections; untick to leave someone out. */
function SectionRoster({ rows, loading, excluded, onChange }: {
  rows: ApiStudentRow[];
  loading: boolean;
  excluded: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const { t } = useTranslation("messages");
  const [open, setOpen] = useState(false);
  const total = rows.length;
  const chosen = rows.filter((row) => !excluded.has(row.student.id)).length;
  const toggle = (id: string) => {
    const next = new Set(excluded);
    if (next.has(id)) next.delete(id); else next.add(id);
    onChange(next);
  };
  return (
    <div className="grid gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          {loading ? t("composer.roster.loading")
            : excluded.size ? t("composer.roster.some", { count: chosen, total })
            : t("composer.roster.all", { count: total })}
        </span>
        <div className="flex gap-1">
          {excluded.size > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(new Set())}>{t("composer.roster.everyone")}</Button>
          )}
          <Button type="button" variant="outline" size="sm" aria-expanded={open} disabled={loading || !total} onClick={() => setOpen(!open)}>
            {open ? t("composer.roster.hide") : t("composer.roster.choose")}
          </Button>
        </div>
      </div>
      {open && (
        <>
          <div className="flex gap-3 text-xs">
            <button type="button" className="text-ring font-semibold hover:underline" onClick={() => onChange(new Set())}>{t("composer.roster.selectAll")}</button>
            <button type="button" className="text-ring font-semibold hover:underline" onClick={() => onChange(new Set(rows.map((row) => row.student.id)))}>{t("composer.roster.clear")}</button>
          </div>
          <ul className="grid max-h-64 gap-0.5 overflow-y-auto sm:grid-cols-2">
            {rows.map((row) => {
              const id = row.student.id;
              return (
                <li key={id}>
                  <label className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm">
                    <input type="checkbox" className="accent-ring size-4" checked={!excluded.has(id)} onChange={() => toggle(id)} />
                    <span className="min-w-0 truncate">{studentName(row)}</span>
                    <span className="text-muted-foreground ml-auto shrink-0 text-xs">
                      {row.enrollment?.roll_number != null ? t("composer.roster.roll", { roll: row.enrollment.roll_number }) : row.student.admission_number}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function StudentPicker({ picked, onToggle }: { picked: Picked[]; onToggle: (item: Picked) => void }) {
  const { t } = useTranslation("messages");
  const [q, setQ] = useState("");
  const term = useDebounced(q.trim(), 300);
  const search = useQuery({
    queryKey: ["messages", "student-search", term],
    queryFn: () => listStudents({ q: term, status: "enrolled", page_size: 8 }),
    enabled: term.length >= 2,
  });
  return (
    <div className="grid gap-2">
      {picked.length > 0 && <div className="flex flex-wrap gap-1.5">{picked.map((p) => <span key={p.id} className="border-ring/40 bg-ring/10 text-ring flex items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-sm font-semibold">{p.label}<button type="button" onClick={() => onToggle(p)} className="hover:bg-ring/20 rounded-full p-0.5"><IconX className="size-3.5" /><span className="sr-only">{t("composer.remove", { label: p.label })}</span></button></span>)}</div>}
      <Input placeholder={t("composer.searchStudents")} value={q} onChange={(event) => setQ(event.target.value)} />
      {term.length >= 2 && (
        <ul className="divide-y rounded-lg border text-sm">
          {(search.data?.items ?? []).map((row) => {
            const name = [row.student.given_name, row.student.family_name].filter(Boolean).join(" ");
            const on = picked.some((p) => p.id === row.student.id);
            return <li key={row.student.id}><button type="button" onClick={() => onToggle({ id: row.student.id, label: name })} className={cn("hover:bg-accent flex w-full items-center justify-between px-3 py-2 text-left", on && "font-semibold")}><span>{name}<span className="text-muted-foreground ml-2 text-xs">{row.student.admission_number}</span></span>{on && <span className="text-ring text-xs">{t("composer.added")}</span>}</button></li>;
          })}
          {search.isSuccess && search.data.items.length === 0 && <li className="text-muted-foreground px-3 py-2">{t("composer.noStudents")}</li>}
          {search.isPending && <li className="text-muted-foreground px-3 py-2">{t("composer.searching")}</li>}
        </ul>
      )}
    </div>
  );
}

/** Live SMS count for the text being edited (i18n spec §Segment-count
 * notice): characters · encoding · SMS per recipient · SMS in total for this
 * language's readers. Warning tone, with the reason, past one SMS. */
function LiveCount({ count, readers }: { count: SmsCount; readers?: number }) {
  const { t } = useTranslation("messages");
  const over = count.segments > 1;
  const parts = [
    t("composer.count.characters", { count: count.characters }),
    t(`composer.count.${count.encoding}`),
    t("composer.count.perRecipient", { count: count.segments }),
    readers ? t("composer.count.total", { count: count.segments * readers, recipients: t("composer.count.readers", { count: readers }) }) : null,
  ].filter(Boolean);
  return (
    <div aria-live="polite" className={cn("grid gap-0.5 text-xs", over ? toneTextClass.warning : "text-muted-foreground")}>
      <p className="flex items-center gap-1.5">{over && <IconAlertTriangle className="size-3.5 shrink-0" />}{parts.join(" · ")}</p>
      {over && <p>{t(count.encoding === "unicode" ? "composer.count.overUnicode" : "composer.count.overGsm")}</p>}
    </div>
  );
}
