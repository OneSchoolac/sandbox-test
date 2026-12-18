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
  IconMessage2,
  IconPresentation,
  IconScale,
  IconSchool,
  IconSettings,
  IconSpeakerphone,
  IconUsers,
  IconUsersGroup,
} from "@tabler/icons-react";
import { formatDateIn } from "@/i18n/format";
import { differenceInCalendarDays, parseISO } from "date-fns";
import type { TFunction } from "i18next";
import type { ConsoleConfig } from "./type";

export function adminPlanCard(institute: NonNullable<Me["institute"]>, t: TFunction): NonNullable<ConsoleConfig["footerCard"]> {
  const plan = institute.plan.charAt(0).toUpperCase() + institute.plan.slice(1);
  if (institute.status === "suspended") return { title: t("plan.suspended", { plan }), description: t("plan.suspendedHint"), tone: "danger" };
  if (institute.status === "trial") {
    const ends = institute.trial_ends_at ? parseISO(institute.trial_ends_at) : null;
    const days = ends ? Math.max(0, differenceInCalendarDays(ends, new Date())) : 0;
    return { title: t("plan.trial", { plan }), description: ends ? t("plan.trialEnds", { date: formatDateIn(ends, "d MMM yyyy"), count: days }) : t("plan.billingHint"), tone: "warning" };
  }
  return { title: t("plan.active", { plan }), description: t("plan.billingHint"), tone: "success" };
}

export const adminConsole: ConsoleConfig = {
  role: "admin",
  subtitle: "",
  searchPlaceholder: "admin",
  search: searchAdminConsole,
  navGroups: [
    { label: "overview", items: [{ title: "dashboard", icon: IconLayoutDashboard, to: "/" }] },
    {
      label: "academic", items: [
        { title: "students", icon: IconSchool, to: "/students", requires: "students:read" },
        { title: "teachers", icon: IconPresentation, to: "/teachers", requires: "teachers:read" },
        { title: "classesSubjects", icon: IconBook, to: "/classes", requires: "classes_subjects:read" },
        { title: "classRoutine", icon: IconCalendarWeek, to: "/routines", requires: "routine:read" },
        { title: "academicCalendar", icon: IconCalendarEvent, to: "/calendar", requires: "classes_subjects:read" },
        // The Attendance area (#55): Today first; its own sub-nav (`components/Attendance/area.ts`) has the rest.
        { title: "attendance", icon: IconClipboardCheck, to: "/attendance", requires: "attendance:read" },
        { title: "exams", icon: IconFileText, to: "/exams", requires: "exams:read" },
        { title: "results", icon: IconAward, to: "/results", requires: "results:publish" },
        // Result policy (#69): admins edit, staff read; only while the module is on.
        { title: "resultPolicy", icon: IconScale, to: "/results/policy", requires: "results:policy" },
      ]
    },
    // An admin who also teaches (owner decision 2026-12-12): their own classes and papers.
    {
      label: "myTeaching", items: [
        { title: "myClasses", icon: IconUsersGroup, to: "/my-classes", requires: "classes_subjects:read", teachingOnly: true },
        { title: "marksEntry", icon: IconAward, to: "/marks-entry", requires: "marks:enter", teachingOnly: true },
      ]
    },
    {
      label: "admission", items: [
        { title: "forms", icon: IconFileText, to: "/applications/forms", requires: "admission_forms:manage" },
        { title: "onlineAdmission", icon: IconInbox, to: "/applications/overview", requires: "admissions:read" },
      ]
    },
    {
      label: "communication", items: [
        { title: "notices", icon: IconSpeakerphone, to: "/notices", requires: "notices:read" },
        { title: "messages", icon: IconMessage2, to: "/messages", requires: "messages:send" },
        { title: "reportsAnalytics", icon: IconChartBar, requires: "reports:read" },
      ]
    },
    {
      label: "administration", items: [
        { title: "users", icon: IconUsers, to: "/users", requires: "users:read" },
        { title: "settings", icon: IconSettings, to: "/settings", requires: "institute_settings:manage" },
      ]
    },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
