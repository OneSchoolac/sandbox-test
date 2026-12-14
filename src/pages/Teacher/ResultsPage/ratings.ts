import type { MarkRating } from "@/api/services/assessmentsService";

/** Pre-primary report card scale (PRD 11 step 5). Fixed for now (SQ3). */
export const RATINGS: { value: MarkRating; label: string }[] = [
  { value: "excellent", label: "Excellent" },
  { value: "very_good", label: "Very good" },
  { value: "good", label: "Good" },
  { value: "needs_improvement", label: "Needs improvement" },
];

export const ratingLabel = (value: string | null | undefined) =>
  RATINGS.find((r) => r.value === value)?.label ?? null;
