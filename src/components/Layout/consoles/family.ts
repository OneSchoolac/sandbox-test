import {
  IconCalendarEvent,
  IconCalendarWeek,
  IconChartBar,
  IconHome,
  IconSpeakerphone,
  IconUserCircle,
} from "@tabler/icons-react";
import type { ConsoleNavItem } from "./type";

// Family navigation (family-dashboard spec §Consoles and routing): the same
// items for guardians and students. Attendance and Fees come back only when
// their module is on and a route exists; items without a route are left out.

export const familyItems = {
  home: { title: "home", icon: IconHome, to: "/" },
  results: {
    title: "results",
    icon: IconChartBar,
    to: "/results",
    requires: "results:read",
  },
  routine: {
    title: "routine",
    icon: IconCalendarWeek,
    to: "/routines",
    requires: "routine:read",
  },
  calendar: {
    title: "calendar",
    icon: IconCalendarEvent,
    to: "/my-calendar",
    requires: "calendar:read",
  },
  notices: {
    title: "notices",
    icon: IconSpeakerphone,
    to: "/notices",
    requires: "notices:read",
  },
  account: { title: "account", icon: IconUserCircle, to: "/account" },
} satisfies Record<string, ConsoleNavItem>;

/** Phones: Home, Results, Routine, Notices, then More. */
export const familyTabBar = {
  tabs: [
    familyItems.home,
    familyItems.results,
    familyItems.routine,
    familyItems.notices,
  ],
  more: [familyItems.calendar, familyItems.account],
};
