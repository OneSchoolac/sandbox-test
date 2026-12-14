import {
  IconCalendarEvent,
  IconCalendarWeek,
  IconChartBar,
  IconClipboardCheck,
  IconLayoutDashboard,
  IconSpeakerphone,
  IconWallet,
} from "@tabler/icons-react";
import type { ConsoleConfig } from "./type";

// Placeholder nav until the Guardian screens are designed (docs/auth/06 §Consoles).
// Subtitle and user come from the active membership (see `useConsole`).
export const guardianConsole: ConsoleConfig = {
  role: "guardian",
  subtitle: "",
  searchPlaceholder: "Search notices, results or fees",
  multiInstitute: true,
  navGroups: [
    {
      label: "Overview",
      items: [{ title: "Dashboard", icon: IconLayoutDashboard, to: "/" }],
    },
    {
      label: "My children",
      items: [
        { title: "Attendance", icon: IconClipboardCheck },
        {
          title: "Class routine",
          icon: IconCalendarWeek,
          to: "/routines",
          requires: "routine:read",
        },
        {
          title: "School calendar",
          icon: IconCalendarEvent,
          to: "/my-calendar",
          requires: "calendar:read",
        },
        { title: "Results", icon: IconChartBar, to: "/results", requires: "results:read" },
        { title: "Fees", icon: IconWallet },
      ],
    },
    {
      label: "Communication",
      items: [{ title: "Notices", icon: IconSpeakerphone }],
    },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
