import { format, parseISO } from "date-fns";
import { useUpcoming } from "@/api/hooks/useCalendar";
import type { UpcomingItem } from "@/api/services/calendarService";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import type { Tone } from "@/lib/tones";
import { formatRange } from "@/pages/Academic/shared/calendar/utils";
import { useDateSettings } from "@/hooks/useDateSettings";
import { useInsights } from "./useInsights";

/** PRD 02 "Coming up" chips: Exam, Holiday, Deadline (+ Event, Closure, Make-up). */
const chip: Record<UpcomingItem["kind"], { label: string; tone: Tone }> = {
  exam: { label: "Exam", tone: "purple" },
  holiday: { label: "Holiday", tone: "warning" },
  vacation: { label: "Holiday", tone: "warning" },
  closure: { label: "Closure", tone: "danger" },
  staff_day: { label: "Staff day", tone: "brand" },
  short_day: { label: "Short day", tone: "brand" },
  makeup_day: { label: "Make-up day", tone: "success" },
  event: { label: "Event", tone: "teal" },
  deadline: { label: "Deadline", tone: "pink" },
};

/**
 * Home · Coming up (docs/prd/dashboard/02-home-dashboard.md): the next 30 days
 * of exams plus the published academic calendar (10-academic-calendar.md).
 */
export function UpcomingCard() {
  useDateSettings();
  const { can } = useAuth();
  const withCalendar = can("classes_subjects:read");
  const calendar = useUpcoming(30, withCalendar);
  const insights = useInsights();
  // Without calendar access, fall back to exams only.
  const query = withCalendar ? calendar : insights;
  const items: UpcomingItem[] = withCalendar
    ? (calendar.data?.items ?? [])
    : (insights.data?.upcoming ?? []).map((x) => ({
        type: "exam",
        kind: "exam",
        id: x.id,
        title: x.name,
        title_bn: null,
        starts_on: x.starts_on,
        ends_on: x.starts_on,
        is_tentative: false,
        audience: [],
      }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Coming up</CardTitle>
      </CardHeader>
      <CardContent>
        <QueryState query={query} label="what's coming up">
          {items.length ? (
            <ul className="space-y-4">
              {items.slice(0, 8).map((item) => {
                const start = parseISO(item.starts_on);
                const meta = chip[item.kind];
                const detail = [
                  item.starts_on !== item.ends_on ? formatRange(item.starts_on, item.ends_on) : null,
                  item.audience.length ? item.audience.join(", ") : null,
                  item.is_tentative ? "Tentative" : null,
                ].filter(Boolean);
                return (
                  <li key={`${item.type}-${item.id}`} className="flex items-start gap-3">
                    <time
                      dateTime={item.starts_on}
                      className="bg-muted flex w-12 shrink-0 flex-col items-center rounded-lg py-1.5 leading-none"
                    >
                      <span className="text-lg font-bold tabular-nums">{format(start, "d")}</span>
                      <span className="text-muted-foreground mt-1 text-xs uppercase">
                        {format(start, "MMM")}
                      </span>
                    </time>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.title}</p>
                      {detail.length > 0 && (
                        <p className="text-muted-foreground text-sm">{detail.join(" · ")}</p>
                      )}
                    </div>
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground">Nothing in the next 30 days.</p>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
