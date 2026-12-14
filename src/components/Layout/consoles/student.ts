import {
  IconCalendarEvent,
  IconCalendarWeek,
  IconChartBar,
  IconClipboardCheck,
  IconLayoutDashboard,
  IconSpeakerphone,
} from "@tabler/icons-react";
import type { ConsoleConfig } from "./type";

// Placeholder nav until the Student screens are designed (docs/auth/06 §Consoles).
// Subtitle and user come from `me` (see `useConsole`).
export const studentConsole: ConsoleConfig = {
  role: "student",
  subtitle: "",
  searchPlaceholder: "Search notices or results",
  navGroups: [
    {
      label: "Overview",
      items: [{ title: "Dashboard", icon: IconLayoutDashboard, to: "/" }],
    },
    {
      label: "My school",
      items: [
        {
          title: "Attendance",
          icon: IconClipboardCheck,
          requires: "attendance:read",
        },
        { title: "Results", icon: IconChartBar, to: "/results", requires: "results:read" },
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
        { title: "Notices", icon: IconSpeakerphone, requires: "notices:read" },
      ],
    },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
