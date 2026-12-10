// React Query hooks for Owner holiday templates. Mutations toast via useSchoolMutation.
import { useQuery } from "@tanstack/react-query";
import * as api from "../services/holidayTemplateService";
import { useSchoolMutation } from "./useSchool";

export const templateKeys = {
  all: ["holiday-templates"] as const,
  one: (id: string) => ["holiday-templates", id] as const,
};

export const useTemplates = () => useQuery({ queryKey: templateKeys.all, queryFn: api.listTemplates });

export const useTemplate = (id: string) =>
  useQuery({ queryKey: templateKeys.one(id), queryFn: () => api.getTemplate(id) });

type Handlers<TData, TVars> = {
  onSuccess?: (data: TData, vars: TVars) => void;
  onError?: (err: unknown, vars: TVars) => boolean | void;
};

export const useCreateTemplate = (opts: Handlers<api.HolidayTemplate, api.TemplateBody> = {}) =>
  useSchoolMutation({
    mutationFn: api.createTemplate,
    invalidate: [templateKeys.all],
    success: (t) => `${t.name} created`,
    ...opts,
  });

export const useUpdateTemplate = (id: string, opts: Handlers<api.HolidayTemplate, api.TemplateBody> = {}) =>
  useSchoolMutation({
    mutationFn: (body: api.TemplateBody) => api.updateTemplate(id, body),
    invalidate: [templateKeys.all],
    success: () => "Details saved",
    ...opts,
  });

export const useSaveTemplateItems = (
  id: string,
  opts: Handlers<api.HolidayTemplate, api.TemplateItemBody[]> = {}
) =>
  useSchoolMutation({
    mutationFn: (items: api.TemplateItemBody[]) => api.putTemplateItems(id, items),
    invalidate: [templateKeys.all],
    success: (t) => `${t.item_count} dates saved`,
    ...opts,
  });

export const useTemplateStatus = (id: string) =>
  useSchoolMutation({
    mutationFn: (publish: boolean) => (publish ? api.publishTemplate(id) : api.unpublishTemplate(id)),
    invalidate: [templateKeys.all],
    success: (t) => (t.status === "published" ? `${t.name} published to schools` : `${t.name} unpublished`),
  });

export const useDeleteTemplate = (opts: Handlers<void, string> = {}) =>
  useSchoolMutation({
    mutationFn: api.deleteTemplate,
    invalidate: [templateKeys.all],
    success: () => "List deleted",
    ...opts,
  });
