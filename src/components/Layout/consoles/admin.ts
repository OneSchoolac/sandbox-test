import type { Me } from "@/types/auth";
import { searchAdminConsole } from "./adminData";
import {
  IconAward,
  IconBook,
  IconCalendarEvent,
  IconCalendarWeek,
  IconChartBar,
  IconClipboardCheck,
  IconFileText,
  IconInbox,
  IconLayoutDashboard,
  IconPresentation,
  IconSchool,
  IconSettings,
  IconSpeakerphone,
  IconUsers,
} from "@tabler/icons-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import type { ConsoleConfig } from "./type";

export function adminPlanCard(institute: NonNullable<Me["institute"]>): NonNullable<ConsoleConfig["footerCard"]> {
  const plan = institute.plan.charAt(0).toUpperCase() + institute.plan.slice(1);
  if (institute.status === "suspended") return { title: `${plan} plan · Suspended`, description: "Sign-ins are limited. Billing is in Settings.", tone: "danger" };
  if (institute.status === "trial") {
    const ends = institute.trial_ends_at ? parseISO(institute.trial_ends_at) : null;
    const days = ends ? Math.max(0, differenceInCalendarDays(ends, new Date())) : null;
    return { title: `${plan} plan · Trial`, description: ends ? `Trial ends ${format(ends, "d MMM yyyy")} · ${days} days left. Billing is in Settings.` : "Billing is in Settings.", tone: "warning" };
  }
  return { title: `${plan} plan · Active`, description: "Billing is in Settings.", tone: "success" };
}

export const adminConsole: ConsoleConfig = {
  role: "admin",
  subtitle: "",
  searchPlaceholder: "Search students, teachers, rolls or notices",
  search: searchAdminConsole,
  navGroups: [
    { label: "Overview", items: [{ title: "Dashboard", icon: IconLayoutDashboard, to: "/" }] },
    { label: "Academic", items: [
      { title: "Students", icon: IconSchool, to: "/students", requires: "students:read" },
      { title: "Teachers", icon: IconPresentation, to: "/teachers", requires: "teachers:read" },
      { title: "Classes & Subjects", icon: IconBook, to: "/classes", requires: "classes_subjects:read" },
      { title: "Class routine", icon: IconCalendarWeek, to: "/routines", requires: "routine:read" },
      { title: "Academic calendar", icon: IconCalendarEvent, to: "/calendar", requires: "classes_subjects:read" },
      { title: "Attendance", icon: IconClipboardCheck, requires: "attendance:read" },
      { title: "Exams", icon: IconFileText, to: "/exams", requires: "exams:read" },
      { title: "Result", icon: IconAward, requires: "results:read" },
    ] },
    { label: "Admission", items: [
      { title: "Forms", icon: IconFileText, to: "/applications/forms", requires: "admission_forms:manage" },
      { title: "Admission Management", icon: IconInbox, to: "/applications/overview", requires: "admissions:read" },
    ] },
    { label: "Communication", items: [
      { title: "Notices", icon: IconSpeakerphone, to: "/notices", requires: "notices:read" },
      { title: "Reports & Analytics", icon: IconChartBar, requires: "reports:read" },
    ] },
    { label: "Administration", items: [
      { title: "Users", icon: IconUsers, to: "/users", requires: "users:read" },
      { title: "Settings", icon: IconSettings, requires: "institute_settings:manage" },
    ] },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
