import type { UserRole } from "./type";

// Labels for the Institute detail tabs; the data itself comes from the API.

export const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  teacher: "Teacher",
  student: "Student",
  guardian: "Guardian",
  staff: "Staff",
};
