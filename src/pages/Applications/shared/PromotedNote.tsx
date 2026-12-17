import type { ApiAcademicYear, ApiSection } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { nextOpenYear } from "./utils";

/**
 * Explains sections that can't take new students: their class finished its
 * year end, so its rolls stay with the promoted students. New students go
 * into the next year's section, where the same rolls are free.
 */
export function PromotedNote({
  sections,
  years,
  yearId,
  onPickYear,
}: {
  sections: ApiSection[];
  years: ApiAcademicYear[];
  yearId: string;
  onPickYear: (yearId: string) => void;
}) {
  if (!sections.some((item) => item.promoted)) return null;
  const year = years.find((item) => item.id === yearId);
  const next = nextOpenYear(years, yearId);
  return (
    <div className="bg-muted/40 text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2 text-xs">
      <p className="min-w-0 flex-1">
        Classes marked “year end done” have promoted their students
        {year ? ` in ${year.name}` : ""}.{" "}
        {next
          ? `Enroll new students into ${next.name}.`
          : "Add the next academic year to enroll new students."}
      </p>
      {next && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onPickYear(next.id)}
        >
          Switch to {next.name}
        </Button>
      )}
    </div>
  );
}
