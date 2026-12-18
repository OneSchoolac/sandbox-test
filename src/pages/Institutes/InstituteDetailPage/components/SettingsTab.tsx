import {
  getInstituteSettings,
  patchInstituteSettings,
  settingsKeys,
  type SectionPatch,
} from "@/api/services/settingsService";
import { dashboardSettingsKeys } from "@/api/services/dashboardSettingsService";
import { OwnerAttendanceSection } from "@/components/Attendance/OwnerAttendanceSection";
import { OwnerResultPolicySection } from "@/components/ResultPolicy/OwnerResultPolicySection";
import { SettingsSections } from "@/components/InstituteSettings/SettingsSections";
import { QueryState } from "@/components/QueryState";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/** Owner › Institute › Settings (spec institute-settings SET-01…15). */
export function SettingsTab({ instituteId }: { instituteId: string }) {
  const { t } = useTranslation("settings");
  const queryClient = useQueryClient();
  const key = settingsKeys.institute(instituteId);
  const query = useQuery({
    queryKey: key,
    queryFn: () => getInstituteSettings(instituteId),
  });

  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground text-sm">{t("description")}</p>
      <QueryState query={query} label={t("loadLabel")} loadingClassName="h-64">
        {query.data && (
          <SettingsSections
            data={query.data}
            onSave={async (section, patch) => {
              const out = await patchInstituteSettings(
                instituteId,
                section,
                patch as SectionPatch<typeof section>
              );
              queryClient.setQueryData(key, out);
              // The old per-section endpoints read the same values.
              void queryClient.invalidateQueries({
                queryKey: dashboardSettingsKeys.institute(instituteId),
              });
              return out;
            }}
          />
        )}
        {query.data && (
          <OwnerAttendanceSection
            instituteId={instituteId}
            settings={query.data}
          />
        )}
        {query.data && <OwnerResultPolicySection instituteId={instituteId} />}
      </QueryState>
    </div>
  );
}
