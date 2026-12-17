// Waiver form (#56): what is waived and the form schema.
import { z } from "zod";
import type { Fine } from "@/api/services/attendanceService";

/** One fine, a student's month or (admin only) a section's month. */
export type WaiverTarget =
  | { kind: "fine"; fine: Fine }
  | { kind: "student"; studentId: string; month: string; owed: number }
  | {
      kind: "section";
      sectionId: string;
      label: string;
      month: string;
      owed: number;
    };

export const waiverSchema = (messages: { amount: string; reason: string }) =>
  z.object({
    amount: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[1-9]\d*$/.test(v), messages.amount),
    reason: z.string().trim().min(1, messages.reason).max(500),
  });

export type WaiverValues = z.infer<ReturnType<typeof waiverSchema>>;

export const owedOf = (fines: Fine[]) =>
  fines.reduce((sum, f) => sum + f.due, 0);
