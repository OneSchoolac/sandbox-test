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

export type PublicFormDefinition = {
  id: string;
  title: string;
  source: "template" | "legacy";
  version: number | null;
  classes: string[];
  sections: FormSectionDef[];
  settings?: FormSettings;
  closes_at?: string | null;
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
  call<{ institute: PublicInstitute; items: PublicFormItem[] }>(
    apiClient.get(`${base(slug)}/admission-forms`)
  );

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
