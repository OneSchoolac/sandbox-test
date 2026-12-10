import { IconPencil } from "@tabler/icons-react";
import type { TermStats } from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { ProgressBar } from "@/components/ProgressBar";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRange } from "@/pages/Academic/shared/calendar/utils";

type TermsCardProps = {
  terms: TermStats[];
  onEdit?: () => void;
};

/** The year's terms and their school days (everyone). */
export function TermsCard({ terms, onEdit }: TermsCardProps) {
  return (
    <Card className="gap-3 px-6 py-4 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Terms</h2>
        {onEdit && (
          <Button variant="outline" size="sm" onClick={onEdit}>
            <IconPencil />
            {terms.length ? "Edit terms" : "Set up terms"}
          </Button>
        )}
      </div>
      {terms.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No terms. Add them if your school reports by term or semester.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {terms.map((t) => (
            <li key={t.id} className="grid gap-2 rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{t.name}</span>
                {t.name_bn && <span className="text-muted-foreground">{t.name_bn}</span>}
                {t.is_current && <StatusBadge tone="success">Current</StatusBadge>}
              </div>
              <span className="text-muted-foreground tabular-nums">{formatRange(t.starts_on, t.ends_on)}</span>
              <span className="tabular-nums">
                {t.school_days} school days
                {t.is_current && ` · ${t.school_days_done} done`}
              </span>
              {t.is_current && t.school_days > 0 && (
                <ProgressBar
                  size="sm"
                  value={(t.school_days_done / t.school_days) * 100}
                  label={`${t.name}: ${t.school_days_done} of ${t.school_days} school days done`}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
