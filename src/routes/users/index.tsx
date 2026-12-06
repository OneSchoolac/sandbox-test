import { requirePermission } from "@/utils/guards";
import UsersPage from "@/pages/Users/UsersPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/users/")({
  beforeLoad: ({ context }) => requirePermission(context.me, "users:read"),
  component: UsersPage,
});
