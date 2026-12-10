import HolidayTemplatePage from "@/pages/HolidayTemplates/HolidayTemplatePage";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/holiday-templates/$templateId")({
  beforeLoad: ({ context }) => requirePermission(context.me, "holiday_templates:manage"),
  component: HolidayTemplatePage,
});
