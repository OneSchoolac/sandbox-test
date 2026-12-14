import type { NumberGuidance as NumberGuidanceData } from "@/api/services/schoolService";

type NumberGuidanceProps = {
  kind: "admission" | "roll";
  data?: NumberGuidanceData;
  loading?: boolean;
  error?: boolean;
};

export function NumberGuidance({ kind, data, loading, error }: NumberGuidanceProps) {
  if (loading) return <p className="text-muted-foreground text-xs">Loading recent numbers…</p>;
  if (error) return <p className="text-muted-foreground text-xs">Recent numbers are unavailable. You can still enter a number.</p>;
  if (!data) return null;
  const recent = kind === "roll" ? data.recent_roll_numbers : data.recent_admission_numbers;
  return (
    <p className="text-muted-foreground text-xs">
      {kind === "roll" ? "Recent rolls in this section" : "Recent admission numbers"}: {recent.length ? recent.join(", ") : "None yet"}.
      {kind === "roll" && data.suggested_roll_number !== null ? ` Next available after the highest: ${data.suggested_roll_number}.` : ""}
      {kind === "admission" && data.suggested_admission_number ? ` Next: ${data.suggested_admission_number}.` : ""}
    </p>
  );
}
