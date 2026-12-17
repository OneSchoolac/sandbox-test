import Button from "@/components/common/Button";
import { can, useMe } from "@/api/hooks/useMe";
import { useDashboardSummary } from "@/api/hooks/useSchool";
import { IconBellPlus, IconUserPlus } from "@tabler/icons-react";
import { format } from "date-fns";
import { Link } from "@tanstack/react-router";
import { ActivityCard } from "./ActivityCard";
import { AttendanceLiveCard } from "./AttendanceLiveCard";
import { AttentionCard } from "./AttentionCard";
import { KpiRow } from "./KpiRow";
import { ResultCard } from "./ResultCard";
import FamilyHomePage from "@/pages/Family/FamilyHomePage";
import { TeacherHome } from "./TeacherHome";
import { UpcomingCard } from "./UpcomingCard";

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const now = new Date();
  const { data: me } = useMe();
  const { data: summary, isPending, isError } = useDashboardSummary(me?.role === "admin");
  const firstName = me?.user.name.trim().split(/\s+/)[0] || "there";
  const instituteName = me?.institute?.name || "your school";
  // The cards below read admin-only data; a teacher gets their own home.
  // Families get their own home (family-dashboard spec), never this layout.
  if (me?.role === "guardian" || me?.role === "student") return <FamilyHomePage />;
  if (me?.role === "teacher") return <TeacherHome greeting={`${greeting(now)}, ${firstName}`} />;

  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{greeting(now)}, {firstName}</h1>
          <p className="text-muted-foreground mt-1 text-sm">Here’s what’s happening at {instituteName} today · {format(now, "EEEE, d MMM yyyy")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild><Link to="/students"><IconUserPlus />Add student</Link></Button>
          <Button asChild><Link to="/notices"><IconBellPlus />Publish notice</Link></Button>
        </div>
      </header>
      {isError ? <p role="alert" className="text-destructive text-sm">Dashboard summary could not be loaded. Refresh to try again.</p> : null}
      <KpiRow summary={summary} loading={me?.role === "admin" && isPending} />
      {can(me, "attendance:read") && <AttendanceLiveCard />}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <AttentionCard summary={summary} />
        <ResultCard />
        <UpcomingCard />
      </div>
      <ActivityCard />
    </div>
  );
}
