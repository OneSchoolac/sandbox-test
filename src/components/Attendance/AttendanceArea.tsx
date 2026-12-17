// The Attendance area's link tabs; the page list is `area.ts`.
import { useMe } from "@/api/hooks/useMe";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { AREA_PAGES } from "./area";

const trim = (path: string) =>
  path.length > 1 ? path.replace(/\/$/, "") : path;

/** The area's pages the user can open, as link tabs (scrolls sideways on phones). */
export function AttendanceAreaNav({ className }: { className?: string }) {
  const { t } = useTranslation("attendance");
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const allowed = new Set(me?.permissions ?? []);
  const pages = AREA_PAGES.filter((page) => allowed.has(page.requires));
  if (pages.length < 2) return null;

  return (
    <nav
      data-slot="attendance-area-nav"
      aria-label={t("area.label")}
      className={cn(
        "bg-muted text-muted-foreground -mx-1 flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg p-[3px]",
        className
      )}
    >
      {pages.map((page) => {
        const active = trim(pathname) === page.to;
        return (
          <Link
            key={page.to}
            to={page.to}
            activeOptions={{ exact: true, includeSearch: false }}
            aria-current={active ? "page" : undefined}
            className={cn(
              "focus-visible:ring-ring/50 inline-flex h-8 shrink-0 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] outline-none focus-visible:ring-[3px]",
              active
                ? "bg-background text-foreground dark:bg-input/30 shadow-sm"
                : "hover:text-foreground"
            )}
          >
            {t(`area.${page.label}`)}
          </Link>
        );
      })}
    </nav>
  );
}
