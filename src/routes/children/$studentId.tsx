import ChildViewPage from "@/pages/Family/ChildViewPage";
import { createFileRoute, notFound } from "@tanstack/react-router";

/** A guardian's view of one child (FD-G-13): its own URL, so it can be
 * bookmarked and deep-linked from the native app later. */
export const Route = createFileRoute("/children/$studentId")({
  beforeLoad: ({ context }) => {
    if (context.me?.role !== "guardian") throw notFound();
  },
  component: ChildViewPage,
});
