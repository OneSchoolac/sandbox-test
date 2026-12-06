export type PlanName = "Basic" | "Standard" | "Premium";

export type DueItem = {
  /** The institute's id (one row per institute owing money). */
  id: string;
  institute: string;
  /** Plan label, e.g. "Standard". */
  plan: PlanName | string;
  district: string;
  amount: number;
  /** ISO date. */
  dueDate: string;
  /** Positive = days late, negative = days until due. */
  daysLate: number;
  lastReminder: string | null;
  /** Oldest open invoice number, and how many are open. */
  invoice?: string;
  invoices?: number;
};

export type PaymentMethod = "bank" | "bkash" | "nagad" | "cash";

export type PaymentStatus = "paid" | "verifying" | "failed";

export type Payment = {
  id: string;
  /** null for an advance payment (docs/adr/0002). */
  invoice: string | null;
  institute: string;
  instituteId: string;
  /** ISO date. */
  date: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  /** What the payment covers, e.g. "Annual subscription renewal". */
  description: string;
  transactionId?: string;
  /** Mobile wallet number the money came from (bKash / Nagad). */
  senderNumber?: string;
  /** "3:42 pm" — shown in the drawer timeline. */
  time?: string;
  /** Name of an attached receipt or bank slip. */
  receiptName?: string;
};

export type MonthlyCollection = {
  /** Axis label, e.g. "Nov". */
  month: string;
  /** Header label, e.g. "November 2026". */
  label: string;
  /** Collected amount in lakh taka. */
  lakh: number;
  payments: number;
};

export type DueFilter = "all" | "overdue" | "due-soon";

export type NoticeType = "reminder" | "urgent";

export type NoticeChannel = "email" | "sms";

/** Which overlay is open on the Payments page (Figma 04.01 – 04.04). */
export type PaymentsDialog =
  | { kind: "export" }
  | { kind: "record"; dueId?: string }
  | { kind: "invoice"; paymentId: string }
  | {
      kind: "send";
      type: NoticeType;
      channels: NoticeChannel[];
      message: string;
    };
