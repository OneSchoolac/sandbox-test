import { createFileRoute } from "@tanstack/react-router";
import { requirePermission } from "@/utils/guards";
import NoticesPage from "@/pages/Notices";
export const Route = createFileRoute("/notices/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "notices:read"),
  component: NoticesPage,
});
