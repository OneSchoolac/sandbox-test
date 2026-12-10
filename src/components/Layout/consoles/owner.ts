import {
  IconBook2,
  IconBuilding,
  IconCalendarEvent,
  IconFileText,
  IconUser,
  IconWallet,
} from "@tabler/icons-react";
import { useDueBadge, useInstitutesBadge } from "./ownerBadges";
import { searchOwnerConsole } from "./ownerData";
import type { ConsoleConfig } from "./type";

// Figma: Sidebar/Owner + Topbar/Owner (01.00 · Institutes, node 10:6).
export const ownerConsole: ConsoleConfig = {
  role: "owner",
  subtitle: "Owner console",
  searchPlaceholder: "Search institutes, EIIN, users or invoices",
  search: searchOwnerConsole,
  navGroups: [
    {
      label: "Workspace",
      items: [
        {
          title: "Institutes",
          icon: IconBuilding,
          to: "/institutes",
          useBadge: useInstitutesBadge,
        },
        {
          title: "Admission Forms",
          icon: IconFileText,
          to: "/admission-forms",
        },
        { title: "Subjects Directory", icon: IconBook2, to: "/subjects" },
        { title: "Holiday lists", icon: IconCalendarEvent, to: "/holiday-templates" },
        {
          title: "Payments",
          icon: IconWallet,
          to: "/payments",
          useBadge: useDueBadge,
        },
        { title: "Account", icon: IconUser, to: "/account" },
      ],
    },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
