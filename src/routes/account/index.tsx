import AccountPage from "@/pages/Account/AccountPage";
import {
  accountTabs,
  type AccountSearch,
  type AccountTab,
} from "@/pages/Account/AccountPage/type";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/account/")({
  // An unknown or removed tab (e.g. the old ?tab=sessions) falls back to Profile.
  validateSearch: (search: Record<string, unknown>): AccountSearch => ({
    ...(accountTabs.some((tab) => tab.value === search.tab) && {
      tab: search.tab as AccountTab,
    }),
    ...(Number(search.email_confirmed) === 1 && { email_confirmed: 1 }),
  }),
  component: AccountPage,
});
