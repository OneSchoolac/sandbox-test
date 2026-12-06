import SidebarInset from "@/components/common/Sidebar/SidebarInset";
import SidebarProvider from "@/components/common/Sidebar/SidebarProvider";
import { SiteHeader } from "@/components/SiteHeader";
import type { FC } from "react";
import { AppSidebar } from "./AppSidebar";
import { useConsole } from "./consoles";
import { ImpersonationBanner } from "./impersonation/ImpersonationBanner";
import { useImpersonation } from "./impersonation/store";

type PrivateLayoutProps = {
  children: React.ReactNode;
};

const PrivateLayout: FC<PrivateLayoutProps> = ({ children }) => {
  const config = useConsole();
  const impersonation = useImpersonation();

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 64)", // 256px
          "--header-height": "calc(var(--spacing) * 18)", // 72px
        } as React.CSSProperties
      }
    >
      <AppSidebar config={config} />
      <SidebarInset className="bg-muted/40 min-w-0">
        {impersonation && <ImpersonationBanner session={impersonation} />}
        <SiteHeader
          searchPlaceholder={config.searchPlaceholder}
          search={config.search}
          notifications={config.notifications}
          multiInstitute={config.multiInstitute}
        />
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
};

export default PrivateLayout;
