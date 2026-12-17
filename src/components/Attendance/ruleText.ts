import type {
  EffectiveRule,
  RuleVersion,
} from "@/api/services/attendanceService";
import { formatCount, formatDateIn, formatTaka } from "@/i18n/format";
import type { TFunction } from "i18next";

type Rule = Pick<EffectiveRule | RuleVersion, "mode" | "periods"> & {
  uses_default?: boolean;
};

/** "Once a day" or "In chosen periods · Periods 1, 3, last". */
export function describeRule(rule: Rule, t: TFunction<"attendance">) {
  if (rule.uses_default || rule.mode === null) return t("rules.usesDefault");
  const mode = t(`rules.modes.${rule.mode}`);
  if (rule.mode !== "chosen_periods" || rule.periods.length === 0) return mode;
  const list = rule.periods
    .map((p) => (p === "last" ? t("rules.periodLast") : formatCount(p)))
    .join(", ");
  return `${mode} · ${t("rules.periodsList", { list })}`;
}

type Fines = Pick<
  EffectiveRule,
  | "fine_absent"
  | "fine_late"
  | "fine_missing_later"
  | "free_absences"
  | "free_lates"
  | "monthly_fine_limit"
>;

/** "Absent ৳20 · Late ৳5 · 2 free absences a month · Limit ৳200 a month", or "No fines". */
export function describeFines(rule: Fines, t: TFunction<"attendance">) {
  const parts: string[] = [];
  if (rule.fine_absent > 0)
    parts.push(t("fines.absent", { amount: formatTaka(rule.fine_absent) }));
  if (rule.fine_late > 0)
    parts.push(t("fines.late", { amount: formatTaka(rule.fine_late) }));
  if (rule.fine_missing_later)
    parts.push(
      t("fines.missingLater", { amount: formatTaka(rule.fine_missing_later) })
    );
  if (parts.length === 0) return t("fines.none");
  if (rule.free_absences > 0)
    parts.push(
      t("fines.freeAbsences", {
        count: rule.free_absences,
        value: formatCount(rule.free_absences),
      })
    );
  if (rule.free_lates > 0)
    parts.push(
      t("fines.freeLates", {
        count: rule.free_lates,
        value: formatCount(rule.free_lates),
      })
    );
  if (rule.monthly_fine_limit !== null)
    parts.push(
      t("fines.limit", { amount: formatTaka(rule.monthly_fine_limit) })
    );
  return parts.join(" · ");
}

export const ruleDate = (iso: string) => formatDateIn(iso, "d MMM yyyy");
