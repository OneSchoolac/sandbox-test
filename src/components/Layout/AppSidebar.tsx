import logo from "@/assets/one-school-mark.svg";
import Sidebar from "@/components/common/Sidebar";
import SidebarContent from "@/components/common/Sidebar/SidebarContent";
import SidebarFooter from "@/components/common/Sidebar/SidebarFooter";
import SidebarHeader from "@/components/common/Sidebar/SidebarHeader";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { toneDotClass } from "@/lib/tones";
import type { ConsoleConfig } from "./consoles/type";
import { NavGroups } from "./NavGroups";
import { NavUser } from "./NavUser";

type AppSidebarProps = React.ComponentProps<typeof Sidebar> & {
  config: ConsoleConfig;
};

export function AppSidebar({ config, ...props }: AppSidebarProps) {
  const { footerCard } = config;
  const { t } = useTranslation();
  const subtitle =
    config.role === "owner" ? t("consoles.owner") : config.subtitle;

  return (
    // Figma "Sidebar/Admin" (45:776): 16px padding, brand, grouped menu, plan card, user.
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="px-4 pt-4 pb-0">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <img src={logo} alt="" className="size-9 shrink-0" />
          <div className="min-w-0">
            <p className="text-lg leading-snug font-extrabold">
              {t("appName")}
            </p>
            {subtitle && (
              <p className="text-muted-foreground truncate text-xs">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="gap-0.5 px-4 pt-4">
        <NavGroups groups={config.navGroups} />
      </SidebarContent>

      <SidebarFooter className="gap-4 p-4">
        {footerCard && (
          <div className="bg-muted/50 flex flex-col gap-2 rounded-xl border p-4">
            <p className="flex items-center gap-2 text-[13px] font-semibold">
              <span
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  toneDotClass[footerCard.tone]
                )}
              />
              {footerCard.title}
            </p>
            <p className="text-muted-foreground text-xs leading-normal">
              {footerCard.description}
            </p>
          </div>
        )}
        <NavUser
          user={config.user}
          institute={config.institute}
          accountPath={config.accountPath}
          profilePath={config.profilePath}
        />
      </SidebarFooter>
    </Sidebar>
  );
}
