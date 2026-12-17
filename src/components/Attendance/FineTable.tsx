import { useTranslation } from "react-i18next";
import type { Fine, FineTotals } from "@/api/services/attendanceService";
import Button from "@/components/common/Button";
import TableBody from "@/components/common/Table/TableBody";
import TableCell from "@/components/common/Table/TableCell";
import TableHead from "@/components/common/Table/TableHead";
import TableHeader from "@/components/common/Table/TableHeader";
import TableRow from "@/components/common/Table/TableRow";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount, formatDateIn, formatTaka } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { fineStatusTone } from "./monthly";
import { labelOf } from "./rollCall";

type Props = {
  fines: Fine[];
  totals: FineTotals;
  /** Show who took the roll call (the admin's list). */
  showOwner: boolean;
  onWaive: (fine: Fine) => void;
};

/** Fines with their status and waivers; scrolls sideways on a phone. */
export function FineTable({ fines, totals, showOwner, onWaive }: Props) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();

  if (fines.length === 0) {
    return (
      <div className="bg-card rounded-xl border p-8 text-center">
        <p className="font-medium">{t("fineList.empty")}</p>
        <p className="text-muted-foreground mx-auto mt-1 max-w-md text-sm">
          {t("fineList.emptyHint")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {t("fineList.totals", {
          n: formatCount(totals.count, locale),
          amount: formatTaka(totals.amount, locale),
          waived: formatTaka(totals.waived, locale),
          due: formatTaka(totals.due, locale),
        })}
      </p>
      <div className="bg-card overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[44rem] text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="px-4">{t("fineList.date")}</TableHead>
              <TableHead>{t("fineList.student")}</TableHead>
              <TableHead>{t("fineList.kind")}</TableHead>
              <TableHead className="text-right">{t("fineList.amount")}</TableHead>
              <TableHead className="text-right">{t("fineList.due")}</TableHead>
              <TableHead>{t("fineList.status")}</TableHead>
              {showOwner && <TableHead>{t("fineList.owner")}</TableHead>}
              <TableHead className="px-4 text-right">
                <span className="sr-only">{t("fineList.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fines.map((fine) => {
              const name =
                locale === "bn" && fine.student.name_bn
                  ? fine.student.name_bn
                  : fine.student.name;
              const source = fine.roll_call
                ? fine.roll_call.period_number !== null
                  ? t("fineList.period", {
                      number: formatCount(fine.roll_call.period_number, locale),
                    })
                  : t("fineList.daily")
                : null;
              return (
                <TableRow key={fine.id} className="align-top">
                  <TableCell className="px-4 py-3">
                    {formatDateIn(fine.date, "d MMM yyyy", locale)}
                  </TableCell>
                  <TableCell className="py-3 whitespace-normal">
                    <span className="block font-medium">{name}</span>
                    <span className="text-muted-foreground text-xs">
                      {[
                        labelOf(fine.section, locale),
                        fine.student.roll_number !== null
                          ? t("register.roll", {
                              number: formatCount(fine.student.roll_number, locale),
                            })
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </TableCell>
                  <TableCell className="py-3">
                    <span className="block">{t(`fineList.kinds.${fine.kind}`)}</span>
                    {source && (
                      <span className="text-muted-foreground text-xs">{source}</span>
                    )}
                  </TableCell>
                  <TableCell className="py-3 text-right tabular-nums">
                    {formatTaka(fine.amount, locale)}
                  </TableCell>
                  <TableCell className="py-3 text-right font-medium tabular-nums">
                    {formatTaka(fine.due, locale)}
                  </TableCell>
                  <TableCell className="max-w-64 py-3 whitespace-normal">
                    <StatusBadge tone={fineStatusTone[fine.status]} dot>
                      {t(`fineList.statuses.${fine.status}`)}
                    </StatusBadge>
                    {fine.waivers.map((w) => (
                      <p key={w.id} className="text-muted-foreground mt-1 text-xs">
                        {w.by
                          ? t("fineList.waivedBy", {
                              amount: formatTaka(w.amount, locale),
                              name: w.by,
                              reason: w.reason,
                            })
                          : t("fineList.waivedNoName", {
                              amount: formatTaka(w.amount, locale),
                              reason: w.reason,
                            })}
                      </p>
                    ))}
                  </TableCell>
                  {showOwner && (
                    <TableCell className="py-3">{fine.owner.name ?? "—"}</TableCell>
                  )}
                  <TableCell className="px-4 py-3 text-right">
                    {fine.due > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onWaive(fine)}
                        aria-label={`${t("fineList.waiveFine")}: ${name}, ${formatDateIn(fine.date, "d MMM", locale)}`}
                      >
                        {t("fineList.waive")}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </table>
      </div>
    </div>
  );
}
