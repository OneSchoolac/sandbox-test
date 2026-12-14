// Draft state for the class subject plan editor (docs/prd/dashboard/11-subject-plans.md).
import type {
  ApiInstituteSubject,
  ApiSubjectPlan,
  PlanRole,
  Religion,
  ResultScheme,
  SlotKind,
  SubjectPlanBody,
} from "@/api/services/schoolService";

export type DraftSlot = {
  key: string;
  name: string;
  kind: SlotKind;
  min_picks: number;
  max_picks: number;
  group: string | null;
};

export type DraftRow = {
  subject_id: string;
  code: string;
  name: string;
  role: PlanRole;
  groups: string[];
  slot_key: string | null;
  religion: Religion | null;
  in_gpa: boolean;
  pair_key: string;
};

export type Draft = {
  result_scheme: ResultScheme;
  groups: string[];
  slots: DraftSlot[];
  rows: DraftRow[];
};

export const SCHEME_LABELS: Record<ResultScheme, string> = {
  gpa: "GPA (Bangladesh, out of 5.00)",
  letter: "Letter grades (English medium)",
  descriptive: "Descriptive report (pre-primary)",
};

export const KIND_LABELS: Record<SlotKind, string> = {
  religion: "Religion",
  fourth: "4th subject",
  elective: "Electives",
};

export const RELIGION_LABELS: Record<Religion, string> = {
  islam: "Islam",
  hinduism: "Hinduism",
  buddhism: "Buddhism",
  christianity: "Christianity",
  other: "Other",
};

/** Suggested groups per institute kind; shown as one-click adds. */
export const GROUP_PRESETS = [
  ["Science", "Business", "Humanities"],
  ["Science", "General", "Mujabbid"],
];

export function draftFrom(plan: ApiSubjectPlan): Draft {
  return {
    result_scheme: plan.result_scheme,
    groups: plan.own_groups.length ? plan.own_groups : plan.groups,
    slots: plan.slots.map(({ id, ...slot }) => ({ key: id, ...slot })),
    rows: plan.subjects.map((s) => ({
      subject_id: s.subject_id,
      code: s.code,
      name: s.name_en,
      role: s.role,
      groups: s.groups,
      slot_key: s.slot_id,
      religion: s.religion,
      in_gpa: s.in_gpa,
      pair_key: s.pair_key ?? "",
    })),
  };
}

export function bodyFrom(draft: Draft): SubjectPlanBody {
  return {
    result_scheme: draft.result_scheme,
    groups: draft.groups,
    slots: draft.slots.map((slot) => ({
      ...slot,
      min_picks: slot.kind === "elective" ? slot.min_picks : 1,
      max_picks: slot.kind === "elective" ? slot.max_picks : 1,
    })),
    subjects: draft.rows.map((row) => ({
      subject_id: row.subject_id,
      role: row.role,
      groups: row.role === "compulsory" ? [] : row.groups,
      slot_key: row.role === "choice" ? row.slot_key : null,
      religion: row.role === "choice" ? row.religion : null,
      in_gpa: row.in_gpa,
      pair_key: row.pair_key.trim() || null,
    })),
  };
}

export function newRow(subject: ApiInstituteSubject): DraftRow {
  return {
    subject_id: subject.id,
    code: subject.code,
    name: subject.name_en,
    role: "compulsory",
    groups: [],
    slot_key: null,
    religion: null,
    in_gpa: true,
    pair_key: "",
  };
}

/** "Move to" value of a row: a role, or `slot:<key>` for a choice. */
export const placeOf = (row: DraftRow) =>
  row.role === "choice" ? `slot:${row.slot_key}` : row.role;

/** Problems the server would reject, shown before saving. */
export function draftProblems(draft: Draft): string[] {
  const out: string[] = [];
  for (const row of draft.rows) {
    if (row.role === "group" && !row.groups.length)
      out.push(`${row.name}: choose the groups that take it.`);
  }
  for (const slot of draft.slots) {
    const options = draft.rows.filter(
      (r) => r.slot_key === slot.key && r.role === "choice"
    );
    const units = new Set(
      options.map((r) => r.pair_key.trim() || r.subject_id)
    );
    const need = slot.kind === "elective" ? slot.max_picks : 1;
    if (units.size < Math.max(need, 1))
      out.push(
        `${slot.name}: add at least ${Math.max(need, 1)} option${need === 1 ? "" : "s"}.`
      );
    if (slot.kind === "elective" && slot.min_picks > slot.max_picks)
      out.push(`${slot.name}: the minimum can't be more than the maximum.`);
  }
  return out;
}
