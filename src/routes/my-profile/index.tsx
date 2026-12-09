import MyProfilePage from "@/pages/Teacher/MyProfilePage";
import { createFileRoute, notFound } from "@tanstack/react-router";

export const Route = createFileRoute("/my-profile/")({
  beforeLoad: ({ context }) => {
    if (context.me?.role !== "teacher") throw notFound();
  },
  component: MyProfilePage,
});
