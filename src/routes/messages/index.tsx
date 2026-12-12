import MessagesPage from "@/pages/Messages";
import { requirePermission } from "@/utils/guards";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/messages/")({
  // An exam's "Notify guardians" opens the composer: `?template=exam_ahead&exam_id=&class_level_ids=a,b`.
  validateSearch: z.object({
    template: z.enum(["general", "absent", "fee_due", "exam_ahead", "result_published", "leave_reply"]).optional(),
    exam_id: z.string().optional(),
    class_level_ids: z.string().optional(),
  }),
  beforeLoad: ({ context }) => requirePermission(context.me, "messages:send"),
  component: MessagesPage,
});
