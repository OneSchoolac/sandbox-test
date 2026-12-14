import {
  usePublishClassResults,
  usePublishResults,
} from "@/api/hooks/useAssessments";
import { isApiError } from "@/api/services/identityService";
import type {
  ExamDetail,
  MessageChannel,
  PublishBlocked,
  PublishNotify,
} from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { DialogShell } from "@/components/DialogShell";
import { ChipGroup } from "@/components/ChipGroup";
import { StatusBadge } from "@/components/StatusBadge";
import { paperStatusLabel } from "@/pages/Academic/ExamsPage/paperStatus";
import { IconSend, IconX } from "@tabler/icons-react";
import { useState } from "react";

export type Blocked = PublishBlocked & { error: string };
export type PublishTarget = { classLevelId: string | null; label: string };
const CHANNELS: { value: MessageChannel; label: string }[] = [
  { value: "sms", label: "SMS" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "Email" },
];

export function PublishDialog({
  exam,
  target,
  onClose,
  onBlocked,
}: {
  exam: ExamDetail;
  target: PublishTarget;
  onClose: () => void;
  onBlocked: (blocked: Blocked) => void;
}) {
  const [notify, setNotify] = useState(true);
  const [channels, setChannels] = useState<MessageChannel[]>(["sms"]);
  const [language, setLanguage] = useState<PublishNotify["language"]>("bn");
  const publishClass = usePublishClassResults();
  const publishAll = usePublishResults();
  const pending = publishClass.isPending || publishAll.isPending;
  const submit = () => {
    const body: PublishNotify = { notify, channels, language };
    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => {
        if (
          isApiError(error) &&
          (error.error === "papers_not_submitted" ||
            error.error === "marks_incomplete")
        ) {
          onClose();
          onBlocked({
            ...(error.details as PublishBlocked),
            error: error.error,
          });
        }
      },
    };
    if (target.classLevelId)
      publishClass.mutate(
        { id: exam.id, classLevelId: target.classLevelId, notify: body },
        options
      );
    else publishAll.mutate({ id: exam.id, notify: body }, options);
  };
  return (
    <DialogShell
      open
      onOpenChange={(next) => !next && !pending && onClose()}
      icon={IconSend}
      title={`Publish ${exam.name} · ${target.label}`}
      description="Students and guardians see the result as soon as you publish. This can't be undone. Marks lock; to fix one later, reopen the paper and the result shows as Corrected."
      footer={
        <>
          <Button variant="outline" disabled={pending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={pending || (notify && channels.length === 0)}
            onClick={submit}
          >
            <IconSend />
            {pending ? "Publishing…" : `Publish ${target.label}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <label className="flex items-start gap-3 text-sm">
          <Checkbox
            checked={notify}
            onCheckedChange={(checked: boolean | "indeterminate") =>
              setNotify(checked === true)
            }
          />
          <span>
            <span className="font-medium">Send each guardian the result</span>
            <span className="text-muted-foreground block text-xs">
              One message per student with their total and subjects passed. SMS
              and WhatsApp count against your yearly SMS quota.
            </span>
          </span>
        </label>
        {notify && (
          <div className="grid gap-4 pl-7">
            <div className="grid gap-1.5">
              <span className="text-sm font-medium">Send by</span>
              <ChipGroup
                type="multiple"
                aria-label="Send by"
                value={channels}
                onValueChange={setChannels}
                options={CHANNELS}
              />
              {channels.length === 0 && (
                <span className="text-destructive text-xs">
                  Pick at least one, or untick the message.
                </span>
              )}
            </div>
            <div className="grid gap-1.5">
              <span className="text-sm font-medium">Language</span>
              <ChipGroup
                type="single"
                aria-label="Message language"
                value={language}
                onValueChange={setLanguage}
                options={[
                  { value: "bn", label: "বাংলা" },
                  { value: "en", label: "English" },
                ]}
              />
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}

export function PublishBlockedDialog({
  blocked,
  onClose,
}: {
  blocked: PublishBlocked & { error: string };
  onClose: () => void;
}) {
  return (
    <DialogShell
      open
      onOpenChange={(next) => !next && onClose()}
      icon={IconX}
      iconTone="warning"
      title="Results can't be published yet"
      description={
        blocked.error === "marks_incomplete"
          ? `${blocked.pending_entries} required marks are still missing.`
          : `${blocked.unsubmitted_papers} ${blocked.unsubmitted_papers === 1 ? "paper is" : "papers are"} not submitted by their teacher yet.`
      }
      footer={<Button onClick={onClose}>OK</Button>}
    >
      {blocked.papers.length > 0 && (
        <ul className="divide-y rounded-lg border text-sm">
          {blocked.papers.map((paper) => (
            <li
              key={paper.exam_subject_id}
              className="flex items-center gap-3 px-3 py-2"
            >
              <span className="flex-1">
                {paper.paper}
                <span className="text-muted-foreground">
                  {" "}
                  · {paper.teacher_name ?? "No teacher"}
                </span>
              </span>
              <StatusBadge tone={paperStatusLabel[paper.status].tone}>
                {paperStatusLabel[paper.status].label}
              </StatusBadge>
            </li>
          ))}
        </ul>
      )}
      {blocked.unsubmitted_papers > blocked.papers.length && (
        <p className="text-muted-foreground mt-2 text-xs">
          Showing the first {blocked.papers.length}.
        </p>
      )}
    </DialogShell>
  );
}
