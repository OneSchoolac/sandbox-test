// Shared bits for the Owner's holiday templates (PRD 10, D1).
import { z } from "zod";
import type { TemplateLevel } from "@/api/services/holidayTemplateService";

export const levelOptions: { value: TemplateLevel; label: string }[] = [
  { value: "primary", label: "Primary" },
  { value: "secondary", label: "Secondary" },
  { value: "college", label: "College" },
  { value: "madrasah", label: "Madrasah" },
];

export const levelLabel = (level: string) => levelOptions.find((o) => o.value === level)?.label ?? level;

export const templateSchema = z.object({
  name: z.string().trim().min(1, "Give the list a name").max(120),
  year: z.string().regex(/^\d{4}$/, "Enter a year, e.g. 2027"),
  level: z.string().min(1, "Choose a level"),
  reference: z.string().max(120),
  note: z.string().max(500),
});

export type TemplateValues = z.infer<typeof templateSchema>;
