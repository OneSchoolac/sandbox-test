import { useCallback, useMemo, useState } from "react";
import { useResumeInstitute } from "../store";
import { AddInstituteDialog } from "./AddInstituteDialog";
import { ChangePlanDialog } from "./ChangePlanDialog";
import {
  InstituteDialogsContext,
  type InstituteDialog,
  type InstituteDialogsValue,
} from "./context";
import { EditInfoDialog } from "./EditInfoDialog";
import { ExportDialog } from "./ExportDialog";
import { ResetPasswordDialog } from "./ResetPasswordDialog";
import { SendNoticeDialog } from "./SendNoticeDialog";
import { TurnOffDialog } from "./TurnOffDialog";

/**
 * Hosts every institute modal for a page. Children open them through
 * useInstituteDialogs(); the last dialog stays mounted while it animates out.
 */
export function InstituteDialogs({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<InstituteDialog | null>(null);
  const [open, setOpen] = useState(false);
  // Remount on every open so forms start from fresh values.
  const [session, setSession] = useState(0);

  const openDialog = useCallback((next: InstituteDialog) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  }, []);

  const resume = useResumeInstitute();
  const resumeInstitute = resume.mutate;

  const setSubscription = useCallback(
    (instituteId: string, on: boolean) => {
      if (!on) {
        openDialog({ kind: "turnOff", instituteId });
        return;
      }
      resumeInstitute(instituteId);
    },
    [openDialog, resumeInstitute]
  );

  const value = useMemo<InstituteDialogsValue>(
    () => ({ openDialog, setSubscription }),
    [openDialog, setSubscription]
  );

  const shared = { open, onOpenChange: setOpen };

  return (
    <InstituteDialogsContext.Provider value={value}>
      {children}
      {dialog?.kind === "edit" && (
        <EditInfoDialog
          key={session}
          {...shared}
          instituteId={dialog.instituteId}
        />
      )}
      {dialog?.kind === "notice" && (
        <SendNoticeDialog
          key={session}
          {...shared}
          instituteId={dialog.instituteId}
          initialType={dialog.noticeType}
        />
      )}
      {dialog?.kind === "reset" && (
        <ResetPasswordDialog
          key={session}
          {...shared}
          instituteId={dialog.instituteId}
        />
      )}
      {dialog?.kind === "plan" && (
        <ChangePlanDialog
          key={session}
          {...shared}
          instituteId={dialog.instituteId}
        />
      )}
      {dialog?.kind === "turnOff" && (
        <TurnOffDialog
          key={session}
          {...shared}
          instituteId={dialog.instituteId}
        />
      )}
      {dialog?.kind === "add" && (
        <AddInstituteDialog key={session} {...shared} />
      )}
      {dialog?.kind === "export" && (
        <ExportDialog
          key={session}
          {...shared}
          visibleCount={dialog.visibleCount}
          totalCount={dialog.totalCount}
          filters={dialog.filters}
        />
      )}
    </InstituteDialogsContext.Provider>
  );
}
