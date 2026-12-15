import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { cn } from "@/lib/utils";
import { IconDots } from "@tabler/icons-react";
import { Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isNavItemActive } from "./consoles";
import type { ConsoleConfig, ConsoleNavItem } from "./consoles/type";
import { InstituteSwitcher } from "./membership/InstituteSwitcher";

const tabClass =
  "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-medium transition-colors";

/**
 * Family consoles below 768px (FD-B-01): Home, Results, Routine, Notices and
 * More, in reach of the thumb. More is a Sheet with the rest (Calendar,
 * Account) and the school switcher. From 768px the sidebar takes over.
 */
export function BottomTabBar({
  tabBar,
  multiInstitute,
}: {
  tabBar: NonNullable<ConsoleConfig["tabBar"]>;
  multiInstitute?: boolean;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [more, setMore] = useState(false);
  const active = (item: ConsoleNavItem) =>
    !!item.to && isNavItemActive(pathname, item.to);
  const moreActive = tabBar.more.some(active);

  return (
    <nav
      data-slot="bottom-tab-bar"
      aria-label={t("nav.main")}
      className="bg-background/95 supports-[backdrop-filter]:bg-background/85 fixed inset-x-0 bottom-0 z-20 flex border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {tabBar.tabs.map((item) => (
        <Link
          key={item.title}
          to={item.to}
          aria-current={active(item) ? "page" : undefined}
          className={cn(
            tabClass,
            active(item)
              ? "text-primary dark:text-ring"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <item.icon className="size-6" />
          <span className="max-w-full truncate">{t(`nav.${item.title}`)}</span>
        </Link>
      ))}
      <Sheet open={more} onOpenChange={setMore}>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={more}
          onClick={() => setMore(true)}
          className={cn(
            tabClass,
            moreActive
              ? "text-primary dark:text-ring"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <IconDots className="size-6" />
          <span>{t("nav.more")}</span>
        </button>
        <SheetContent side="bottom" className="rounded-t-2xl pb-6">
          <SheetHeader className="pb-0">
            <SheetTitle>{t("nav.more")}</SheetTitle>
          </SheetHeader>
          <ul className="grid gap-1 px-2">
            {tabBar.more.map((item) => (
              <li key={item.title}>
                <Link
                  to={item.to}
                  onClick={() => setMore(false)}
                  aria-current={active(item) ? "page" : undefined}
                  className={cn(
                    "hover:bg-muted flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium",
                    active(item) && "bg-muted"
                  )}
                >
                  <item.icon className="text-muted-foreground size-5" />
                  {t(`nav.${item.title}`)}
                </Link>
              </li>
            ))}
          </ul>
          {multiInstitute && (
            <div className="flex items-center justify-between gap-3 border-t px-5 pt-4">
              <p className="text-muted-foreground text-sm">{t("nav.school")}</p>
              <InstituteSwitcher />
            </div>
          )}
        </SheetContent>
      </Sheet>
    </nav>
  );
}
