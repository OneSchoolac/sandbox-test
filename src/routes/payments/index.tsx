import { requirePermission } from "@/utils/guards";
import PaymentsPage from "@/pages/Payments/PaymentsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/payments/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "payments:manage"),
  component: PaymentsPage,
});
