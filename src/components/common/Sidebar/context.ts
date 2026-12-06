import { createContext, useContext } from "react";
import type { SidebarContextProps } from "./type";

export const SidebarContext = createContext<SidebarContextProps | null>(null);

export function useSidebarContext() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider.");
  }

  return context;
}
