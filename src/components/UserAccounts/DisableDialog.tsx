import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconPower } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { setAccountStatus } from "./store";
import type { UserAccount } from "./type";

type DisableDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiBase: string;
  account: UserAccount;
  instituteName: string;
  /** Active admins at the institute; disabling the last one is refused (409 last_admin). */
  activeAdmins: number;
};

// Figma A12.03. The copy never guesses pronouns.
export function DisableDialog({
  open,
  onOpenChange,
  apiBase,
  account,
  instituteName,
  activeAdmins,
}: DisableDialogProps) {
  const [error, setError] = useState<string>();

  const lastAdminCopy =
    "You're the last active admin. Add another admin first.";

  const disable = async () => {
    // Quick check for the obvious case; the API enforces it (409 last_admin).
    if (
      account.role === "admin" &&
      account.status === "active" &&
      activeAdmins <= 1
    ) {
      setError(lastAdminCopy);
      return;
    }
    try {
      await setAccountStatus(apiBase, account.id, "disabled");
      toast.success(`${account.name}'s account is disabled`);
      onOpenChange(false);
    } catch (err) {
      setError(
        isApiError(err) && err.error === "last_admin"
          ? lastAdminCopy
          : isApiError(err) && err.error === "forbidden"
            ? "You can't disable your own account."
            : "Couldn't disable the account. Try again."
      );
    }
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconPower}
      iconTone="danger"
      title={`Disable ${account.name}'s account?`}
      description={`${account.name} is signed out now and can't sign in. Marks, notes and history stay. You can enable the account again any time.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button variant="destructive" size="lg" onClick={disable}>
            Disable account
          </Button>
        </>
      }
    >
      {(account.shared || error) && (
        <div className="flex flex-col gap-3 text-sm">
          {account.shared && (
            <p className="text-muted-foreground">
              This only affects {instituteName}. Other schools they belong to
              aren't changed.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="text-destructive bg-destructive/10 rounded-md p-3"
            >
              {error}
            </p>
          )}
        </div>
      )}
    </DialogShell>
  );
}
