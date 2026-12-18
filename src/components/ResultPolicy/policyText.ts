import type {
  ExamChoice,
  PolicyComponent,
  PolicyDocument,
  PolicySection,
  SectionSource,
} from "@/api/services/resultPolicyService";
import { formatNumber as n } from "@/i18n/format";
import type { Tone } from "@/lib/tones";
import type { TFunction } from "i18next";

export const sourceTone: Record<SectionSource, Tone> = {
  class: "purple",
  institute: "brand",
  platform: "neutral",
};

/** The name a component shows: its own label, the exam's name, or its type. */
export function componentName(
  c: PolicyComponent,
  t: TFunction<"resultPolicy">,
  bn: boolean,
  exams: ExamChoice[]
): string {
  const own = (bn && c.label_bn) || c.label_en;
  if (own) return own;
  if (c.kind === "exam") {
    if (c.exam_id) return exams.find((e) => e.id === c.exam_id)?.name ?? c.key;
    if (c.exam_type) return t(`examTypes.${c.exam_type}`);
  }
  return t(`kinds.${c.kind}`);
}

/** One line per section, for the read-only cards. */
export function sectionSummary(
  section: PolicySection,
  doc: PolicyDocument,
  t: TFunction<"resultPolicy">,
  bn: boolean,
  exams: ExamChoice[]
): string {
  switch (section) {
    case "components":
      return doc.components
        .map((c) => {
          const name = componentName(c, t, bn, exams);
          if (c.kind === "manual" && !c.counted)
            return t("summary.reportOnly", { name });
          if (c.mode === "weight")
            return t("summary.weight", { name, weight: n(c.weight ?? 0) });
          return c.scale_to
            ? t("summary.addedScaled", { name, marks: n(c.scale_to) })
            : t("summary.added", { name });
        })
        .join(" · ");
    case "missing_exam":
      return doc.missing_exam.excused_absence === "rescale"
        ? t("summary.excusedRescale")
        : t("summary.excusedZero");
    case "pass_rules": {
      const p = doc.pass_rules;
      return [
        t("summary.pass", { percent: n(p.pass_percent) }),
        p.annual_pass_required ? t("summary.annualPass") : null,
        p.core_subject_ids.length
          ? t("summary.core", { count: p.core_subject_ids.length })
          : null,
      ]
        .filter(Boolean)
        .join(" · ");
    }
    case "attendance": {
      const a = doc.attendance;
      const marks =
        a.marks_mode === "bands"
          ? t("summary.attendanceBands", { count: a.bands.length })
          : a.marks_mode === "deduction"
            ? t("summary.attendanceDeduction", {
                percent: n(a.deduction_below_percent ?? 0),
              })
            : t("summary.attendanceOff");
      const minimum =
        a.minimum_percent != null
          ? t("summary.minimum", { percent: n(a.minimum_percent) })
          : t("summary.noMinimum");
      return `${marks} · ${minimum}`;
    }
    case "grace": {
      const g = doc.grace;
      return g.enabled
        ? t("summary.graceOn", {
            perSubject: n(g.per_subject),
            subjects: n(g.max_subjects),
            total: n(g.max_total),
          })
        : t("summary.graceOff");
    }
    case "grading":
      return t(`schemes.${doc.grading.scheme}`);
    case "promotion":
      return doc.promotion.conditional_enabled
        ? t("summary.conditionalOn", {
            count: doc.promotion.max_failed_subjects,
          })
        : t("summary.conditionalOff");
    case "merit":
      return `${t(doc.merit.source === "final" ? "summary.meritFinal" : "summary.meritAnnual")} · ${t(
        doc.merit.failed_students === "none"
          ? "summary.failedNone"
          : "summary.failedAfter"
      )}`;
  }
}

/** A fresh, unique component key ("exam_2"). */
export function nextKey(components: PolicyComponent[], base: string): string {
  const keys = new Set(components.map((c) => c.key));
  if (!keys.has(base)) return base;
  let i = 2;
  while (keys.has(`${base}_${i}`)) i += 1;
  return `${base}_${i}`;
}

export function blankComponent(
  kind: PolicyComponent["kind"],
  components: PolicyComponent[]
): PolicyComponent {
  if (kind === "exam")
    return {
      kind,
      key: nextKey(components, "exam"),
      exam_type: "annual",
      exam_id: null,
      mode: "weight",
      weight: null,
      scale_to: null,
    };
  if (kind === "class_tests")
    return {
      kind,
      key: nextKey(components, "class_tests"),
      aggregate: "average",
      best_n: null,
      mode: "weight",
      weight: null,
      scale_to: null,
    };
  return {
    kind,
    key: nextKey(components, "manual"),
    label_en: "",
    label_bn: "",
    max_marks: 10,
    entered_by: "class_teacher",
    counted: true,
    mode: "add",
    weight: null,
    scale_to: null,
  };
}

/** Counted weight-mode total, shown live under the components. */
export function weightTotal(components: PolicyComponent[]): number {
  return components.reduce(
    (sum, c) =>
      c.mode === "weight" && !(c.kind === "manual" && !c.counted)
        ? sum + (Number(c.weight) || 0)
        : sum,
    0
  );
}

/** Empty optional texts become null, as the API expects for unset labels. */
export function cleanDocument<T extends Partial<PolicyDocument>>(doc: T): T {
  const out: T = { ...doc };
  if (out.components)
    out.components = out.components.map((c) => ({
      ...c,
      label_en: c.label_en || null,
      label_bn: c.label_bn || null,
    }));
  // An emptied band list means "none": the school's or the standard bands.
  if (out.grading && !out.grading.division_bands?.length)
    out.grading = { ...out.grading, division_bands: null };
  return out;
}

/** The platform default (backend `platform_default()`): annual exam 100%, as results work today. */
export const PLATFORM_DEFAULT: PolicyDocument = {
  components: [
    {
      key: "annual",
      kind: "exam",
      exam_type: "annual",
      exam_id: null,
      mode: "weight",
      weight: 100,
      scale_to: null,
      label_en: null,
      label_bn: null,
    },
  ],
  missing_exam: { excused_absence: "rescale" },
  pass_rules: {
    pass_percent: 33,
    annual_pass_required: false,
    core_subject_ids: [],
    must_pass_not_counted_subject_ids: [],
  },
  attendance: {
    marks_mode: "off",
    apply_to: "total",
    bands: [],
    deduction_below_percent: null,
    deduction_step_percent: null,
    deduction_marks_per_step: null,
    deduction_max_marks: null,
    minimum_percent: 75,
  },
  grace: {
    enabled: false,
    per_subject: 5,
    max_subjects: 2,
    max_total: 10,
    reach: "pass",
  },
  grading: {
    scheme: "class",
    gpa_bands: null,
    letter_bands: null,
    division_bands: null,
  },
  promotion: {
    conditional_enabled: false,
    max_failed_subjects: 2,
    min_final_percent: null,
    condition_text_en: "",
    condition_text_bn: "",
  },
  merit: { source: "final", failed_students: "none" },
};
