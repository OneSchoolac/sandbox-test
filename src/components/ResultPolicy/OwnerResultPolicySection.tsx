import { useTranslation } from "react-i18next";
import { ResultPolicySetup } from "./ResultPolicySetup";

/** Owner › Institute › Settings: the school's result policy (#69), also while the module is off. */
export function OwnerResultPolicySection({
  instituteId,
}: {
  instituteId: string;
}) {
  const { t } = useTranslation("resultPolicy");
  return (
    <section className="grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">{t("page.ownerHeading")}</h2>
        <p className="text-muted-foreground text-sm">{t("page.ownerHint")}</p>
      </div>
      <ResultPolicySetup instituteId={instituteId} />
    </section>
  );
}
