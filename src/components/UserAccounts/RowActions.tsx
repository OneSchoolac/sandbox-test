import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import {
  IconDots,
  IconEye,
  IconHistory,
  IconKey,
  IconLogout,
  IconPower,
  IconSend,
} from "@tabler/icons-react";
import { toast } from "react-toastify";
import { isApiError } from "@/api/services/identityService";
import { roleMeta } from "./type";
import { accountAction, setAccountStatus } from "./store";
import type { UserAccount } from "./type";

export type AccountDialogKind = "history" | "disable" | "viewAs";

type RowActionsProps = {
  apiBase: string;
  account: UserAccount;
  onOpen: (kind: AccountDialogKind, account: UserAccount) => void;
  /** Owner only, when the institute allows support access (docs/auth/08). */
  canViewAs: boolean;
};

// Figma A12.02 · row "⋯". Items depend on status (PRD identity/06 §Row actions).
// "Open teacher/student profile" waits for those profile pages.
export function RowActions({
  apiBase,
  account,
  onOpen,
}: RowActionsProps) {
  const { status } = account;
  // PRD-OPEN: students have no console yet, so "View as user" skips them.
  const viewable = false; // Enable after the server provides support sessions.

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <IconDots />
          <span className="sr-only">Actions for {account.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1.5">
        {status === "invited" && (
          <DropdownMenuItem
            className="py-2"
            onSelect={() =>
              accountAction(apiBase, account.id, "invite")
                .then(() =>
                  toast.success(`Invite sent again to ${account.email}`)
                )
                .catch(() => toast.error("Couldn't resend the invite."))
            }
          >
            <IconSend />
            Resend invite
          </DropdownMenuItem>
        )}
        {status === "active" && (
          <>
            <DropdownMenuItem
              className="py-2"
              onSelect={() =>
                accountAction(apiBase, account.id, "reset-link")
                  .then((sentTo) =>
                    toast.success(
                      `Reset link sent to ${sentTo?.join(" and ") ?? account.contactsMasked}`
                    )
                  )
                  .catch(() => toast.error("Couldn't send the reset link."))
              }
            >
              <IconKey />
              Send reset-password link
            </DropdownMenuItem>
            <DropdownMenuItem
              className="py-2"
              onSelect={() =>
                accountAction(apiBase, account.id, "sign-out-all")
                  .then(() =>
                    toast.success(`${account.name} was signed out everywhere`)
                  )
                  .catch(() => toast.error("Couldn't sign them out."))
              }
            >
              <IconLogout />
              Sign out of all devices
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem
          className="py-2"
          onSelect={() => onOpen("history", account)}
        >
          <IconHistory />
          See login history
        </DropdownMenuItem>
        {viewable && (
          <DropdownMenuItem
            className="py-2"
            onSelect={() => onOpen("viewAs", account)}
          >
            <IconEye />
            View as user
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {status === "disabled" ? (
          <DropdownMenuItem
            className="py-2"
            onSelect={() =>
              setAccountStatus(apiBase, account.id, "active")
                .then(() => toast.success(`${account.name} can sign in again`))
                .catch((err) =>
                  toast.error(
                    isApiError(err) && err.error === "seat_limit_reached"
                      ? `No ${roleMeta[account.role].label.toLowerCase()} seats left. Disable another account or upgrade your plan.`
                      : "Couldn't enable the account."
                  )
                )
            }
          >
            <IconPower />
            Enable account
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            variant="destructive"
            className="py-2"
            onSelect={() => onOpen("disable", account)}
          >
            <IconPower />
            Disable account
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
