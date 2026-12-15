import { useFamilyHome } from "@/api/hooks/useFamily";
import { useMe } from "@/api/hooks/useMe";
import { useTranslation } from "react-i18next";
import { OverviewSections, OverviewSkeleton } from "../../shared/Overview";
import { Greeting } from "./Greeting";
import { HomeError } from "./HomeError";

/** Student home (FD-S-01…13): Greeting → Today → Upcoming → Notices. No
 * switcher and never teacher notes. */
export function StudentHome() {
  const { t } = useTranslation("family");
  const { data: me } = useMe();
  const home = useFamilyHome(me?.active_membership_id);
  return (
    <>
      {/* Pip lives in Milestones (fresh) or the empty Progress state. */}
      <Greeting intro={t("home.studentIntro")} pip={false} />
      {home.isError ? (
        <HomeError onRetry={() => void home.refetch()} />
      ) : home.data?.role === "student" ? (
        <OverviewSections data={home.data} />
      ) : (
        <OverviewSkeleton />
      )}
    </>
  );
}
