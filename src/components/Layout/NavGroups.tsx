import SidebarGroup from "@/components/common/Sidebar/SidebarGroup";
import SidebarGroupContent from "@/components/common/Sidebar/SidebarGroupContent";
import SidebarGroupLabel from "@/components/common/Sidebar/SidebarGroupLabel";
import SidebarMenu from "@/components/common/Sidebar/SidebarMenu";
import SidebarMenuButton from "@/components/common/Sidebar/SidebarMenuButton";
import SidebarMenuItem from "@/components/common/Sidebar/SidebarMenuItem";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { isNavItemActive } from "./consoles";
import type {
  ConsoleNavGroup,
  ConsoleNavItem,
  NavBadge,
} from "./consoles/type";

// Figma "Nav item" (4:268): 40px row, 18px icon, tinted brand row when active.
const itemClassName =
  "text-foreground/80 hover:text-foreground h-10 gap-3 rounded-lg px-3 font-medium [&>svg]:size-4.5 data-[active=true]:bg-sidebar-primary/10 data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary data-[active=true]:hover:bg-sidebar-primary/10 data-[active=true]:hover:text-sidebar-primary";

// Modules without a route look like every other item (as in Figma) instead of
// the primitive's faded disabled style; the tooltip says they are coming.
const placeholderClassName =
  "cursor-default aria-disabled:pointer-events-auto aria-disabled:opacity-100 hover:bg-transparent hover:text-foreground/80";

function Badge({ badge, isActive }: { badge?: NavBadge; isActive: boolean }) {
  if (!badge) return null;
  // Count badges are neutral and take the brand tint on the current page.
  const tone = isActive && badge.tone === "neutral" ? "brand" : badge.tone;
  return <StatusBadge tone={tone}>{badge.label}</StatusBadge>;
}

/** Calls the item's badge hook; rendered only for items that have one. */
function LiveBadge({
  useBadge,
  isActive,
}: {
  useBadge: () => NavBadge | undefined;
  isActive: boolean;
}) {
  return <Badge badge={useBadge()} isActive={isActive} />;
}

function NavItemContent({
  item,
  isActive = false,
}: {
  item: ConsoleNavItem;
  isActive?: boolean;
}) {
  const Icon = item.icon;
  const { t } = useTranslation();

  return (
    <>
      <Icon />
      <span className="flex-1 truncate">{t(`nav.${item.title}`)}</span>
      {item.useBadge ? (
        <LiveBadge useBadge={item.useBadge} isActive={isActive} />
      ) : (
        <Badge badge={item.badge} isActive={isActive} />
      )}
    </>
  );
}

export function NavGroups({ groups }: { groups: ConsoleNavGroup[] }) {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  return groups.map((group) => (
    <SidebarGroup key={group.label} className="p-0">
      <SidebarGroupLabel className="text-muted-foreground h-auto px-3 pt-1.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase">
        {t(`nav.${group.label}`)}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu className="gap-0.5">
          {group.items.map((item) => {
            const isActive = !!item.to && isNavItemActive(pathname, item.to);

            return (
              <SidebarMenuItem key={item.title}>
                {item.to ? (
                  <SidebarMenuButton
                    asChild
                    isActive={isActive}
                    className={itemClassName}
                  >
                    <Link
                      to={item.to}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <NavItemContent item={item} isActive={isActive} />
                    </Link>
                  </SidebarMenuButton>
                ) : (
                  <SidebarMenuButton
                    aria-disabled
                    title={t("nav.comingSoon")}
                    className={cn(itemClassName, placeholderClassName)}
                  >
                    <NavItemContent item={item} />
                  </SidebarMenuButton>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  ));
}
