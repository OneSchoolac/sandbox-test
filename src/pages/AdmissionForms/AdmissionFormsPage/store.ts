import { createId } from "@/components/FormEngine/utils";
import { errorMessage } from "@/api/errors";
import {
  platformKeys,
  useFormQuery,
  useFormsQuery,
  usePlatformMutation,
} from "@/api/hooks/usePlatform";
import { queryClient } from "@/api/queryClient";
import * as api from "@/api/services/platformService";
import type { Tone } from "@/lib/tones";
import type {
  AdmissionFormDefinition,
  FormFieldDef,
  FormLevel,
  FormSectionDef,
} from "@/types/formBuilder";
import { useMemo } from "react";
import { toast } from "react-toastify";
import { defaultSettings } from "./data";
import {
  blankSections,
  boardTemplateSections,
  levelSettings,
} from "./templates";

// Owner admission form templates API (docs/db-design/03) behind the names the
// mock store had. The builder edits the cached draft optimistically and saves
// the whole definition (PUT /draft); the server validates it.

export function toDefinition(
  summary: api.ApiFormSummary,
  detail?: api.ApiForm
): AdmissionFormDefinition {
  return {
    id: summary.id,
    name: summary.name,
    level: summary.level,
    status: summary.status,
    kind: summary.kind,
    purpose: summary.purpose,
    version: summary.version,
    sections: detail?.sections ?? [],
    publishedSections: detail?.published_sections ?? undefined,
    settings: detail?.settings ?? defaultSettings,
    assignedInstituteIds: summary.assigned_institute_ids,
    assignments: summary.assignments.map((item) => ({
      instituteId: item.institute_id,
      institute: item.institute,
      classes: item.classes,
      isOpen: item.is_open,
    })),
    applicationsThisSession: summary.applications_this_session,
    fieldsCount: detail ? undefined : summary.fields_count,
    updatedAt: summary.updated_at,
  };
}

/** All standard forms (summaries: no sections). */
export function useFormsState() {
  const query = useFormsQuery();
  const forms = useMemo(
    () => (query.data?.items ?? []).map((item) => toDefinition(item)),
    [query.data]
  );
  return { query, forms };
}

export const useForms = () => useFormsState().forms;

/** One form with its draft and published sections. */
export function useFormDefinition(id: string | undefined) {
  const query = useFormQuery(id);
  const form = useMemo(
    () => (query.data ? toDefinition(query.data, query.data) : undefined),
    [query.data]
  );
  return { query, form };
}

export function formBadge(form: AdmissionFormDefinition): {
  label: string;
  tone: Tone;
} {
  if (form.status === "archived") return { label: "Archived", tone: "neutral" };
  if (form.status === "draft") return { label: "Draft", tone: "neutral" };
  if (form.kind === "custom") return { label: "Custom", tone: "purple" };
  return { label: "Published", tone: "success" };
}

// ------------------------------------------------------------------ draft edits

/** One save at a time per form, each based on the previous response. */
const saveChains = new Map<string, Promise<unknown>>();

function editSections(
  formId: string,
  change: (sections: FormSectionDef[]) => FormSectionDef[]
) {
  const key = platformKeys.form(formId);
  const before = queryClient.getQueryData<api.ApiForm>(key);
  if (!before) return;
  const sections = change(before.sections);
  // Optimistic: the builder shows the change at once.
  queryClient.setQueryData<api.ApiForm>(key, { ...before, sections });

  const previous = saveChains.get(formId) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const current = queryClient.getQueryData<api.ApiForm>(key);
      try {
        const saved = await api.saveFormDraft(formId, {
          sections: current?.sections ?? sections,
          base_updated_at: current?.updated_at,
        });
        queryClient.setQueryData(key, saved);
        void queryClient.invalidateQueries({
          queryKey: platformKeys.forms,
          exact: true,
        });
      } catch (err) {
        // Roll back to what the server has and say why.
        await queryClient.invalidateQueries({ queryKey: key });
        toast.error(errorMessage(err));
        throw err;
      }
    });
  saveChains.set(formId, next);
}

/** Insert or replace a field in a section. */
export const saveField = (
  formId: string,
  sectionId: string,
  field: FormFieldDef
) =>
  editSections(formId, (sections) =>
    sections.map((section) => {
      if (section.id !== sectionId) {
        // A type/section move: drop the field from where it was.
        return {
          ...section,
          fields: section.fields.filter((item) => item.id !== field.id),
        };
      }
      const exists = section.fields.some((item) => item.id === field.id);
      return {
        ...section,
        fields: exists
          ? section.fields.map((item) => (item.id === field.id ? field : item))
          : [...section.fields, field],
      };
    })
  );

