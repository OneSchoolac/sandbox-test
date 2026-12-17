import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { IconAward, IconFileText, IconUsersGroup } from "@tabler/icons-react";
import { apiClient } from "@/api/clients/apiClient";
import { useMyRollCallsToday } from "@/api/hooks/useAttendance";
import { can, useMe } from "@/api/hooks/useMe";
import { useWeek } from "@/api/hooks/useRoutine";
import { useTeachingOverview } from "@/api/hooks/useSchool";
import { getTeacherResults } from "@/api/services/assessmentsService";
import { dashboardSettingsKeys, getMyDashboardSettings } from "@/api/services/dashboardSettingsService";
import { call } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { toneDotClass, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { AttendanceLivePanel } from "./MyToday/AttendanceLivePanel";
import { FinishToday } from "./MyToday/FinishToday";
import { MyTodayPanel } from "./MyToday/MyTodayPanel";
import { StillHereDialog } from "./MyToday/StillHereDialog";
import { useLiveRefresh } from "./MyToday/useLiveRefresh";
import { DEFAULT_REFRESH_SECONDS, finishItems, IDLE_AFTER_MS } from "./MyToday/utils";

type Bell = { items: { id: string; text: string; tone: "info" | "success" | "warning" | "danger"; href: string | null; created_at: string; read_at: string | null }[]; unread_count: number };

/** Teacher home. No Figma frame: "My Today" (today's periods, cover, what's
 * next) leads, per docs/hackathons/teacher-dashboard-01/sprint-scope.md; the
 * classes summary, result work and bell follow. Only teacher-readable data. */
export function TeacherHome({ greeting }: { greeting: string }) {
  const { data: me } = useMe();
  const navigate = useNavigate();
  const results = useQuery({ queryKey: ["teacher-results"], queryFn: () => getTeacherResults() });
  const teaching = useTeachingOverview();
  // Same key as the topbar bell, so both share one request.
  const bell = useQuery({ queryKey: ["school-notifications", me?.active_membership_id], enabled: !!me, queryFn: () => call<Bell>(apiClient.get("/notifications")) });
  const exams = results.data?.exams ?? [];
  const toFinish = finishItems(exams);
  const week = useWeek("me");
  const rollCalls = useMyRollCallsToday(can(me, "attendance:record"));
  const { refetch: refetchWeek } = week;
  const { refetch: refetchRollCalls } = rollCalls;
  const { refetch: refetchResults } = results;
  const { refetch: refetchBell } = bell;
  // Owner-configured: the school's override, else the platform default.
  const settings = useQuery({ queryKey: dashboardSettingsKeys.me, queryFn: getMyDashboardSettings, staleTime: 10 * 60_000 });
  const live = useLiveRefresh({
    intervalSeconds: settings.data?.refresh_seconds ?? DEFAULT_REFRESH_SECONDS,
    idleMs: IDLE_AFTER_MS,
    onRefresh: useCallback(() => {
      void refetchWeek();
      void refetchResults();
      void refetchBell();
      if (can(me, "attendance:record")) void refetchRollCalls();
    }, [refetchWeek, refetchResults, refetchBell, refetchRollCalls, me]),
  });

  return <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight">{greeting}</h1>
      <p className="text-muted-foreground mt-1 text-sm">Your day at {me?.institute?.name || "your school"}.</p>
    </header>
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
      <div className={cn("min-w-0", toFinish.length ? "xl:col-span-2" : "xl:col-span-3")}><MyTodayPanel week={week} now={live.now} paused={live.paused} onResume={live.resume} rollCalls={rollCalls.data} /></div>
      {toFinish.length > 0 && <FinishToday items={toFinish} />}
    </div>
    {can(me, "attendance:record") && <AttendanceLivePanel />}
    <section className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold"><IconUsersGroup className="size-5" />My classes</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {teaching.data?.year
            ? `${teaching.data.classes.length} ${teaching.data.classes.length === 1 ? "class" : "classes"} · ${teaching.data.classes.filter((item) => item.is_class_teacher).length} as class teacher${teaching.data.departments.length ? ` · Head of ${teaching.data.departments.map((item) => item.name).join(", ")}` : ""}`
            : teaching.isError ? "Couldn’t load your classes." : "See your teaching and class-teacher assignments."}
        </p>
      </div>
      <Button variant="outline" size="sm" asChild><Link to="/my-classes">View my classes</Link></Button>
    </section>
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      <section className="bg-card rounded-xl border xl:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b p-5">
          <div><h2 className="font-semibold">Result entry</h2><p className="text-muted-foreground mt-1 text-sm">Exams with papers you mark. Submit each paper when every mark is in.</p></div>
          <div className="flex gap-2"><Button variant="outline" size="sm" asChild><Link to="/exams"><IconFileText />Exams</Link></Button><Button size="sm" asChild><Link to="/marks-entry"><IconAward />Enter marks</Link></Button></div>
        </div>
        <QueryState query={results} label="result entry" loadingClassName="h-40">
          {exams.length === 0 ? <p className="text-muted-foreground p-8 text-center text-sm">No exam has papers for you yet.</p> : <ul className="divide-y">{exams.slice(0, 5).map((exam) => {
            const waiting = exam.papers - exam.submitted_papers;
            return <li key={exam.id} className="flex flex-wrap items-center gap-4 px-5 py-4 text-sm">
              <div className="min-w-0 flex-1"><p className="font-medium">{exam.name}</p><p className="text-muted-foreground">{exam.entered} of {exam.total} marks entered · {exam.submitted_papers} of {exam.papers} papers submitted{exam.reopened_papers ? ` · ${exam.reopened_papers} reopened` : ""}</p></div>
              <StatusBadge tone={exam.status === "published" ? "success" : exam.reopened_papers ? "purple" : waiting ? "warning" : "success"} dot>{exam.status === "published" ? "Published" : exam.reopened_papers ? "Correction needed" : waiting ? `${waiting} to submit` : "All submitted"}</StatusBadge>
            </li>;
          })}</ul>}
        </QueryState>
      </section>
      <section className="bg-card rounded-xl border">
        <div className="border-b p-5"><h2 className="font-semibold">Notifications</h2><p className="text-muted-foreground mt-1 text-sm">{bell.data?.unread_count ? `${bell.data.unread_count} unread` : "Mark changes and reopened papers"}</p></div>
        <QueryState query={bell} label="notifications" loadingClassName="h-40">
          {(bell.data?.items.length ?? 0) === 0 ? <p className="text-muted-foreground p-8 text-center text-sm">You’re all caught up.</p> : <ul className="divide-y">{bell.data!.items.slice(0, 5).map((item) => {
            const tone: Tone = item.tone === "info" ? "brand" : item.tone;
            const body = <><span className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.read_at ? "bg-muted-foreground/30" : toneDotClass[tone])} /><span className="grid gap-1"><span className="leading-snug">{item.text}</span><span className="text-muted-foreground text-xs">{new Date(item.created_at).toLocaleString()}</span></span></>;
            return <li key={item.id}>{item.href?.startsWith("/") && !item.href.startsWith("//")
              ? <button type="button" onClick={() => navigate({ href: item.href! })} className="hover:bg-muted/50 flex w-full items-start gap-3 px-5 py-3 text-left text-sm">{body}</button>
              : <div className="flex items-start gap-3 px-5 py-3 text-sm">{body}</div>}</li>;
          })}</ul>}
        </QueryState>
      </section>
    </div>
    <StillHereDialog open={live.askIdle} onContinue={live.resume} onDismiss={live.dismiss} />
  </div>;
}
