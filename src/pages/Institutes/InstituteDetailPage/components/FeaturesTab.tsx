import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Switch } from "@/components/common/Switch";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import { IconArrowRight, IconCircleCheck } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type {
  Institute,
  InstituteFeature,
  InstituteProfile,
} from "../../InstitutesPage/type";
import { featureMeta } from "../../shared/profiles";
import { useInstituteSubjects } from "@/api/hooks/usePlatform";
import { QueryState } from "@/components/QueryState";
import { useFeatureToggle } from "../useFeatureToggle";
import { AdmissionFormCard } from "./OverviewSideCards";
import { DashboardRefreshCard } from "./DashboardRefreshCard";
import { RoutineRulesCard } from "./RoutineRulesCard";

type FeaturesTabProps = { institute: Institute; profile: InstituteProfile };

// Figma 01.1.04 · Features & forms.
export function FeaturesTab({ institute, profile }: FeaturesTabProps) {
  const { toggle, pending } = useFeatureToggle(institute);
  const subjects = useInstituteSubjects(institute.id);
  const subjectsInUse = subjects.data ?? [];

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
      <Card className="gap-0 py-0 shadow-xs">
        <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
          <CardTitle className="text-base">Features</CardTitle>
          <CardDescription>
            Turning a feature off hides it for everyone at this institute. No
            data is deleted.
          </CardDescription>
        </CardHeader>
        <ul className="divide-y">
          {(Object.keys(featureMeta) as InstituteFeature[]).map((key) => {
            const on = profile.features[key];
            return (
              <li key={key} className="flex items-center gap-4 px-6 py-5">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    on ? toneClass.success : toneClass.neutral
                  )}
                >
                  <IconCircleCheck className="size-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{featureMeta[key].label}</p>
                  <p className="text-muted-foreground text-sm">
                    {featureMeta[key].description}
                  </p>
                </div>
                <span className="text-muted-foreground w-7 text-sm">
                  {on ? "On" : "Off"}
                </span>
                <Switch
                  checked={on}
                  disabled={pending === key}
                  onCheckedChange={(next) => toggle(key, next)}
                  aria-label={featureMeta[key].label}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="flex flex-col gap-6">
      <AdmissionFormCard institute={institute} profile={profile} />
      <RoutineRulesCard institute={institute} />
      <DashboardRefreshCard institute={institute} />
      <Card className="gap-4 py-6 shadow-xs">
        <CardHeader className="gap-1">
          <CardTitle className="text-base">Subjects in use</CardTitle>
          <CardDescription>
            {subjectsInUse.length} subjects picked by the admin from the
            directory
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <QueryState query={subjects} label="subjects" loadingClassName="h-24">
            {subjectsInUse.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                The admin hasn’t picked any subjects yet.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {subjectsInUse.map((subject) => (
                  <li key={subject.id}>
                    <StatusBadge className="rounded-md px-2.5 py-1 text-sm font-medium">
                      {subject.name}
                    </StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </QueryState>
          <Link
            to="/subjects"
            className="text-ring inline-flex items-center gap-1 text-sm font-semibold hover:underline"
          >
            Open Subjects Directory
            <IconArrowRight className="size-4" />
          </Link>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
