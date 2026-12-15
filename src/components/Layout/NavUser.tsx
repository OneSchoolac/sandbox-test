import Button from "@/components/common/Button";
import Dialog from "@/components/common/Dialog";
import DialogContent from "@/components/common/Dialog/DialogContent";
import DialogDescription from "@/components/common/Dialog/DialogDescription";
import DialogFooter from "@/components/common/Dialog/DialogFooter";
import DialogHeader from "@/components/common/Dialog/DialogHeader";
import DialogTitle from "@/components/common/Dialog/DialogTitle";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { AuthContext } from "@/context/AuthProvider";
import { IconLogout, IconSelector, IconId, IconUserCircle } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useContext, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ConsoleConfig } from "./consoles/type";
import { AccountAvatar } from "./membership/AccountAvatar";

type NavUserProps = Pick<ConsoleConfig, "user" | "institute" | "accountPath" | "profilePath">;

export function NavUser({ user, institute, accountPath, profilePath }: NavUserProps) {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const { t } = useTranslation();

  return <>
    <div className="border-t pt-3">
      <DropdownMenu>
        <DropdownMenuTrigger className="hover:bg-sidebar-accent focus-visible:ring-ring/50 data-[state=open]:bg-sidebar-accent flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none focus-visible:ring-[3px]">
          <AccountAvatar account={user} institute={institute} />
          <span className="min-w-0 flex-1 leading-normal"><span className="block truncate text-sm font-semibold">{user.name}</span>{user.email && <span className="text-muted-foreground block truncate text-xs">{user.email}</span>}</span>
          <IconSelector className="text-muted-foreground size-4 shrink-0" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width) min-w-56">
          {profilePath && <DropdownMenuItem onSelect={() => navigate({ to: profilePath })}><IconId />{t("account.myProfile")}</DropdownMenuItem>}
          {accountPath && <DropdownMenuItem onSelect={() => navigate({ to: accountPath })}><IconUserCircle />{t("account.account")}</DropdownMenuItem>}
          {(profilePath || accountPath) && <DropdownMenuSeparator />}
          <DropdownMenuItem onSelect={() => setConfirmingSignOut(true)}><IconLogout />{t("account.signOut")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
    <Dialog open={confirmingSignOut} onOpenChange={setConfirmingSignOut}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t("account.signOutTitle")}</DialogTitle><DialogDescription>{t("account.signOutHint")}</DialogDescription></DialogHeader>
        <DialogFooter><Button variant="outline" onClick={() => setConfirmingSignOut(false)}>{t("actions.cancel")}</Button><Button onClick={() => { setConfirmingSignOut(false); void logout(); }}>{t("account.signOut")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
