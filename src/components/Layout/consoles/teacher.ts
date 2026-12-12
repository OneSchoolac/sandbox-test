import {
  IconAward,
  IconCalendarEvent,
  IconCalendarWeek,
  IconFileText,
  IconClipboardCheck,
  IconLayoutDashboard,
  IconMessage2,
  IconSpeakerphone,
  IconUsersGroup,
} from "@tabler/icons-react";
import type { ConsoleConfig } from "./type";

// Teacher shell. Result follows Figma T04; remaining unlinked items are placeholders.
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
        { title: "My classes", icon: IconUsersGroup, to: "/my-classes", requires: "classes_subjects:read" },
        { title: "Attendance", icon: IconClipboardCheck },
        { title: "Exams", icon: IconFileText, to: "/exams", requires: "exams:read" },
        { title: "Result", icon: IconAward, to: "/results", requires: "marks:enter" },
        { title: "Class routine", icon: IconCalendarWeek, to: "/routines", requires: "routine:read" },
        { title: "School calendar", icon: IconCalendarEvent, to: "/my-calendar", requires: "calendar:read" },
      ],
    },
    {
      label: "Communication",
      items: [
        { title: "Notices", icon: IconSpeakerphone, to: "/notices", requires: "notices:read" },
        { title: "Messages", icon: IconMessage2, to: "/messages", requires: "messages:send" },
      ],
    },
  ],
  accountPath: "/account",
  profilePath: "/my-profile",
  user: { name: "", initials: "" },
};
