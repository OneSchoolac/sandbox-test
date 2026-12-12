import { usePublishClassResults, usePublishResults } from "@/api/hooks/useAssessments";
import { isApiError } from "@/api/services/identityService";
import type { ExamClass, ExamDetail, MessageChannel, PublishBlocked, PublishNotify } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { DialogShell } from "@/components/DialogShell";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { formatDate } from "@/pages/Academic/shared/utils";
import { IconSend, IconTable } from "@tabler/icons-react";
import { useState } from "react";
import { TabulationSheet } from "./TabulationSheet";

type Blocked = PublishBlocked & { error: string };
type Target = { classLevelId: string | null; label: string };

const classState = (item: ExamClass) => {
  if (item.published_at) return { tone: "success" as const, label: `Published ${formatDate(item.published_at)}` };
  if (!item.result) return { tone: "neutral" as const, label: "Marks entry not open" };
  if (item.result.ready) return { tone: "brand" as const, label: "Ready to publish" };
  if (item.result.unsubmitted_required && !item.result.pending_required) return { tone: "warning" as const, label: `${item.result.unsubmitted_required} not submitted` };
  return { tone: "warning" as const, label: `${item.result.pending_required} marks missing` };
};

/** Owner decisions 2026-12-12: each class publishes on its own; admins see
 * every candidate's marks (the marks sheet) before and after publishing. */
export function ClassResultsPanel({ exam, onBlocked }: { exam: ExamDetail; onBlocked: (blocked: Blocked) => void }) {
  const { can } = useAuth();
  const canPublish = can("results:publish");
  const [sheetClassId, setSheetClassId] = useState<string | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const open = exam.status === "marks_entry" || exam.status === "published";
  const unpublishedReady = exam.classes.filter((item) => !item.published_at && item.result?.ready);
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold">Results by class</h2>
          <p className="text-muted-foreground mt-1 text-sm">Publish a class as soon as its papers are submitted; other classes don't have to wait. Open the marks sheet to see every candidate's marks.</p>
        </div>
        {canPublish && exam.status === "marks_entry" && unpublishedReady.length > 1 && (
          <Button variant="outline" onClick={() => setTarget({ classLevelId: null, label: "all remaining classes" })}><IconSend />Publish all remaining</Button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
            <tr>{["Class", "Marks entered", "Status", ""].map((label) => <th key={label} className="px-5 py-3 font-semibold uppercase">{label}</th>)}</tr>
          </thead>
          <tbody>
            {exam.classes.map((item) => {
              const state = classState(item);
              return (
                <tr key={item.class_level_id} className="border-t">
                  <td className="px-5 py-4"><p className="font-semibold">{item.class_level_name}</p><p className="text-muted-foreground text-xs">{item.sections.length} section{item.sections.length === 1 ? "" : "s"}</p></td>
                  <td className="px-5 py-4">{item.result ? <div className="grid w-48 gap-1.5"><ProgressBar size="sm" value={item.result.percent} label={`${item.class_level_name} marks entered`} /><span className="text-muted-foreground text-xs tabular-nums">{item.result.entered} of {item.result.total} · {item.result.percent}%</span></div> : <span className="text-muted-foreground">—</span>}</td>
                  <td className="px-5 py-4"><StatusBadge tone={state.tone} dot>{state.label}</StatusBadge></td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" disabled={!open} onClick={() => setSheetClassId(item.class_level_id)}><IconTable />Marks sheet</Button>
                      {canPublish && exam.status === "marks_entry" && !item.published_at && (
                        <Button size="sm" disabled={!item.result?.ready} title={item.result?.ready ? undefined : "Every required mark must be entered and every paper submitted"} onClick={() => setTarget({ classLevelId: item.class_level_id, label: item.class_level_name })}>Publish</Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sheetClassId && <TabulationSheet exam={exam} classLevelId={sheetClassId} onClose={() => setSheetClassId(null)} />}
      {target && <PublishDialog key={target.classLevelId ?? "all"} exam={exam} target={target} onClose={() => setTarget(null)} onBlocked={onBlocked} />}
    </section>
  );
}

const CHANNELS: { value: MessageChannel; label: string }[] = [
  { value: "sms", label: "SMS" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

function PublishDialog({ exam, target, onClose, onBlocked }: { exam: ExamDetail; target: Target; onClose: () => void; onBlocked: (blocked: Blocked) => void }) {
  const [notify, setNotify] = useState(true);
  const [channels, setChannels] = useState<MessageChannel[]>(["sms"]);
  const [language, setLanguage] = useState<PublishNotify["language"]>("bn");
  const publishClass = usePublishClassResults();
  const publishAll = usePublishResults();
  const pending = publishClass.isPending || publishAll.isPending;
  const toggle = (channel: MessageChannel) => setChannels((current) => current.includes(channel) ? current.filter((c) => c !== channel) : [...current, channel]);
  const submit = () => {
    const body: PublishNotify = { notify, channels, language };
    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => {
        if (isApiError(error) && (error.error === "papers_not_submitted" || error.error === "marks_incomplete")) {
          onClose();
          onBlocked({ ...(error.details as PublishBlocked), error: error.error });
        }
      },
    };
    if (target.classLevelId) publishClass.mutate({ id: exam.id, classLevelId: target.classLevelId, notify: body }, options);
    else publishAll.mutate({ id: exam.id, notify: body }, options);
  };
  return (
    <DialogShell open onOpenChange={(next) => !next && !pending && onClose()} icon={IconSend} title={`Publish ${exam.name} · ${target.label}`}
      description="Students and guardians of this class can see the result as soon as you publish. Marks lock; a teacher needs you to reopen a paper to change them."
      footer={<><Button variant="outline" disabled={pending} onClick={onClose}>Cancel</Button><Button disabled={pending || (notify && channels.length === 0)} onClick={submit}>Publish</Button></>}>
      <div className="grid gap-4">
        <label className="flex items-start gap-3 text-sm">
          <Checkbox checked={notify} onCheckedChange={(checked: boolean | "indeterminate") => setNotify(checked === true)} />
          <span><span className="font-medium">Send each guardian the result</span><span className="text-muted-foreground block text-xs">One message per student with their total and subjects passed. SMS and WhatsApp count against your yearly SMS quota.</span></span>
        </label>
        {notify && (
          <div className="grid gap-3 pl-7">
            <div className="flex flex-wrap gap-2">{CHANNELS.map((channel) => <label key={channel.value} className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"><Checkbox checked={channels.includes(channel.value)} onCheckedChange={() => toggle(channel.value)} />{channel.label}</label>)}</div>
            <div className="flex rounded-lg bg-muted p-1 text-sm font-semibold w-fit">{(["bn", "en"] as const).map((value) => <button type="button" key={value} onClick={() => setLanguage(value)} className={value === language ? "bg-background rounded-md px-3 py-1.5 shadow-xs" : "text-muted-foreground rounded-md px-3 py-1.5"}>{value === "bn" ? "বাংলা" : "English"}</button>)}</div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
