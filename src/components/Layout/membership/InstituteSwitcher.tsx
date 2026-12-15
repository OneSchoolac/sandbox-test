import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuLabel from "@/components/common/DropdownMenu/DropdownMenuLabel";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { AuthContext } from "@/context/AuthProvider";
import { IconCheck, IconLogout, IconSelector } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { AccountAvatar } from "./AccountAvatar";
import { roleMeta } from "./data";
import { useActiveMembership, useMemberAccount, useMemberships } from "./store";
import type { Membership } from "./type";

/**
 * Top-bar account menu for people who belong to several institutes (teachers,
 * guardians). The trigger is the profile photo with the current institute's
 * crest; the menu lists every membership and switches between them.
 */
export function InstituteSwitcher() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { logout, switchTo } = useContext(AuthContext);
  const memberships = useMemberships();
  const active = useActiveMembership();
  const memberAccount = useMemberAccount();
  if (!active) return null;
  const waitingElsewhere = memberships.some(
    (m) => m.id !== active.id && m.unread > 0
  );

  const handleSwitch = async (target: Membership) => {
    if (target.id === active.id || target.unusableReason) return;
    try {
      // POST /auth/switch; useAuth clears the query cache so nothing from the
      // previous institute is shown.
      await switchTo(target.id);
      navigate({ to: "/" });
      toast.success(
        t("account.nowIn", {
          institute: target.institute.name,
          role: t(`roles.${target.role}`).toLowerCase(),
        })
      );
    } catch {
      toast.error(t("account.couldNotOpen", { institute: target.institute.name }));
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="relative h-10 min-w-0 shrink gap-2.5 rounded-full p-0.5 md:pr-3"
        >
          <AccountAvatar account={memberAccount} institute={active.institute} />
          <span className="hidden min-w-0 text-left leading-tight md:grid">
            <span className="max-w-40 truncate text-sm font-semibold">
              {active.institute.shortName}
            </span>
            <span className="text-muted-foreground text-xs font-normal">
              {t(`roles.${active.role}`)}
            </span>
          </span>
          <IconSelector className="text-muted-foreground hidden md:block" />
          {waitingElsewhere && (
            <span className="bg-ring ring-background absolute top-0 left-7 size-2.5 rounded-full ring-2" />
          )}
          <span className="sr-only">
            {t("account.menuLabel", {
              institute: active.institute.name,
              role: t(`roles.${active.role}`),
            })}
            {waitingElsewhere && ` ${t("account.activityElsewhere")}`}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        className="w-84 max-w-[calc(100vw-2rem)] p-0"
      >
        <div className="flex items-center gap-3 border-b px-4 py-3.5">
          <AccountAvatar
            account={memberAccount}
            institute={active.institute}
            size="lg"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold">{memberAccount.name}</p>
            <p className="text-muted-foreground truncate text-xs">
              {memberAccount.email}
            </p>
          </div>
        </div>

        <div className="p-1.5">
          <DropdownMenuLabel className="text-muted-foreground flex items-center justify-between px-2.5 text-xs font-semibold tracking-wide uppercase">
            {t("account.switchInstitute")}
            <span className="font-medium normal-case">
              {memberships.length}
            </span>
          </DropdownMenuLabel>
          {memberships.map((membership) => {
            const isActive = membership.id === active.id;
            const role = roleMeta[membership.role];
            return (
              <DropdownMenuItem
                key={membership.id}
                onSelect={() => handleSwitch(membership)}
                disabled={!!membership.unusableReason}
                aria-current={isActive ? "true" : undefined}
                className="gap-3 px-2.5 py-2"
              >
                <InitialsAvatar
                  initials={membership.institute.initials}
                  tone={membership.institute.tone}
                  shape="square"
                  className="size-9 rounded-lg"
                  fallbackClassName="rounded-lg"
                />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="truncate font-medium">
                    {membership.institute.name}
                  </span>
                  <span className="text-muted-foreground flex min-w-0 items-center gap-1 text-xs">
                    <role.icon className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {membership.unusableReason ??
                        [t(`roles.${membership.role}`), membership.scope]
                          .filter(Boolean)
                          .join(" · ")}
                    </span>
                  </span>
                </span>
                {isActive ? (
                  <IconCheck className="text-ring size-4.5" />
                ) : (
                  membership.unread > 0 && (
                    <span className="bg-destructive min-w-5 rounded-full px-1.5 text-center text-[0.6875rem] leading-5 font-semibold text-white tabular-nums">
                      {membership.unread}
                      <span className="sr-only"> {t("account.newCount")}</span>
                    </span>
                  )
                )}
              </DropdownMenuItem>
            );
          })}
        </div>

        <p className="text-muted-foreground bg-muted/40 border-t px-4 py-3 text-xs leading-normal">
          {t("account.inviteHint")}
        </p>

        <div className="border-t p-1.5">
          <DropdownMenuItem onSelect={logout} className="px-2.5">
            <IconLogout />
            {t("account.signOut")}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
