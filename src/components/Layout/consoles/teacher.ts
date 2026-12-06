import {
  IconCalendarWeek,
  IconClipboardCheck,
  IconLayoutDashboard,
  IconSpeakerphone,
  IconUsersGroup,
  IconWriting,
} from "@tabler/icons-react";
import type { ConsoleConfig } from "./type";

// Placeholder nav until the Teacher screens are designed (docs/auth/06 §Consoles).
// Subtitle and user come from the active membership (see `useConsole`).
export const teacherConsole: ConsoleConfig = {
  role: "teacher",
  subtitle: "",
  searchPlaceholder: "Search students, classes or notices",
  multiInstitute: true,
  navGroups: [
    {
      label: "Overview",
      items: [{ title: "Dashboard", icon: IconLayoutDashboard, to: "/" }],
    },
    {
      label: "Teaching",
      items: [
        { title: "My classes", icon: IconUsersGroup },
        { title: "Attendance", icon: IconClipboardCheck },
        { title: "Marks entry", icon: IconWriting },
        { title: "Class routine", icon: IconCalendarWeek },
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
