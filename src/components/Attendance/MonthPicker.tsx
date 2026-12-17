import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import { formatDateIn } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { shiftMonth } from "./monthly";

type Props = { month: string; onChange: (month: string) => void };

/** "‹ February 2027 ›" with Bangla month names in Bangla. */
export function MonthPicker({ month, onChange }: Props) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" onClick={() => onChange(shiftMonth(month, -1))}>
        <IconChevronLeft className="size-4" aria-hidden />
        <span className="sr-only">{t("monthly.previousMonth")}</span>
      </Button>
      <span className="min-w-36 text-center font-medium" aria-live="polite">
        {formatDateIn(`${month}-01`, "MMMM yyyy", locale)}
      </span>
      <Button variant="outline" size="icon" onClick={() => onChange(shiftMonth(month, 1))}>
        <IconChevronRight className="size-4" aria-hidden />
        <span className="sr-only">{t("monthly.nextMonth")}</span>
      </Button>
    </div>
  );
}
