import { requirePermission } from "@/utils/guards";
import AdmissionFormsPage from "@/pages/AdmissionForms/AdmissionFormsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admission-forms/")({
  beforeLoad: ({ context }) =>
    requirePermission(context.me, "form_templates:manage"),
  component: AdmissionFormsPage,
});
