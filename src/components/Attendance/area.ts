// Admin › Attendance area (#55): one sidebar item, the pages in a sub-nav at
// the top of each page (`AttendanceAreaNav`). Later pages (#56 Monthly sheet,
// Fines) add one line here and one key to the `attendance:area` block.
import type { Permission } from "@/types/auth";

export type AreaPage = {
  to: string;
  /** Key in `attendance:area`. */
  label: "today" | "monthly" | "fines" | "rules";
  requires: Permission;
};

export const AREA_PAGES: AreaPage[] = [
  { to: "/attendance", label: "today", requires: "attendance:read" },
  // #56
  { to: "/attendance/monthly", label: "monthly", requires: "attendance:read" },
  { to: "/attendance/fines", label: "fines", requires: "attendance:fines" },
  { to: "/attendance/rules", label: "rules", requires: "attendance:configure" },
];
