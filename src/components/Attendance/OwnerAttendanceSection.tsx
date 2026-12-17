import { attendanceKeys, useAttendanceRules } from "@/api/hooks/useAttendance";
import {
  createRuleVersion,
  deleteRuleVersion,
  updateRuleVersion,
} from "@/api/services/attendanceService";
import {
  patchInstituteSettings,
  settingsKeys,
  type SettingsRead,
} from "@/api/services/settingsService";
import { QueryState } from "@/components/QueryState";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AttendanceSetup } from "./AttendanceSetup";

/** Owner › Institute › Settings: the attendance rules and settings (#51). */
export function OwnerAttendanceSection({
  instituteId,
  settings,
}: {
  instituteId: string;
  settings: SettingsRead;
}) {
  const { t } = useTranslation("attendance");
  const queryClient = useQueryClient();
  const rules = useAttendanceRules(instituteId);
  const rulesKey = attendanceKeys.rules(instituteId);

  return (
    <section className="grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">{t("rulesPage.ownerHeading")}</h2>
        <p className="text-muted-foreground text-sm">
          {t("rulesPage.ownerHint")}
        </p>
      </div>
      <QueryState
        query={rules}
        label={t("rulesPage.loadLabel")}
        loadingClassName="h-64"
      >
        {rules.data && (
          <AttendanceSetup
            rules={rules.data}
            section={settings.sections.attendance}
            onSaveSettings={async (patch) => {
              const out = await patchInstituteSettings(
                instituteId,
                "attendance",
                patch
              );
              queryClient.setQueryData(
                settingsKeys.institute(instituteId),
                out
              );
              await queryClient.invalidateQueries({ queryKey: rulesKey });
            }}
            onCreateRule={async (body) => {
              const out = await createRuleVersion(body, instituteId);
              queryClient.setQueryData(rulesKey, out);
            }}
            onUpdateRule={async (versionId, body) => {
              const out = await updateRuleVersion(versionId, body, instituteId);
              queryClient.setQueryData(rulesKey, out);
            }}
            onDeleteRule={async (versionId) => {
              const out = await deleteRuleVersion(versionId, instituteId);
              queryClient.setQueryData(rulesKey, out);
            }}
          />
        )}
      </QueryState>
    </section>
  );
}
