export const instituteTabs = [
  "overview",
  "users",
  "departments",
  "payments",
  "features",
  "documents",
] as const;

export type InstituteTab = (typeof instituteTabs)[number];

export type InstituteDetailSearch = { tab?: InstituteTab };

export type UserRole = "admin" | "teacher" | "student" | "guardian" | "staff";

export type LoginRecord = {
  id: string;
  name: string;
  initials: string;
  role: UserRole;
  action: string;
  login: string;
  /** null while the session is still active. */
  logout: string | null;
  device: string;
  day: "today" | "yesterday" | "earlier";
};

export type DepartmentClass = {
  name: string;
  sections: number;
  students: number;
  teacher: string;
};

export type Department = {
  name: string;
  classesLabel: string;
  students: number;
  teachers: number;
  head: string;
  classes: DepartmentClass[];
};

export type InvoiceStatus = "upcoming" | "paid" | "failed";

export type Invoice = {
  invoice: string;
  description: string;
  date: string;
  method: "bank" | "bkash" | "nagad" | null;
  amount: number;
  status: InvoiceStatus;
};

export type DocumentStatus = "verified" | "expiring" | "pending";

export type InstituteDocument = {
  id: string;
  type: string;
  name: string;
  uploaded: string;
  expires: string | null;
  /** True when the file never expires (shown as "No expiry"). */
  noExpiry?: boolean;
  size: string;
  status: DocumentStatus;
  statusLabel: string;
};
