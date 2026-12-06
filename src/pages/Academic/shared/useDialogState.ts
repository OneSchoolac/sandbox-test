import { useCallback, useState } from "react";

/**
 * One overlay at a time: the last one stays mounted while it animates out, and
 * `session` changes on every open so forms start fresh (pass it as `key`).
 */
export function useDialogState<T>() {
  const [dialog, setDialog] = useState<T | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);

  const openDialog = useCallback((next: T) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  }, []);

  return {
    dialog,
    session,
    openDialog,
    shared: { open, onOpenChange: setOpen },
  };
}

export type DialogState<T> = ReturnType<typeof useDialogState<T>>;
