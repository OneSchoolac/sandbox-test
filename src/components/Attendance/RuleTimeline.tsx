import type {
  EffectiveRule,
  RuleTimeline as Timeline,
  RuleVersion,
} from "@/api/services/attendanceService";
import Button from "@/components/common/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount } from "@/i18n/format";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { describeFines, describeRule, ruleDate } from "./ruleText";

export type VersionActions = {
  onEdit: (version: RuleVersion) => void;
  onDelete: (version: RuleVersion) => void;
};

/** A rule's way of taking attendance, low-attendance level and fines. */
export function RuleLine({ rule }: { rule: EffectiveRule | RuleVersion }) {
  const { t } = useTranslation("attendance");
  const usesDefault = "uses_default" in rule && rule.uses_default;
  return (
    <div className="grid min-w-0 gap-1">
      <p className="font-semibold">{describeRule(rule, t)}</p>
      {!usesDefault && (
        <>
          <p className="text-muted-foreground text-sm">
            {rule.low_attendance_percent === null
              ? t("rules.lowLevelInstitute")
              : t("rules.lowLevel", {
                  value: `${formatCount(rule.low_attendance_percent)}%`,
                })}
          </p>
          <p className="text-muted-foreground text-sm">
            {t("fines.label")}: {describeFines(rule, t)}
          </p>
        </>
      )}
    </div>
  );
}

/**
 * Current, planned and earlier versions of one rule (AT-O-09). Planned
 * versions can be edited or deleted; started ones can't (a change is a new
 * version), so only planned rows get actions.
 */
export function RuleTimeline({
  timeline,
  actions,
  emptyCurrent,
}: {
  timeline: Timeline;
  actions?: VersionActions;
  /** What to show when nothing has started yet. */
  emptyCurrent?: React.ReactNode;
}) {
  const { t } = useTranslation("attendance");
  const { current, planned, past } = timeline;

  return (
    <div className="grid gap-4">
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="success">{t("rules.current")}</StatusBadge>
          {current && (
            <span className="text-muted-foreground text-sm">
              {t("rules.since", { date: ruleDate(current.starts_on) })}
            </span>
          )}
        </div>
        {current ? <RuleLine rule={current} /> : emptyCurrent}
        {current && actions && (
          <p className="text-muted-foreground text-xs">
            {t("rules.startedHint")}
          </p>
        )}
      </section>

      {planned.length > 0 && (
        <section className="grid gap-3 border-t pt-4">
          {planned.map((version) => (
            <div key={version.id} className="grid gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge tone="brand">{t("rules.planned")}</StatusBadge>
                <span className="text-muted-foreground text-sm">
                  {t("rules.from", { date: ruleDate(version.starts_on) })}
                </span>
                {actions && (
                  <span className="ml-auto flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => actions.onEdit(version)}
                    >
                      <IconPencil className="size-4" />
                      <span className="sr-only">{t("rules.edit")}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => actions.onDelete(version)}
                    >
                      <IconTrash className="size-4" />
                      <span className="sr-only">{t("rules.delete")}</span>
                    </Button>
                  </span>
                )}
              </div>
              <RuleLine rule={version} />
            </div>
          ))}
        </section>
      )}

      {past.length > 0 && (
        <section className="grid gap-2 border-t pt-4">
          <p className="text-muted-foreground text-sm font-semibold">
            {t("rules.past")}
          </p>
          <ul className="grid gap-1 text-sm">
            {past.map((version) => (
              <li key={version.id} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">
                  {ruleDate(version.starts_on)}
                </span>
                <span>{describeRule(version, t)}</span>
                {!version.uses_default && (
                  <span className="text-muted-foreground">
                    · {describeFines(version, t)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
