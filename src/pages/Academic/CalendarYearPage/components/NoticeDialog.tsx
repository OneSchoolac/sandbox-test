import { IconSpeakerphone } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useDraftNotice, useNoticePreview } from "@/api/hooks/useCalendar";
import type { ApiRevision } from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";

type NoticeDialogProps = {
  yearId: string;
  revision: ApiRevision;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Pre-written notice for families about a publish or an amendment. It is saved
 * as a draft in Notices; nothing is sent until the Admin publishes it there.
 */
export function NoticeDialog({ yearId, revision, open, onOpenChange }: NoticeDialogProps) {
  const navigate = useNavigate();
  const preview = useNoticePreview(yearId, revision.number);
  const draft = useDraftNotice(yearId, {
    onSuccess: () => {
      onOpenChange(false);
      navigate({ to: "/notices" });
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconSpeakerphone}
      title="Notice for families"
      description="Saved as a draft in Notices. Edit it there and publish when ready."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={!preview.data || draft.isPending}
            onClick={() => draft.mutate(revision.number)}
          >
            {draft.isPending ? "Saving…" : "Save as draft notice"}
          </Button>
        </>
      }
    >
      <QueryState query={preview} label="the notice" loadingClassName="h-40">
        {preview.data && (
          <article className="bg-muted/40 rounded-lg border p-4 text-sm">
            <h3 className="mb-2 text-base font-semibold">{preview.data.title}</h3>
            <p className="whitespace-pre-line">{preview.data.body}</p>
          </article>
        )}
      </QueryState>
    </DialogShell>
  );
}
