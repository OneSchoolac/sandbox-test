import {
  POLICY_SECTIONS,
  type ExamChoice,
  type PolicyDocument,
  type PolicySection,
  type SectionSource,
} from "@/api/services/resultPolicyService";
import { InfoTip } from "@/components/InfoTip";
import { StatusBadge } from "@/components/StatusBadge";
import { useTranslation } from "react-i18next";
import { sectionSummary, sourceTone } from "./policyText";

/** Every section of a policy in one line each, optionally with its source. */
export function PolicySummary({
  document,
  exams,
  sources,
}: {
  document: PolicyDocument;
  exams: ExamChoice[];
  sources?: Record<PolicySection, SectionSource>;
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  return (
    <dl className="divide-border grid divide-y">
      {POLICY_SECTIONS.map((section) => (
        <div
          key={section}
          className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4"
        >
          <dt className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {t(`sections.${section}`)}
            <InfoTip
              label={t("help.about", { name: t(`sections.${section}`) })}
              text={t(`help.sections.${section}`)}
            />
            {sources && (
              <StatusBadge tone={sourceTone[sources[section]]}>
                {t(`sources.${sources[section]}`)}
              </StatusBadge>
            )}
          </dt>
          <dd className="text-muted-foreground text-sm">
            {sectionSummary(section, document, t, bn, exams)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
