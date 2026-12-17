import { useState } from "react";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  useAttendanceSections,
  useMonthlySheet,
} from "@/api/hooks/useAttendance";
import { useMe } from "@/api/hooks/useMe";
import { AttendanceAreaNav } from "@/components/Attendance/AttendanceArea";
import { labelOf } from "@/components/Attendance/rollCall";
import { monthOf } from "@/components/Attendance/monthly";
import { MonthPicker } from "@/components/Attendance/MonthPicker";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAppLocale } from "@/i18n/locale";
import { DayDetailSheet } from "./components/DayDetailSheet";
import { SheetGrid, type OpenCell } from "./components/SheetGrid";

const route = getRouteApi("/attendance/monthly");

/** Admin › Attendance › Monthly sheet; Teacher › Monthly sheet of the
 * students they teach (AT-A-07 to AT-A-09, AT-T-19). */
export default function MonthlySheetPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const search = route.useSearch();
  const navigate = useNavigate({ from: "/attendance/monthly" });
  const { data: me } = useMe();
  const sections = useAttendanceSections();
  const month = search.month ?? monthOf();
  const sectionId = search.section ?? sections.data?.items[0]?.id;
  const sheet = useMonthlySheet(sectionId, month);
  const [open, setOpen] = useState<OpenCell | null>(null);

  const go = (next: { section?: string; month?: string }) =>
    void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true });

  return (
    <Page>
      {/* The admin's Attendance area (#55); teachers reach this page from their own nav. */}
      {me?.role !== "teacher" && <AttendanceAreaNav />}
      <PageHeader
        title={t("monthly.title")}
        description={
          me?.role === "teacher"
            ? t("monthly.teacherDescription")
            : t("monthly.description")
        }
      />
      <QueryState
        query={sections}
        label={t("monthly.loadLabel")}
        loadingClassName="h-12"
      >
        {sections.data &&
          (sections.data.items.length === 0 ? (
            <div className="bg-card rounded-xl border p-8 text-center">
              <p className="font-medium">{t("monthly.noSections")}</p>
              <p className="text-muted-foreground mt-1 text-sm">
                {t("monthly.noSectionsHint")}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Select
                value={sectionId}
                onValueChange={(value) => go({ section: value })}
              >
                <SelectTrigger
                  className="w-full sm:w-64"
                  aria-label={t("monthly.section")}
                >
                  <SelectValue placeholder={t("monthly.chooseSection")} />
                </SelectTrigger>
                <SelectContent>
                  {sections.data.items.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {labelOf(s, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <MonthPicker month={month} onChange={(next) => go({ month: next })} />
            </div>
          ))}
      </QueryState>
      {sectionId && (
        <QueryState
          query={sheet}
          label={t("monthly.loadLabel")}
          loadingClassName="h-96"
        >
          {sheet.data && <SheetGrid sheet={sheet.data} onOpen={setOpen} />}
        </QueryState>
      )}
      {sectionId && (
        <DayDetailSheet
          sectionId={sectionId}
          cell={open}
          canCorrect={me?.role === "admin"}
          onClose={() => setOpen(null)}
        />
      )}
    </Page>
  );
}
