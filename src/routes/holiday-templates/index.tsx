import HolidayTemplatesPage from "@/pages/HolidayTemplates/HolidayTemplatesPage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/holiday-templates/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "holiday_templates:manage"),
  component: HolidayTemplatesPage,
});
