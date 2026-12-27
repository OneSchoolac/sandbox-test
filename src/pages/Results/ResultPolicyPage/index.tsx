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
      <details className="rounded-xl border bg-card p-5 text-sm">
        <summary className="cursor-pointer text-base font-semibold">How exam and result policy settings work</summary>
        <div className="mt-4 grid gap-4 leading-relaxed md:grid-cols-2">
          <section><h2 className="font-semibold">1. Prepare the exams</h2><p>Set classes, subjects, full marks and pass rules. Percentage pass marks round up to a whole mark. Written, MCQ and practical maximums must add up to the paper total. Teachers submit completed papers before the class result can be published.</p></section>
          <section><h2 className="font-semibold">2. Choose the policy scope</h2><p>Pick an academic year. The institute default covers every class unless that class has its own rules. Class policies can replace selected sections and inherit the rest. A preset is an editable starting point.</p></section>
          <section><h2 className="font-semibold">3. Build the final mark</h2><p>Weighted exam and class test components must total 100%. Added marks sit on top. Manual marks can count in the result or appear only on the report card. An excused missed exam can rescale the remaining weights or count as zero.</p></section>
          <section><h2 className="font-semibold">4. Set decisions</h2><p>Pass rules can require an annual exam or core subjects. Attendance can add or deduct marks; its minimum flags a student for approval. Grace limits apply per subject and overall. Promotion and merit rules control the final recommendation and positions.</p></section>
          <section className="md:col-span-2"><h2 className="font-semibold">5. Verify before publishing</h2><p>After saving, use <strong>Verify calculated results</strong> below. For Karnaphuli College HSC 1st Year in 2026, choose the 2026 year, then HSC 1st Year. Review components, grace, grade and position for each student. Missing inputs are listed above the sheet; source exams must be published first. A published final result is a fixed snapshot.</p></section>
        </div>
      </details>
      <ResultPolicySetup />
    </Page>
  );
}
