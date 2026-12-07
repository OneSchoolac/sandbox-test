import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import ChartContainer from "@/components/common/Chart/ChartContainer";
import type { ChartConfig } from "@/components/common/Chart/type";
import { cn } from "@/lib/utils";
import { toneTextClass } from "@/lib/tones";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis } from "recharts";
import type { Institute } from "../../InstitutesPage/type";
import { plural } from "../../shared/format";
import { planMeta } from "../../shared/plans";
import {
  useInstituteDepartments,
  useInstituteOverview,
} from "@/api/hooks/usePlatform";
import { QueryState } from "@/components/QueryState";
import { parseISO } from "date-fns";
import { TabLink } from "./TabLink";

const n = new Intl.NumberFormat("en-US").format;

/** Four KPIs in one card with dividers (Figma 01.1.00). */
export function InstituteStatStrip({ institute }: { institute: Institute }) {
  const seats = planMeta[institute.plan].teacherSeats;
  const roles = useInstituteOverview(institute.id).data?.roles;
  const accounts = roles
    ? Object.values(roles).reduce((sum, count) => sum + count, 0)
    : null;
  const stats = [
    {
      label: "Students",
      value: n(institute.students),
      hint: "On the roll · unlimited on plan",
    },
    {
      label: "Teachers",
      value: n(institute.teachers),
      hint: seats
        ? `${Math.max(seats - institute.teachers, 0)} seats left of ${seats}`
        : "No seat limit on this plan",
    },
    {
      label: "Staff",
      value: n(institute.staff),
      hint: roles ? `${roles.admin} admins · ${roles.staff} office` : "—",
    },
    {
      label: "User accounts",
      value: accounts === null ? "—" : n(accounts),
      hint: `${n(institute.onlineNow)} online now`,
      hintClassName: toneTextClass.success,
    },
  ];

  return (
    <Card className="grid grid-cols-2 gap-0 py-0 shadow-xs md:grid-cols-4 md:divide-x">
      {stats.map((stat) => (
        <div key={stat.label} className="flex flex-col gap-1.5 p-5">
          <p className="text-muted-foreground text-sm">{stat.label}</p>
          <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
          <p
            className={cn("text-muted-foreground text-xs", stat.hintClassName)}
          >
            {stat.hint}
          </p>
        </div>
      ))}
    </Card>
  );
}

/** Departments at a glance; the full class table is on the Departments tab. */
export function DepartmentsSummaryCard({
  instituteId,
}: {
  instituteId: string;
}) {
  const query = useInstituteDepartments(instituteId);
  const departments = query.data?.items ?? [];
  const year = query.data?.academic_year;

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Departments</CardTitle>
        <CardDescription>
          Set up by the institute admin{year ? ` · ${year.name}` : ""}
        </CardDescription>
        <CardAction>
          <TabLink instituteId={instituteId} tab="departments">
            View classes
          </TabLink>
        </CardAction>
      </CardHeader>
      <CardContent>
        <QueryState query={query} label="departments" loadingClassName="h-16">
          {departments.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No departments yet. They appear here once the admin sets up
              classes in their console.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department) => (
                <div
                  key={department.id ?? "none"}
                  className="bg-muted/50 rounded-lg px-4 py-3"
                >
                  <p className="truncate text-sm font-semibold">
                    {department.name ?? "Other classes"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {plural(department.classes.length, "class")} ·{" "}
                    {plural(department.students, "student")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}

const chartConfig = {
  logins: { label: "Logins", color: "var(--color-ring)" },
} satisfies ChartConfig;

export function DailyLoginsCard({ instituteId }: { instituteId: string }) {
  const overview = useInstituteOverview(instituteId);
  const chartData = (overview.data?.logins ?? []).map((item) => {
    const weekday = parseISO(item.date).getDay();
    return {
      day: item.label,
      logins: item.logins,
      // Friday and Saturday are the school weekend in Bangladesh.
      holiday: weekday === 5 || weekday === 6,
    };
  });
  const schoolDays = chartData.filter((item) => !item.holiday);
  const total = chartData.reduce((sum, item) => sum + item.logins, 0);
  const average = schoolDays.length
    ? Math.round(
        schoolDays.reduce((sum, item) => sum + item.logins, 0) /
          schoolDays.length
      )
    : 0;

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Daily logins</CardTitle>
        <CardDescription>
          Last 14 days · all roles · Fridays and Saturdays are school holidays
        </CardDescription>
        <CardAction className="flex gap-8">
          <div>
            <p className="text-2xl font-bold tabular-nums">{n(average)}</p>
            <p className="text-muted-foreground text-xs">avg per school day</p>
          </div>
          <div>
            <p className="text-2xl font-bold tabular-nums">{n(total)}</p>
            <p className="text-muted-foreground text-xs">total</p>
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <QueryState
          query={overview}
          label="daily logins"
          loadingClassName="h-56"
        >
          <ChartContainer config={chartConfig} className="aspect-auto h-56">
            <BarChart data={chartData} margin={{ top: 20, left: 0, right: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={false} />
              <Bar dataKey="logins" radius={[4, 4, 0, 0]} minPointSize={2}>
                {chartData.map((item, index) => (
                  <Cell
                    key={item.day}
                    fill={
                      item.holiday
                        ? "var(--color-border)"
                        : "var(--color-logins)"
                    }
                    fillOpacity={
                      index === chartData.length - 1 || item.holiday ? 1 : 0.45
                    }
                  />
                ))}
                <LabelList
                  dataKey="logins"
                  position="top"
                  className="fill-muted-foreground"
                  fontSize={11}
                  formatter={(value: number) => (value === 0 ? "—" : value)}
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </QueryState>
      </CardContent>
    </Card>
  );
}
