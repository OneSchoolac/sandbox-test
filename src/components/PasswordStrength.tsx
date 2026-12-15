import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { toneDotClass, toneTextClass } from "@/lib/tones";
import { IconCircle, IconCircleCheckFilled } from "@tabler/icons-react";
import {
  passwordScore,
  strongPasswordRules,
  type PasswordRule,
} from "@/lib/password";

const levels = [
  { label: "0", tone: "danger" },
  { label: "1", tone: "danger" },
  { label: "2", tone: "warning" },
  { label: "3", tone: "success" },
  { label: "4", tone: "success" },
] as const;

type PasswordStrengthProps = {
  value: string;
  rules?: PasswordRule[];
  className?: string;
};

/** Strength bar and a live checklist of the rules (updates as you type). */
export function PasswordStrength({
  value,
  rules = strongPasswordRules,
  className,
}: PasswordStrengthProps) {
  const { t } = useTranslation();
  const score = passwordScore(value, rules);
  const level = levels[score];

  return (
    <div className={cn("grid gap-2", className)}>
      <div className="grid grid-cols-4 gap-1.5" aria-hidden>
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full",
              value && step <= score ? toneDotClass[level.tone] : "bg-muted"
            )}
          />
        ))}
      </div>
      <p className="text-xs font-semibold" aria-live="polite">
        {value ? (
          <span className={toneTextClass[level.tone]}>{t(`password.levels.${level.label}`)}</span>
        ) : (
          t("password.hint")
        )}
      </p>
      <ul className="grid gap-1">
        {rules.map((rule) => {
          const ok = rule.test(value);
          return (
            <li
              key={rule.id}
              className={cn(
                "flex items-center gap-1.5 text-xs",
                ok ? toneTextClass.success : "text-muted-foreground"
              )}
            >
              {ok ? (
                <IconCircleCheckFilled className="size-3.5" />
              ) : (
                <IconCircle className="size-3.5" />
              )}
              {t(`password.rules.${rule.id}`)}
              <span className="sr-only">{ok ? " (met)" : " (not met)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
