import { createContext, useContext } from "react";

/** Props every institute dialog receives from <InstituteDialogs>. */
export type DialogStateProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export type NoticeType = "reminder" | "urgent" | "general";

/** The list filters, so Export can download "only what's on screen". */
export type ExportFilters = {
  q?: string;
  status?: string;
  division?: string;
  plan?: string;
};

export type InstituteDialog =
  | { kind: "edit" | "reset" | "plan" | "turnOff"; instituteId: string }
  | { kind: "notice"; instituteId: string; noticeType?: NoticeType }
  | { kind: "add" }
  | {
      kind: "export";
      visibleCount: number;
      totalCount: number;
      filters: ExportFilters;
    };

export type InstituteDialogsValue = {
  openDialog: (dialog: InstituteDialog) => void;
  /** ON turns on directly; OFF always asks for a reason first (01.14). */
  setSubscription: (instituteId: string, on: boolean) => void;
};

export const InstituteDialogsContext =
  createContext<InstituteDialogsValue | null>(null);

export function useInstituteDialogs() {
  const value = useContext(InstituteDialogsContext);
  if (!value) {
    throw new Error(
      "useInstituteDialogs must be used inside <InstituteDialogs>"
    );
  }
  return value;
}
