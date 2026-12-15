import SidebarInset from "@/components/common/Sidebar/SidebarInset";
import SidebarProvider from "@/components/common/Sidebar/SidebarProvider";
import { DelightProvider } from "@/components/delight/DelightProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { cn } from "@/lib/utils";
import type { FC } from "react";
import { AppSidebar } from "./AppSidebar";
import { BottomTabBar } from "./BottomTabBar";
import { useConsole } from "./consoles";
import { ImpersonationBanner } from "./impersonation/ImpersonationBanner";
import { useImpersonation } from "./impersonation/store";

type PrivateLayoutProps = {
  children: React.ReactNode;
};

const PrivateLayout: FC<PrivateLayoutProps> = ({ children }) => {
  const config = useConsole();
  const impersonation = useImpersonation();
  const tabBar = config.tabBar;

  const shell = (
    <SidebarProvider
      data-theme={config.theme}
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)", // 256px
          "--header-height": "calc(var(--spacing) * 18)", // 72px
        } as React.CSSProperties
      }
    >
      <AppSidebar config={config} />
      <SidebarInset
        className={cn(
          "bg-muted/40 min-w-0",
          // Room for the bottom tab bar on phones.
          tabBar && "pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0"
        )}
      >
        {impersonation && <ImpersonationBanner session={impersonation} />}
        <SiteHeader
          searchPlaceholder={config.searchPlaceholder}
          search={config.search}
          notifications={config.notifications}
          multiInstitute={config.multiInstitute}
          tabBar={!!tabBar}
        />
        {children}
      </SidebarInset>
      {tabBar && (
        <BottomTabBar tabBar={tabBar} multiInstitute={config.multiInstitute} />
      )}
    </SidebarProvider>
  );
  // Family consoles: the Playful theme and the delight layer.
  return config.theme === "playful" ? (
    <DelightProvider>{shell}</DelightProvider>
  ) : (
    shell
  );
};

export default PrivateLayout;
