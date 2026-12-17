import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { IconArrowRight, IconCalendar } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import type { Institute, InstituteProfile } from "../../InstitutesPage/type";
import { roleLabels } from "../data";
import { useLoginRecords } from "../useDetailData";
import type { LoginRecord, UserRole } from "../type";
import { LoginHistoryTable } from "./LoginHistoryTable";
import {
  DailyLoginsCard,
  DepartmentsSummaryCard,
  InstituteStatStrip,
} from "./OverviewCards";
import {
  AdminPasswordCard,
  AdmissionFormCard,
  AttendanceAdoptionCard,
  FeatureAccessCard,
  SubscriptionCard,
} from "./OverviewSideCards";
import { TabLink } from "./TabLink";

const OVERVIEW_ROWS = 6;

// Figma 01.1.05 · Role dropdown.
const roleOptions: FilterOption[] = [
  { value: "all", label: "All" },
  ...(Object.keys(roleLabels) as UserRole[]).map((role) => ({
    value: role,
    label: roleLabels[role],
  })),
];

const dateOptions: FilterOption[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "week", label: "Last 7 days" },
];

const matchesDay = (record: LoginRecord, range: string) =>
  range === "week" || record.day === range;

type OverviewTabProps = { institute: Institute; profile: InstituteProfile };

export function OverviewTab({ institute, profile }: OverviewTabProps) {
  const [role, setRole] = useState("all");
  const [range, setRange] = useState("today");
  const { records: logins } = useLoginRecords(institute.id, 7);

  const rows = useMemo(
    () =>
      logins
        .filter(
          (record) =>
            (role === "all" || record.role === role) &&
            matchesDay(record, range)
        )
        .slice(0, OVERVIEW_ROWS),
    [logins, role, range]
  );

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-6">
        <InstituteStatStrip institute={institute} />
        <DepartmentsSummaryCard instituteId={institute.id} />
        <DailyLoginsCard instituteId={institute.id} />
        <LoginHistoryTable
          rows={rows}
          toolbar={
            <>
              <DataTableHeading
                title="Login & logout history"
                description="Who used OneSchool today, and what they did"
              />
              <div className="flex flex-wrap gap-3">
                <FilterSelect
                  label="Role"
                  value={role}
                  onValueChange={setRole}
                  options={roleOptions}
                />
                <FilterSelect
                  label="Date"
                  hideLabel
                  icon={IconCalendar}
                  value={range}
                  onValueChange={setRange}
                  options={dateOptions}
                />
              </div>
            </>
          }
          footer={
            <div className="border-t px-6 py-4">
              <TabLink instituteId={institute.id} tab="users">
                See full history in Users & activity
                <IconArrowRight className="size-4" />
              </TabLink>
            </div>
          }
        />
      </div>
      <div className="flex flex-col gap-6">
        <FeatureAccessCard institute={institute} profile={profile} />
        <SubscriptionCard institute={institute} profile={profile} />
        <AdmissionFormCard institute={institute} profile={profile} />
        <AttendanceAdoptionCard institute={institute} />
        <AdminPasswordCard institute={institute} profile={profile} />
      </div>
    </div>
  );
}
