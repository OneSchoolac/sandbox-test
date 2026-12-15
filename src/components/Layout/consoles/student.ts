import { familyItems as f, familyTabBar } from "./family";
import type { ConsoleConfig } from "./type";

// Student console (family-dashboard spec). Subtitle and user come from `me`
// (see `useConsole`).
export const studentConsole: ConsoleConfig = {
  role: "student",
  subtitle: "",
  searchPlaceholder: "family",
  theme: "playful",
  navGroups: [
    { label: "overview", items: [f.home] },
    { label: "mySchool", items: [f.results, f.routine, f.calendar] },
    { label: "communication", items: [f.notices] },
  ],
  tabBar: familyTabBar,
  accountPath: "/account",
  user: { name: "", initials: "" },
};
