import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAttendanceSections, useFines } from "@/api/hooks/useAttendance";
import type { FineFilters, FineStatus } from "@/api/services/attendanceService";
import { AttendanceAreaNav } from "@/components/Attendance/AttendanceArea";
import { FineTable } from "@/components/Attendance/FineTable";
import { MonthPicker } from "@/components/Attendance/MonthPicker";
import { FINE_STATUSES, monthOf } from "@/components/Attendance/monthly";
import { labelOf } from "@/components/Attendance/rollCall";
import { owedOf, type WaiverTarget } from "@/components/Attendance/waiver";
import { WaiverDialog } from "@/components/Attendance/WaiverDialog";
import Button from "@/components/common/Button";
import { FilterSelect } from "@/components/FilterSelect";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAppLocale } from "@/i18n/locale";

const ALL = "all";

/** Admin › Attendance › Fines: filters and waivers (AT-A-11 to AT-A-14). */
export default function FinesPage() {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const [month, setMonth] = useState(monthOf());
  const [classId, setClassId] = useState(ALL);
  const [sectionId, setSectionId] = useState(ALL);
  const [studentId, setStudentId] = useState(ALL);
  const [status, setStatus] = useState<FineStatus | typeof ALL>(ALL);
  const [target, setTarget] = useState<WaiverTarget | null>(null);
  const sections = useAttendanceSections();

  const base: FineFilters = {
    month,
    ...(classId !== ALL ? { class_level_id: classId } : {}),
    ...(sectionId !== ALL ? { section_id: sectionId } : {}),
    ...(status !== ALL ? { status } : {}),
  };
  const all = useFines(base);
  const filtered = useFines({
    ...base,
    ...(studentId !== ALL ? { student_id: studentId } : {}),
  });
  const list = studentId === ALL ? all : filtered;

  const classes = useMemo(() => {
    const seen = new Map<string, string>();
    for (const s of sections.data?.items ?? [])
      if (!seen.has(s.class_level_id))
        seen.set(
          s.class_level_id,
          locale === "bn" && s.class_name_bn ? s.class_name_bn : s.class_name,
        );
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [sections.data, locale]);
  const sectionOptions = (sections.data?.items ?? [])
    .filter((s) => classId === ALL || s.class_level_id === classId)
    .map((s) => ({ value: s.id, label: labelOf(s, locale) }));
  const students = useMemo(() => {
    const seen = new Map<string, string>();
    for (const f of all.data?.items ?? [])
      seen.set(
        f.student.id,
        locale === "bn" && f.student.name_bn ? f.student.name_bn : f.student.name,
      );
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [all.data, locale]);

  const reset = (next: { cls?: string; section?: string }) => {
    if (next.cls !== undefined) {
      setClassId(next.cls);
      setSectionId(ALL);
    }
    if (next.section !== undefined) setSectionId(next.section);
    setStudentId(ALL);
  };
  const section = sections.data?.items.find((s) => s.id === sectionId);
  const owed = owedOf(list.data?.items ?? []);

  return (
    <Page>
      <AttendanceAreaNav />
      <PageHeader
        title={t("fineList.title")}
        description={t("fineList.description")}
      />
      <div className="flex flex-col gap-3">
        <MonthPicker
          month={month}
          onChange={(next) => {
            setMonth(next);
            setStudentId(ALL);
          }}
        />
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label={t("fineList.filters")}
        >
          <FilterSelect
            label={t("fineList.class")}
            value={classId}
            onValueChange={(v) => reset({ cls: v })}
            options={[{ value: ALL, label: t("fineList.allClasses") }, ...classes]}
          />
          <FilterSelect
            label={t("fineList.section")}
            value={sectionId}
            onValueChange={(v) => reset({ section: v })}
            options={[{ value: ALL, label: t("fineList.allSections") }, ...sectionOptions]}
          />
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
              ...FINE_STATUSES.map((s) => ({
                value: s,
                label: t(`fineList.statuses.${s}`),
              })),
            ]}
          />
        </div>
        {owed > 0 && (studentId !== ALL || section) && (
          <div className="flex flex-wrap gap-2">
            {studentId !== ALL && (
              <Button
                variant="outline"
                onClick={() =>
                  setTarget({ kind: "student", studentId, month, owed })
                }
              >
                {t("fineList.waiveStudentMonth")}
              </Button>
            )}
            {section && studentId === ALL && (
              <Button
                variant="outline"
                onClick={() =>
                  setTarget({
                    kind: "section",
                    sectionId: section.id,
                    label: labelOf(section, locale),
                    month,
                    owed,
                  })
                }
              >
                {t("fineList.waiveSectionMonth")}
              </Button>
            )}
          </div>
        )}
      </div>
      <QueryState query={list} label={t("fineList.loadLabel")} loadingClassName="h-64">
        {list.data && (
          <FineTable
            fines={list.data.items}
            totals={list.data.totals}
            showOwner
            onWaive={(fine) => setTarget({ kind: "fine", fine })}
          />
        )}
      </QueryState>
      {target && (
        <WaiverDialog target={target} mine={false} onClose={() => setTarget(null)} />
      )}
    </Page>
  );
}
