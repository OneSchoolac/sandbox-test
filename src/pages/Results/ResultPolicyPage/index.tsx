import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { ResultPolicySetup } from "@/components/ResultPolicy/ResultPolicySetup";
import { useTranslation } from "react-i18next";

/** Admin (edit) and Staff (read) › Result policy (spec result-policy, #69). */
export default function ResultPolicyPage() {
  const { t } = useTranslation("resultPolicy");
  return (
    <Page>
      <PageHeader title={t("page.title")} description={t("page.description")} />
      <ResultPolicySetup />
    </Page>
  );
}
