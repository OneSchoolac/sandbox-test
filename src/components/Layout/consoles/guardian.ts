import { familyItems as f, familyTabBar } from "./family";
import type { ConsoleConfig } from "./type";

// Guardian console (family-dashboard spec). Subtitle and user come from the
// active membership (see `useConsole`).
export const guardianConsole: ConsoleConfig = {
  role: "guardian",
  subtitle: "",
  searchPlaceholder: "family",
  multiInstitute: true,
  theme: "playful",
  navGroups: [
    { label: "overview", items: [f.home] },
    { label: "myChildren", items: [f.results, f.routine, f.calendar] },
    { label: "communication", items: [f.notices] },
  ],
  tabBar: familyTabBar,
  accountPath: "/account",
  user: { name: "", initials: "" },
};
