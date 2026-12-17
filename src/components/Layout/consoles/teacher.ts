import {
  IconAward,
  IconCalendarEvent,
  IconCalendarStats,
  IconCalendarWeek,
  IconChartBar,
  IconFileText,
  IconClipboardCheck,
  IconLayoutDashboard,
  IconMessage2,
  IconReceipt,
  IconSpeakerphone,
  IconUsersGroup,
} from "@tabler/icons-react";
import type { ConsoleConfig } from "./type";

// Teacher shell. Result follows Figma T04; remaining unlinked items are placeholders.
// Subtitle and user come from the active membership (see `useConsole`).
export const teacherConsole: ConsoleConfig = {
  role: "teacher",
  subtitle: "",
  searchPlaceholder: "teacher",
  multiInstitute: true,
  navGroups: [
    {
      label: "overview",
      items: [{ title: "dashboard", icon: IconLayoutDashboard, to: "/" }],
    },
    {
      label: "teaching",
      items: [
        { title: "myClasses", icon: IconUsersGroup, to: "/my-classes", requires: "classes_subjects:read" },
        // Hidden while the attendance module is off (#51): today's roll calls (#53).
        { title: "attendance", icon: IconClipboardCheck, to: "/attendance/roll-calls", requires: "attendance:record" },
        // Monthly view of the students they teach and their own fines (#56).
        { title: "monthlySheet", icon: IconCalendarStats, to: "/attendance/monthly", requires: "attendance:read" },
        { title: "myFines", icon: IconReceipt, to: "/attendance/my-fines", requires: "attendance:record" },
        { title: "exams", icon: IconFileText, to: "/exams", requires: "exams:read" },
        { title: "marksEntry", icon: IconAward, to: "/marks-entry", requires: "marks:enter" },
        { title: "classResults", icon: IconChartBar, to: "/results", requires: "results:read" },
        { title: "classRoutine", icon: IconCalendarWeek, to: "/routines", requires: "routine:read" },
        { title: "schoolCalendar", icon: IconCalendarEvent, to: "/my-calendar", requires: "calendar:read" },
      ],
    },
    {
      label: "communication",
      items: [
        { title: "notices", icon: IconSpeakerphone, to: "/notices", requires: "notices:read" },
        { title: "messages", icon: IconMessage2, to: "/messages", requires: "messages:send" },
      ],
    },
  ],
  accountPath: "/account",
  profilePath: "/my-profile",
  user: { name: "", initials: "" },
};
