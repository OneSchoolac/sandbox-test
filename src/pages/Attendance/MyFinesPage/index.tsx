import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFines } from "@/api/hooks/useAttendance";
import type { FineFilters, FineStatus } from "@/api/services/attendanceService";
import { FineTable } from "@/components/Attendance/FineTable";
import { MonthPicker } from "@/components/Attendance/MonthPicker";
import { FINE_STATUSES, monthOf } from "@/components/Attendance/monthly";
import { owedOf, type WaiverTarget } from "@/components/Attendance/waiver";
import { WaiverDialog } from "@/components/Attendance/WaiverDialog";
import Button from "@/components/common/Button";
import { FilterSelect } from "@/components/FilterSelect";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAppLocale } from "@/i18n/locale";

const ALL = "all";

/** Teacher › My fines: fines from the roll calls they took, with waivers (AT-T-16, AT-T-17). */
export default function MyFinesPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const [month, setMonth] = useState(monthOf());
  const [studentId, setStudentId] = useState(ALL);
  const [status, setStatus] = useState<FineStatus | typeof ALL>(ALL);
  const [target, setTarget] = useState<WaiverTarget | null>(null);

  const base: FineFilters = { month, ...(status !== ALL ? { status } : {}) };
  const all = useFines(base, true);
  const filtered = useFines(
    { ...base, ...(studentId !== ALL ? { student_id: studentId } : {}) },
    true,
  );
  const list = studentId === ALL ? all : filtered;
  const students = useMemo(() => {
    const seen = new Map<string, string>();
    for (const f of all.data?.items ?? [])
      seen.set(
        f.student.id,
        locale === "bn" && f.student.name_bn ? f.student.name_bn : f.student.name,
      );
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [all.data, locale]);
  const owed = owedOf(list.data?.items ?? []);

  return (
    <Page>
      <PageHeader title={t("myFines.title")} description={t("myFines.description")} />
      <div className="flex flex-col gap-3">
        <MonthPicker
          month={month}
          onChange={(next) => {
            setMonth(next);
            setStudentId(ALL);
          }}
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("fineList.filters")}>
          <FilterSelect
            label={t("fineList.student")}
            value={studentId}
            onValueChange={setStudentId}
            options={[{ value: ALL, label: t("fineList.allStudents") }, ...students]}
          />
          <FilterSelect
            label={t("fineList.status")}
            value={status}
            onValueChange={(v) => setStatus(v as FineStatus | typeof ALL)}
            options={[
              { value: ALL, label: t("fineList.allStatuses") },
              ...FINE_STATUSES.map((s) => ({ value: s, label: t(`fineList.statuses.${s}`) })),
            ]}
          />
          {studentId !== ALL && owed > 0 && (
            <Button
              variant="outline"
              onClick={() => setTarget({ kind: "student", studentId, month, owed })}
            >
              {t("fineList.waiveStudentMonth")}
            </Button>
          )}
        </div>
      </div>
      <QueryState query={list} label={t("fineList.loadLabel")} loadingClassName="h-64">
        {list.data && (
          <FineTable
            fines={list.data.items}
            totals={list.data.totals}
            showOwner={false}
            onWaive={(fine) => setTarget({ kind: "fine", fine })}
          />
        )}
      </QueryState>
      {target && <WaiverDialog target={target} mine onClose={() => setTarget(null)} />}
    </Page>
  );
}
