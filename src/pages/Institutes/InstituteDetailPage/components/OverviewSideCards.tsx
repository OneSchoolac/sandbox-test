import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Switch } from "@/components/common/Switch";
import { ProgressBar } from "@/components/ProgressBar";
import { cn } from "@/lib/utils";
import { toneClass, toneTextClass } from "@/lib/tones";
import { formatTaka } from "@/utils/currency";
import { IconFileText } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { formatCount, formatDateIn, formatPercent } from "@/i18n/format";
import type {
  Institute,
  InstituteFeature,
  InstituteProfile,
} from "../../InstitutesPage/type";
import { useInstituteDialogs } from "../../shared/dialogs/context";
import { planMeta } from "../../shared/plans";
import { featureMeta } from "../../shared/profiles";
import {
  useFormsQuery,
  useInstituteBilling,
  useInstituteDetail,
} from "@/api/hooks/usePlatform";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { formatDate } from "../../shared/store";
import { useFeatureToggle } from "../useFeatureToggle";
import { TabLink } from "./TabLink";

type CardProps = { institute: Institute; profile: InstituteProfile };

const sideCardClassName = "gap-4 py-6 shadow-xs";

export function FeatureAccessCard({ institute, profile }: CardProps) {
  const { toggle, pending } = useFeatureToggle(institute);

  return (
    <Card className={sideCardClassName}>
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Feature access</CardTitle>
        <CardDescription>
          Switch features on or off for this institute. Changes apply on their
          next sign-in.
        </CardDescription>
        <CardAction>
          <TabLink instituteId={institute.id} tab="features">
            Details
          </TabLink>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="divide-y border-t">
          {(Object.keys(featureMeta) as InstituteFeature[]).map((key) => (
            <li key={key} className="flex items-center gap-4 py-3.5">
              <div className="flex-1">
                <p className="text-sm font-semibold">
                  {featureMeta[key].label}
                </p>
                <p className="text-muted-foreground text-xs">
                  {featureMeta[key].description}
                </p>
              </div>
              <Switch
                checked={profile.features[key]}
                disabled={pending === key}
                onCheckedChange={(on) => toggle(key, on)}
                aria-label={featureMeta[key].label}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

const methodLabels = { bkash: "bKash", nagad: "Nagad", bank: "Bank", cash: "Cash" };

export function SubscriptionCard({ institute }: CardProps) {
  const { setSubscription } = useInstituteDialogs();
  const billing = useInstituteBilling(institute.id).data;
  const plan = planMeta[institute.plan];
  const due = institute.due ?? 0;
  const last = billing?.last_payment;
  const credit = billing?.credit_balance ?? 0;

  const rows = [
    {
      label: "Current due",
      value:
        due > 0 ? (
          <span className={toneTextClass.danger}>{formatTaka(due)}</span>
        ) : (
          <span className={toneTextClass.success}>৳0 · Paid up</span>
        ),
    },
    {
      label: "Last payment",
      value: last
        ? `${formatTaka(last.amount)} · ${methodLabels[last.method]} · ${formatDate(last.at)}`
        : "None yet",
    },
    ...(credit > 0
      ? [
          {
            label: "Credit",
            value: (
              <span className={toneTextClass.success}>{formatTaka(credit)}</span>
            ),
          },
        ]
      : []),
  ];

  return (
    <Card className={sideCardClassName}>
      <CardHeader>
        <CardTitle className="text-base">Subscription</CardTitle>
        <CardAction>
          <TabLink instituteId={institute.id} tab="payments">
            Payments
          </TabLink>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          <span className="text-foreground text-3xl font-bold tracking-tight">
            {plan.price ? formatTaka(plan.price) : plan.label}
          </span>
          {plan.price && ` / year · ${plan.label}`}
        </p>
        <div className="grid gap-2">
          <div className="text-muted-foreground flex justify-between text-sm">
            <span>Renews {institute.renewalDate}</span>
            <span>{institute.renewalNote}</span>
          </div>
          <ProgressBar
            value={billing?.subscription?.elapsed_percent ?? 0}
            label="Subscription year elapsed"
          />
        </div>
        <dl className="divide-y border-t text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="text-right font-semibold">{row.value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 pt-3">
            <dt className="text-muted-foreground">Subscription</dt>
            <dd className="text-muted-foreground flex items-center gap-2">
              {institute.subscriptionOn ? "On" : "Off"}
              <Switch
                checked={institute.subscriptionOn}
                onCheckedChange={(on) => setSubscription(institute.id, on)}
                aria-label={`Subscription for ${institute.name}`}
              />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export function AdmissionFormCard({ institute }: CardProps) {
  const forms = useFormsQuery().data?.items ?? [];
  const assigned = forms.flatMap((form) =>
    form.assignments
      .filter((item) => item.institute_id === institute.id)
      .map((item) => ({ form, assignment: item }))
  );

  return (
    <Card className={sideCardClassName}>
      <CardHeader>
        <CardTitle className="text-base">Admission forms</CardTitle>
        <CardAction>
          <TabLink instituteId={institute.id} tab="features">
            Details
          </TabLink>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {assigned.length === 0 && (
          <p className="text-muted-foreground text-sm">
            No form assigned yet. Assign one from Admission Forms.
          </p>
        )}
        {assigned.map(({ form, assignment }) => (
          <div
            key={form.id}
            className="bg-muted/40 flex items-center gap-3 rounded-lg border p-3.5"
          >
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-md",
                toneClass.brand
              )}
            >
              <IconFileText className="size-4.5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{form.name}</p>
              <p className="text-muted-foreground text-xs">
                {form.fields_count} fields ·{" "}
                {assignment.is_open
                  ? `Open for ${assignment.classes.join(", ")}`
                  : "Closed"}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function AdminPasswordCard({ institute }: CardProps) {
  const { openDialog } = useInstituteDialogs();
  const detail = useInstituteDetail(institute.id).data;
  const changed = detail?.admin_password_changed_at;

  return (
    <Card className={sideCardClassName}>
      <CardHeader>
        <CardTitle className="text-base">Admin password</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          {changed
            ? `Last changed ${formatDistanceToNowStrict(parseISO(changed))} ago by ${detail?.admin_name ?? "the admin"}.`
            : "The admin hasn’t set a password yet."}{" "}
          Resetting sends a one-time link to the
          admin’s email and mobile.
        </p>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          onClick={() =>
            openDialog({ kind: "reset", instituteId: institute.id })
          }
        >
          Send reset link
        </Button>
      </CardContent>
    </Card>
  );
}

/** Attendance use in the last seven days (AT-O-17): a share and the fine mode, never students. */
export function AttendanceAdoptionCard({ institute }: { institute: Institute }) {
  const { t } = useTranslation("attendance");
  const adoption = useInstituteDetail(institute.id).data?.attendance;
  if (!adoption) return null;
  const range =
    adoption.from && adoption.to
      ? t("adoption.range", {
          from: formatDateIn(adoption.from, "d MMM"),
          to: formatDateIn(adoption.to, "d MMM"),
        })
      : null;

  return (
    <Card className={sideCardClassName}>
      <CardHeader className="gap-1">
        <CardTitle className="text-base">{t("adoption.title")}</CardTitle>
        <CardDescription>
          {[t("adoption.description"), range].filter(Boolean).join(" ")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!adoption.enabled ? (
          <p className="text-muted-foreground text-sm">{t("adoption.off")}</p>
        ) : adoption.percent == null ? (
          <p className="text-muted-foreground text-sm">{t("adoption.none")}</p>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-3xl font-bold tracking-tight tabular-nums">
              {formatPercent(adoption.percent)}
            </p>
            <ProgressBar value={adoption.percent} label={t("adoption.title")} />
            <p className="text-muted-foreground text-xs">
              {t("adoption.taken", {
                taken: formatCount(adoption.taken),
                expected: formatCount(adoption.expected),
              })}
            </p>
          </div>
        )}
        <div className="flex items-center justify-between border-t pt-3 text-sm">
          <span className="text-muted-foreground">{t("adoption.fineMode")}</span>
          <span className="font-medium">{t(`adoption.fineModes.${adoption.fine_mode}`)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
