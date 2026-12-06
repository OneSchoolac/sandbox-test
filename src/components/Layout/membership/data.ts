import { IconHeartHandshake, IconSchool } from "@tabler/icons-react";
import type { MemberRole } from "./type";

export const roleMeta: Record<
  MemberRole,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  teacher: { label: "Teacher", icon: IconSchool },
  guardian: { label: "Guardian", icon: IconHeartHandshake },
};
