import { useMe } from "@/api/hooks/useMe";
import { useFamilyHome } from "@/api/hooks/useFamily";
import { useDelight } from "@/components/delight/useDelight";
import { Mascot } from "@/components/Mascot";
import { Navigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ChildCard, ChildCardSkeleton } from "./ChildCard";
import { Greeting } from "./Greeting";
import { HomeError } from "./HomeError";

/**
 * Guardian home (FD-G-01…04): "All children", one card per child in the
 * child's colour; 1/2/3 columns at 375/768/1280. One child goes straight to
 * that child's view (FD-G-03).
 */
export function GuardianHome() {
  const { t } = useTranslation("family");
  const { data: me } = useMe();
  const delight = useDelight();
  const home = useFamilyHome(me?.active_membership_id);
  const children = home.data?.role === "guardian" ? home.data.children : [];

  if (home.data && children.length === 1) {
    return (
      <Navigate
        to="/children/$studentId"
        params={{ studentId: children[0].id }}
        replace
      />
    );
  }
  const empty = !!home.data && children.length === 0;
  return (
    <>
      {/* Pip only on a day with a fresh milestone; the empty state has its own. */}
      <Greeting
        intro={t("home.guardianIntro")}
        pip={!empty && children.some((c) => c.milestones_today > 0)}
      />
      {home.isError ? (
        <HomeError onRetry={() => void home.refetch()} />
      ) : (
        <section aria-labelledby="all-children" className="grid gap-3">
          <h2 id="all-children" className="sr-only">
            {t("children.title")}
          </h2>
          {empty ? (
            <div className="bg-card flex items-center gap-4 rounded-xl border p-5">
              {delight.playful && <Mascot pose="wave" size="sm" />}
              <p className="text-muted-foreground text-sm">
                {t("children.noneLinked")}
              </p>
            </div>
          ) : (
            <ul
              className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
              aria-busy={home.isPending}
            >
              {home.isPending
                ? [0, 1].map((i) => (
                    <li key={i}>
                      <ChildCardSkeleton />
                    </li>
                  ))
                : children.map((child) => (
                    <li key={child.id}>
                      <ChildCard child={child} />
                    </li>
                  ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
