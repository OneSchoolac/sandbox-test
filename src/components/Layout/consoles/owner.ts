import {
  IconBook2,
  IconBuilding,
  IconCalendarEvent,
  IconFileText,
  IconScale,
  IconUser,
  IconWallet,
} from "@tabler/icons-react";
import { useDueBadge, useInstitutesBadge } from "./ownerBadges";
import { searchOwnerConsole } from "./ownerData";
import type { ConsoleConfig } from "./type";

// Figma: Sidebar/Owner + Topbar/Owner (01.00 · Institutes, node 10:6).
export const ownerConsole: ConsoleConfig = {
  role: "owner",
  subtitle: "",
  searchPlaceholder: "owner",
  search: searchOwnerConsole,
  navGroups: [
    {
      label: "workspace",
      items: [
        {
          title: "institutes",
          icon: IconBuilding,
          to: "/institutes",
          useBadge: useInstitutesBadge,
        },
        {
          title: "admissionForms",
          icon: IconFileText,
          to: "/admission-forms",
        },
        { title: "subjectsDirectory", icon: IconBook2, to: "/subjects" },
        { title: "holidayLists", icon: IconCalendarEvent, to: "/holiday-templates" },
        { title: "resultPresets", icon: IconScale, to: "/result-presets" },
        {
          title: "payments",
          icon: IconWallet,
          to: "/payments",
          useBadge: useDueBadge,
        },
        { title: "account", icon: IconUser, to: "/account" },
      ],
    },
  ],
  accountPath: "/account",
  user: { name: "", initials: "" },
};
