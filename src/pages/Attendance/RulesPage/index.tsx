import { attendanceKeys, useAttendanceRules } from "@/api/hooks/useAttendance";
import {
  createRuleVersion,
  deleteRuleVersion,
  updateRuleVersion,
} from "@/api/services/attendanceService";
import {
  getSchoolSettings,
  patchSchoolSettings,
  settingsKeys,
} from "@/api/services/settingsService";
import { AttendanceAreaNav } from "@/components/Attendance/AttendanceArea";
import { AttendanceSetup } from "@/components/Attendance/AttendanceSetup";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/** Admin › Attendance › Rules and settings (AT-A-01): same powers as the Owner. */
export default function AttendanceRulesPage() {
  const { t } = useTranslation("attendance");
  const queryClient = useQueryClient();
  const rules = useAttendanceRules();
  const settings = useQuery({
    queryKey: settingsKeys.school,
    queryFn: getSchoolSettings,
  });
  const rulesKey = attendanceKeys.rules();
  const canSaveSettings =
    settings.data?.editable_sections.includes("attendance") ?? false;

  return (
    <Page>
      <AttendanceAreaNav />
      <PageHeader
        title={t("rulesPage.title")}
        description={t("rulesPage.description")}
      />
      <QueryState
        query={rules}
        label={t("rulesPage.loadLabel")}
        loadingClassName="h-64"
      >
        <QueryState
          query={settings}
          label={t("rulesPage.loadLabel")}
          loadingClassName="h-64"
        >
          {rules.data && settings.data && (
            <AttendanceSetup
              rules={rules.data}
              section={settings.data.sections.attendance}
              onSaveSettings={
                canSaveSettings
                  ? async (patch) => {
                      const out = await patchSchoolSettings(
                        "attendance",
                        patch
                      );
                      queryClient.setQueryData(settingsKeys.school, out);
                      await queryClient.invalidateQueries({
                        queryKey: rulesKey,
                      });
                    }
                  : undefined
              }
              onCreateRule={async (body) => {
                const out = await createRuleVersion(body);
                queryClient.setQueryData(rulesKey, out);
              }}
              onUpdateRule={async (versionId, body) => {
                const out = await updateRuleVersion(versionId, body);
                queryClient.setQueryData(rulesKey, out);
              }}
              onDeleteRule={async (versionId) => {
                const out = await deleteRuleVersion(versionId);
                queryClient.setQueryData(rulesKey, out);
              }}
            />
          )}
        </QueryState>
      </QueryState>
    </Page>
  );
}
