import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { StatusBadge } from "@/components/StatusBadge";
import { IconSend } from "@tabler/icons-react";
import { smsParts } from "../meta";
import type { NoticeChannel, NoticeType } from "../type";

type SendConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  institutes: string[];
  type: NoticeType;
  channels: NoticeChannel[];
  message: string;
  onSend: () => void;
  sending?: boolean;
};

const channelText = (channels: NoticeChannel[]) =>
  channels
    .map((channel) => (channel === "sms" ? "SMS" : "email"))
    .join(" and ");

// Figma 04.04 · "Send to N institutes" → confirm.
export function SendConfirmDialog({
  open,
  onOpenChange,
  institutes,
  type,
  channels,
  message,
  onSend,
  sending = false,
}: SendConfirmDialogProps) {
  const noun = type === "urgent" ? "urgent notice" : "payment reminder";
  const count = institutes.length;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconSend}
      title={`Send ${noun} to ${count} institute${count === 1 ? "" : "s"}?`}
      description={`Principals and admins get it by ${channelText(channels)}. It’s saved in each institute’s activity log.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Back to edit
          </Button>
          <Button size="lg" onClick={onSend} disabled={sending}>
            <IconSend />
            Send now
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-2">
          <span className="text-sm font-semibold">Going to</span>
          <ul className="flex flex-wrap gap-2">
            {institutes.map((name) => (
              <li key={name}>
                <StatusBadge className="rounded-md px-2.5 py-1 text-sm font-medium">
                  {name}
                </StatusBadge>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-semibold">
            {channels.includes("sms") ? "SMS preview" : "Message"}
          </span>
          <p className="bg-muted/60 rounded-lg p-4 text-sm leading-relaxed">
            {message}
          </p>
          <p className="text-muted-foreground text-xs">
            {message.length} characters
            {channels.includes("sms") &&
              ` · SMS uses ${smsParts(message.length)} part(s)`}
          </p>
        </div>
      </div>
    </DialogShell>
  );
}
