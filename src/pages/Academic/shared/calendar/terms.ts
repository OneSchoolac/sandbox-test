// Terms (phase 3, D4): form schema and helpers for the terms dialog.
import { addDays, addMonths, format, parseISO } from "date-fns";
import { z } from "zod";
import type { ApiTerm, TermBody } from "@/api/services/calendarService";

export const termsSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            name: z.string().trim().min(1, "Name the term").max(60),
            name_bn: z.string().trim().max(60),
            starts_on: z.string().min(1, "Enter a date"),
            ends_on: z.string().min(1, "Enter a date"),
          })
          .refine((t) => t.starts_on <= t.ends_on, { path: ["ends_on"], message: "Ends before it starts" })
      )
      .max(6, "At most six terms"),
  })
  .superRefine((values, ctx) => {
    const sorted = values.items
      .map((t, index) => ({ ...t, index }))
      .filter((t) => t.starts_on && t.ends_on)
      .sort((a, b) => a.starts_on.localeCompare(b.starts_on));
    sorted.forEach((t, i) => {
      if (i > 0 && t.starts_on <= sorted[i - 1].ends_on) {
        ctx.addIssue({ code: "custom", path: ["items", t.index, "starts_on"], message: `Overlaps ${sorted[i - 1].name}` });
      }
    });
  });

export type TermsValues = z.infer<typeof termsSchema>;

export const toTermValues = (terms: ApiTerm[]): TermsValues => ({
  items: terms.map((t) => ({ name: t.name, name_bn: t.name_bn ?? "", starts_on: t.starts_on, ends_on: t.ends_on })),
});

export const toTermBody = (values: TermsValues): TermBody[] =>
  values.items.map((t) => ({ ...t, name_bn: t.name_bn.trim() || null }));

/** Split the year into `count` back-to-back terms of whole months ("Term 1", "Term 2", …). */
export function splitYear(startsOn: string, endsOn: string, count: number): TermsValues {
  const start = parseISO(startsOn);
  const end = parseISO(endsOn);
  const months = Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1);
  const items: TermsValues["items"] = [];
  let from = start;
  for (let i = 0; i < count; i++) {
    const to = i === count - 1 ? end : addDays(addMonths(start, Math.round(((i + 1) * months) / count)), -1);
    items.push({ name: `Term ${i + 1}`, name_bn: "", starts_on: format(from, "yyyy-MM-dd"), ends_on: format(to, "yyyy-MM-dd") });
    from = addDays(to, 1);
  }
  return { items };
}

/** The term a day falls in, if any. */
export const termOf = <T extends ApiTerm>(terms: T[], date: string | undefined) =>
  date ? terms.find((t) => t.starts_on <= date && date <= t.ends_on) : undefined;