export const deleteField = (formId: string, fieldId: string) =>
  editSections(formId, (sections) =>
    sections.map((section) => ({
      ...section,
      fields: section.fields.filter((field) => field.id !== fieldId),
    }))
  );

export const moveField = (
  formId: string,
  sectionId: string,
  from: number,
  to: number
) =>
  editSections(formId, (sections) =>
    sections.map((section) => {
      if (section.id !== sectionId) return section;
      const fields = [...section.fields];
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);
      return { ...section, fields };
    })
  );

export const saveSection = (
  formId: string,
  section: Pick<FormSectionDef, "title"> & { id?: string }
) =>
  editSections(formId, (sections) =>
    section.id
      ? sections.map((item) =>
          item.id === section.id
            ? { ...item, title: section.title, stepLabel: undefined }
            : item
        )
      : [...sections, { id: createId("sec"), title: section.title, fields: [] }]
  );

export const deleteSection = (formId: string, sectionId: string) =>
  editSections(formId, (sections) =>
    sections.filter((item) => item.id !== sectionId)
  );

// ------------------------------------------------------------------ mutations

export type NewFormSource = "blank" | "copy" | "board";

const formKeys = (id?: string) => [
  platformKeys.forms,
  ...(id ? [platformKeys.form(id)] : []),
];

export const useCreateForm = () =>
  usePlatformMutation({
    mutationFn: (input: {
      name: string;
      level: FormLevel;
      source: NewFormSource;
      copyFromId?: string;
      versionShift?: boolean;
      purpose?: "admission" | "readmission";
    }) =>
      api.createForm({
        name: input.name,
        level: input.level,
        purpose: input.purpose,
        ...(input.source === "copy" && input.copyFromId
          ? { copy_from_id: input.copyFromId }
          : {
              sections:
                input.source === "board"
                  ? boardTemplateSections(input.level, {
                      versionShift: input.versionShift,
                    })
                  : blankSections(),
              settings: levelSettings(input.level),
            }),
      }),
    invalidate: () => formKeys(),
    success: (form) => `Draft “${form.name}” created`,
  });

export const useDuplicateForm = () =>
  usePlatformMutation({
    mutationFn: (source: AdmissionFormDefinition) =>
      api.duplicateForm(source.id),
    invalidate: () => formKeys(),
    success: (_, source) => `Draft created from “${source.name}”`,
  });

export const usePublishForm = () =>
  usePlatformMutation({
    mutationFn: async (form: AdmissionFormDefinition) => {
      // Publish what the server has: wait for queued draft saves first.
      await (saveChains.get(form.id) ?? Promise.resolve()).catch(
        () => undefined
      );
      return api.publishForm(form.id);
    },
    invalidate: (form) => [...formKeys(form.id), platformKeys.institutes],
    success: (form) => `Published “${form.name}” as v${form.published.version}`,
  });

export const useArchiveForm = () =>
  usePlatformMutation({
    mutationFn: (vars: { form: AdmissionFormDefinition; moveToId?: string }) =>
      api.archiveForm(vars.form.id, vars.moveToId),
    invalidate: (_, vars) => [
      ...formKeys(vars.form.id),
      ...(vars.moveToId ? [platformKeys.form(vars.moveToId)] : []),
    ],
    success: (result, vars) => {
      const { moved, merged, needs_review } = result.result;
      const base = `“${vars.form.name}” archived`;
      const movedText =
        moved + merged
          ? ` · ${moved + merged} institute${moved + merged === 1 ? "" : "s"} moved`
          : "";
      const review = needs_review.length
        ? `. Check the classes at ${needs_review.join(", ")}: another open form covers them.`
        : "";
      return base + movedText + review;
    },
  });

export const useAssignForm = () =>
  usePlatformMutation({
    mutationFn: (vars: {
      form: AdmissionFormDefinition;
      instituteIds: string[];
    }) => api.setFormAssignments(vars.form.id, vars.instituteIds),
    invalidate: (_, vars) => [
      ...formKeys(vars.form.id),
      platformKeys.institutes,
    ],
    success: (result) => {
      const total = result.assigned_institute_ids.length;
      return `Assigned to ${total} institute${total === 1 ? "" : "s"}`;
    },
  });
