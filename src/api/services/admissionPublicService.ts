import type { AnswerValue } from "@/components/FormEngine/answers";
import type { FormSectionDef, FormSettings } from "@/types/formBuilder";
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

// Public admission endpoints (no session): pilot D2 apply page and D9 status
// check. docs/handoff/2026-12-11-admission-pilot-release.md.

export type PublicInstitute = {
  name: string;
  type: string;
  logo_url: string | null;
};

export type PublicFormItem = {
  id: string;
  source: "template" | "legacy";
  title: string;
  classes: string[];
  version: number | null;
  closes_at: string | null;
};

/** One class's subject choices (PRD 11 step 3). Paired papers are one option. */
export type ChoiceOption = {
  subject_ids: string[];
  groups: string[];
  religion: string | null;
  code: string | null;
  label: string;
};
export type ChoiceSlot = {
  id: string;
  name: string;
  kind: "religion" | "fourth" | "elective";
  min_picks: number;
  max_picks: number;
  group: string | null;
  options: ChoiceOption[];
};
export type SubjectChoiceForm = {
  class_level_id: string;
  groups: string[];
  slots: ChoiceSlot[];
};
/** `picks`: {slot id: [subject ids]}. */
export type SubjectChoices = {
  group: string | null;
  picks: Record<string, string[]>;
};

export type PublicFormDefinition = {
  id: string;
  title: string;
  source: "template" | "legacy";
  version: number | null;
  classes: string[];
  sections: FormSectionDef[];
  settings?: FormSettings;
  closes_at?: string | null;
  /** Keyed by class name; only classes with groups or choices to make. */
  subject_plans?: Record<string, SubjectChoiceForm>;
};

export type SubmitResult = { application_number: string; status: string };

export type PublicStatus = {
  application_number: string;
  institute: string;
  applicant_name: string | null;
  class_name: string | null;
  form_title: string | null;
  submitted_at: string;
  status: string;
  status_label: string;
  scheduled_at: string | null;
  venue: string | null;
};

const base = (slug: string) => `/public/institutes/${encodeURIComponent(slug)}`;

export const listPublicForms = (slug: string) =>
  call<{
    institute: PublicInstitute;
    items: PublicFormItem[];
    readmission_open?: boolean;
  }>(apiClient.get(`${base(slug)}/admission-forms`));

export const getPublicForm = (slug: string, formId: string) =>
  call<PublicFormDefinition>(
    apiClient.get(`${base(slug)}/admission-forms/${formId}`)
  );

/**
 * One multipart request: the answers as JSON in `payload`, each photo/file
 * answer as a part named by its field key (pilot D3).
 */
export function submitApplication(
  slug: string,
  formId: string,
  input: {
    answers: Record<string, AnswerValue>;
    className: string | undefined;
    idempotencyKey: string;
    subjectChoices?: SubjectChoices | null;
    /** Re-admission forms: who re-admits (PRD 12 §4.5). */
    readmission?: ReadmissionIdentity;
  }
) {
  const responses: Record<string, unknown> = {};
  const body = new FormData();
  for (const [key, value] of Object.entries(input.answers)) {
    if (value instanceof File) body.append(key, value, value.name);
    else if (value !== null && value !== "") responses[key] = value;
  }
  body.append(
    "payload",
    JSON.stringify({
      responses,
      idempotency_key: input.idempotencyKey,
      class_name: input.className || null,
      subject_choices: input.subjectChoices ?? null,
      ...(input.readmission ? { readmission: input.readmission } : {}),
    })
  );
  return call<SubmitResult>(
    apiClient.post(
      `${base(slug)}/admission-forms/${formId}/applications`,
      body,
      // Let the browser set multipart/form-data with its boundary.
      { headers: { "Content-Type": undefined }, timeout: 120_000 }
    )
  );
}

export const checkApplicationStatus = (
  slug: string,
  body: { application_number: string; guardian_mobile: string }
) =>
  call<PublicStatus>(apiClient.post(`${base(slug)}/applications/status`, body));

// ---------------------------------------------------------------- re-admission

export type ReadmissionIdentity = {
  admission_number: string;
  guardian_mobile: string;
};

/** Another child with the same mobile on file (one guardian, several students). */
export type ReadmissionSibling = {
  name: string;
  admission_number: string;
  status: "can_apply" | "applied" | "waiting" | "not_needed" | "no_form";
  current?: string;
  next_class?: string;
  application_number?: string;
  message?: string;
};

export type ReadmissionLookup = {
  institute: PublicInstitute;
  siblings: ReadmissionSibling[];
  student: {
    name: string;
    admission_number: string | null;
    photo_url: string | null;
  };
  current: {
    year: string;
    class_name: string;
    placement: string;
    roll_number: number | null;
  };
  decision: "promoted" | "promoted_conditional" | "repeated";
  next_class: { id: string; name: string };
  forms: { id: string; title: string; closes_at: string | null }[];
  application: {
    application_number: string;
    status: string;
    submitted_at: string;
  } | null;
};

/** Student ID + a mobile on file → the next class and its open re-admission forms. */
export const lookupReadmission = (slug: string, body: ReadmissionIdentity) =>
  call<ReadmissionLookup>(
    apiClient.post(`${base(slug)}/readmission/lookup`, body)
  );
