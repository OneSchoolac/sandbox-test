import {
  getSchoolSettings,
  settingsKeys,
} from "@/api/services/settingsService";
import { SettingsSections } from "@/components/InstituteSettings/SettingsSections";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/** Admin › Settings: the school's settings, read-only (SET-16/17). */
export default function SchoolSettingsPage() {
  const { t } = useTranslation("settings");
  const query = useQuery({
    queryKey: settingsKeys.school,
    queryFn: getSchoolSettings,
  });
  return (
    <Page>
      <PageHeader title={t("title")} description={t("descriptionReadOnly")} />
      <QueryState query={query} label={t("loadLabel")} loadingClassName="h-64">
        {query.data && <SettingsSections data={query.data} />}
      </QueryState>
    </Page>
  );
}
