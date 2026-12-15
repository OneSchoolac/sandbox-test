import SchoolSettingsPage from "@/pages/Settings/SchoolSettingsPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/settings/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "institute_settings:manage"),
  component: SchoolSettingsPage,
});
