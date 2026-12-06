import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import type { ApiDashboardSummary } from "@/api/services/schoolService";
import { IconInbox, IconSchool, IconUsersGroup } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

type KpiRowProps = {
  summary?: ApiDashboardSummary;
  loading: boolean;
};

export function KpiRow({ summary, loading }: KpiRowProps) {
  const remainingSeats =
    summary?.teachers.seat_limit == null
      ? null
      : Math.max(summary.teachers.seat_limit - summary.teachers.total, 0);

  const cards = [
    {
      label: "Students",
      value: summary?.students.total,
      hint: summary
        ? `+${summary.students.admitted_this_year} admitted this session`
        : "Current institute headcount",
      to: "/students" as const,
      icon: IconUsersGroup,
    },
    {
      label: "Teachers",
      value: summary?.teachers.total,
      hint:
        remainingSeats == null
          ? "No seat limit"
          : `${remainingSeats} seats left of capacity`,
      to: "/teachers" as const,
      icon: IconSchool,
    },
    {
      label: "New applications",
      value: summary?.admission_applications.new,
      hint: summary
        ? `${summary.admission_applications.waiting_review} waiting for review`
        : "Applications received this year",
      to: "/applications/overview" as const,
      icon: IconInbox,
      action: "Open",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="gap-3 py-4 shadow-xs">
            <CardHeader className="px-4">
              <div className="flex items-start justify-between gap-2">
                <CardDescription>
                  <Link to={card.to} className="hover:underline">
                    {card.label}
                  </Link>
                </CardDescription>
                <span className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-lg">
                  <Icon className="size-4" />
                </span>
              </div>
              <CardTitle className="text-3xl font-semibold tabular-nums">
                {loading ? "…" : (card.value ?? "—")}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 text-sm">
              <p className="text-muted-foreground">
                {card.hint}
                {"action" in card && card.action ? (
                  <>
                    {" · "}
                    <Link to={card.to} className="text-ring hover:underline">
                      {card.action}
                    </Link>
                  </>
                ) : null}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
