import { useSchoolMutation, useYearEnd } from "@/api/hooks/useSchool";
import { useSessionFromUrl } from "@/hooks/useSession";
import {
  updateAcademicYear,
  type RollMethod,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconArrowLeft } from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { CopySections } from "../shared/CopySections";
import { ClassProgress } from "./components/ClassProgress";
import { SectionDecisions } from "./components/SectionDecisions";

export type YearEndSearch = { year?: string; section?: string };

const route = getRouteApi("/students/year-end");

const ROLL_METHODS: { value: RollMethod; label: string }[] = [
  { value: "merit", label: "By merit (annual exam position)" },
  { value: "readmission", label: "By re-admission order" },
];

/**
 * Year end, class by class (docs/prd/dashboard/12-year-end-and-new-session.md §4.3):
 * every student of a year gets a decision — promote, keep back, graduate or left —
 * before the year can close. No Figma frame; production-adapted.
 */
export default function YearEndPage() {
  const search = route.useSearch();
  // The session in the top bar is the year being decided (`?year=` switches it).
  const navigate = route.useNavigate();
  const session = useSessionFromUrl(search.year);
  const items = [...session.years].sort((a, b) =>
    a.starts_on.localeCompare(b.starts_on)
  );
  const yearId = session.year?.id;
  // An earlier session with students still to decide: offer to switch to it.
  const earlier = items.find(
    (year) =>
      (year.undecided_students ?? 0) > 0 &&
      session.year &&
      year.starts_on < session.year.starts_on
  );
  const overview = useYearEnd(yearId);
  const data = overview.data;
  const target = data?.target ?? null;
  const sectionIds = new Set(
    data?.classes.flatMap((c) => c.sections.map((s) => s.id))
  );
  const sectionId =
    search.section && sectionIds.has(search.section)
      ? search.section
      : undefined;

  const setRollMethod = useSchoolMutation({
    mutationFn: (method: RollMethod) =>
      updateAcademicYear(target?.id ?? "", { roll_method: method }),
    success: (year) =>
      `Rolls in ${year.name}: ${year.roll_method === "readmission" ? "by re-admission order" : "by merit"}`,
  });

  return (
    <Page>
      <PageHeader
        title="Year end"
        description="Decide every student's next step: promote, keep back, graduate or mark as left. Students who failed and repeat the class are kept back. A year closes once everyone has a decision."
        actions={
          <Button variant="outline" size="lg" className="px-4" asChild>
            <Link to="/students">
              <IconArrowLeft />
              Students
            </Link>
          </Button>
        }
      />

      {earlier && (
        <div
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg p-3 text-sm",
            toneClass.warning
          )}
        >
          <span className="flex-1">
            Session {earlier.name} still has {earlier.undecided_students}{" "}
            student{earlier.undecided_students === 1 ? "" : "s"} without a
            decision.
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => session.setYearId(earlier.id)}
          >
            Switch to {earlier.name}
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">Session</span>
          <p className="flex h-9 items-center text-sm">
            <strong>{session.year?.name ?? "—"}</strong>
            {session.year?.undecided_students ? (
              <span className="text-muted-foreground ml-2">
                {session.year.undecided_students} to decide
              </span>
            ) : null}
            <span className="text-muted-foreground ml-2 text-xs">
              (change it in the top bar)
            </span>
          </p>
        </div>
        {target && (
          <div className="grid gap-1.5">
            <Label htmlFor="year-end-rolls">Rolls in {target.name}</Label>
            <Select
              value={target.roll_method}
              disabled={setRollMethod.isPending || target.status === "closed"}
              onValueChange={(value) =>
                setRollMethod.mutate(value as RollMethod)
              }
            >
              <SelectTrigger id="year-end-rolls" className="w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLL_METHODS.map((method) => (
                  <SelectItem key={method.value} value={method.value}>
                    {method.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <QueryState query={overview} label="year end" loadingClassName="h-64">
        {data && (
          <div className="flex flex-col gap-4">
            {!target && (
              <p className={cn("rounded-lg p-3 text-sm", toneClass.warning)}>
                There is no year after {data.year.name} yet. Create it in{" "}
                <Link to="/calendar" className="font-semibold underline">
                  Academic calendar
                </Link>{" "}
                so students have somewhere to go.
              </p>
            )}
            {target && target.sections === 0 && (
              <CopySections targetYearId={target.id} />
            )}
            {target?.roll_method === "readmission" && (
              <p className={cn("rounded-lg p-3 text-sm", toneClass.brand)}>
                Rolls in {target.name} go by re-admission order: promoted and
                kept-back students are placed in a section when they re-admit,
                first to apply gets roll 1. You can still place a student now by
                picking a section.
              </p>
            )}
            {data.undecided === 0 && data.classes.length > 0 && (
              <p className={cn("rounded-lg p-3 text-sm", toneClass.success)}>
                Everyone in {data.year.name} has a decision.
                {data.year.status !== "closed" && !data.year.is_current && (
                  <>
                    {" "}
                    You can close {data.year.name} in{" "}
                    <Link to="/calendar" className="font-semibold underline">
                      Academic calendar
                    </Link>
                    .
                  </>
                )}
              </p>
            )}
            <div className="grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
              <ClassProgress
                classes={data.classes}
                selected={sectionId}
                onSelect={(id) => void navigate({ search: { section: id } })}
              />
              {sectionId && yearId ? (
                <SectionDecisions
                  key={sectionId}
                  yearId={yearId}
                  sectionId={sectionId}
                />
              ) : (
                <div className="text-muted-foreground grid min-h-48 place-items-center rounded-xl border border-dashed p-6 text-center text-sm">
                  {data.classes.length
                    ? "Pick a class section to decide its students."
                    : `${data.year.name} has no class sections.`}
                </div>
              )}
            </div>
          </div>
        )}
      </QueryState>
    </Page>
  );
}
