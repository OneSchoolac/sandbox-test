import { useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { IconChevronLeft } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { useRollCall } from "@/api/hooks/useAttendance";
import { useMe } from "@/api/hooks/useMe";
import {
  rollCallStatusText,
  rollCallSubject,
  rollCallTitle,
  rollCallTone,
} from "@/components/Attendance/rollCall";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { Register } from "./components/Register";
import { draftKey, readDraft } from "./draft";

const route = getRouteApi("/attendance/roll-calls/$key");

/** Teacher › Attendance › one roll call's register. Works from the phone's
 * draft when the list can't be loaded (a dropped connection). */
export default function RegisterPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const { key } = route.useParams();
  const { data: me } = useMe();
  const storageKey = draftKey(me?.active_membership_id ?? "me", key);
  const [draft] = useState(() => readDraft(storageKey));
  const query = useRollCall(key);
  const rollCall = query.data ?? draft?.base;
  const closed = rollCall?.status === "closed";

  return (
    <Page className="pb-0">
      {/* The admin arrives from the monthly sheet (corrections, past days, #56). */}
      <Link
        to={me?.role === "admin" ? "/attendance/monthly" : "/attendance/roll-calls"}
        className="text-muted-foreground hover:text-foreground -mb-3 inline-flex w-fit items-center gap-1 text-sm"
      >
        <IconChevronLeft className="size-4" aria-hidden />
        {me?.role === "admin" ? t("register.backToSheet") : t("register.back")}
      </Link>
      {rollCall ? (
        <>
          <PageHeader
            title={rollCallTitle(t, rollCall, locale)}
            description={[
              rollCallSubject(rollCall, locale),
              formatDateIn(rollCall.date, "EEEE, d MMMM yyyy", locale),
            ]
              .filter(Boolean)
              .join(" · ")}
            actions={
              <StatusBadge
                tone={rollCallTone[rollCall.status]}
                dot
                className="h-auto py-1 whitespace-normal"
              >
                {rollCallStatusText(t, rollCall, locale)}
              </StatusBadge>
            }
          />
          {closed && (
            <p
              role="status"
              className="bg-muted text-muted-foreground rounded-lg px-4 py-3 text-sm"
            >
              {t("register.closedHint")}
            </p>
          )}
          <Register
            key={`${rollCall.key}:${rollCall.submitted_at ?? ""}`}
            rollCall={rollCall}
            storageKey={storageKey}
            canCorrectClosed={me?.role === "admin"}
          />
        </>
      ) : (
        <QueryState
          query={query}
          label={t("register.loadRegister")}
          loadingClassName="h-96"
        >
          {null}
        </QueryState>
      )}
    </Page>
  );
}
