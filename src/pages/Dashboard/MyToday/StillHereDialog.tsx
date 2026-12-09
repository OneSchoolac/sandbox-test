import { IconHandStop } from "@tabler/icons-react";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";

/** Asked after a stretch without input; live updates stay paused until Continue. */
export function StillHereDialog({
  open,
  onContinue,
  onDismiss,
}: {
  open: boolean;
  onContinue: () => void;
  onDismiss: () => void;
}) {
  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!next) onDismiss();
      }}
      icon={IconHandStop}
      iconTone="brand"
      size="sm"
      title="Still here?"
      description="We paused live updates on this page to save data. Continue to keep today's classes up to date."
      footer={
        <>
          <Button variant="outline" onClick={onDismiss}>
            Keep paused
          </Button>
          <Button onClick={onContinue}>Continue</Button>
        </>
      }
    />
  );
}
