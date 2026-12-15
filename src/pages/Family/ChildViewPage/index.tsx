import { useFamilyHome, useStudentOverview } from "@/api/hooks/useFamily";
import { useMe } from "@/api/hooks/useMe";
import Page from "@/components/Page";
import { IconChevronLeft } from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChildIdentity } from "../FamilyHomePage/components/ChildCard";
import { HomeError } from "../FamilyHomePage/components/HomeError";
import { OverviewSections, OverviewSkeleton } from "../shared/Overview";
import { ChildSwitcher } from "./components/ChildSwitcher";

const route = getRouteApi("/children/$studentId");

/**
 * One child's view (FD-G-13…18): its own URL; back to "All children" and a
 * colour-coded switcher when there are siblings; Today → Upcoming → Notices,
 * teacher notes the school shares with guardians, and links.
 */
export default function ChildViewPage() {
  const { t } = useTranslation("family");
  const { studentId } = route.useParams();
  const { data: me } = useMe();
  const home = useFamilyHome(me?.active_membership_id);
  const view = useStudentOverview(me?.active_membership_id, studentId);
  const siblings = home.data?.role === "guardian" ? home.data.children : [];

  return (
    <Page className="mx-auto w-full max-w-6xl">
      {siblings.length > 1 && (
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="text-muted-foreground hover:text-foreground -ml-1 flex min-h-11 items-center gap-1 text-sm font-medium"
          >
            <IconChevronLeft className="size-4" />
            {t("children.title")}
          </Link>
          <ChildSwitcher current={studentId} siblings={siblings} />
        </div>
      )}
      {view.isError ? (
        <HomeError onRetry={() => void view.refetch()} />
      ) : view.isPending ? (
        <OverviewSkeleton />
      ) : (
        <>
          <ChildIdentity child={view.data.me} as="h1" />
          <OverviewSections data={view.data} />
        </>
      )}
    </Page>
  );
}
