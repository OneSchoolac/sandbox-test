// Owner holiday templates (`holiday_templates:manage`): national holiday lists
// per year and school level that schools import (PRD 10, D1).
import { apiClient } from "../clients/apiClient";
import type { EntryKind } from "./calendarService";
import { call } from "./identityService";

export type TemplateLevel = "primary" | "secondary" | "college" | "madrasah";

export type TemplateItem = {
  id: string;
  kind: EntryKind;
  title: string;
  title_bn: string | null;
  starts_on: string;
  ends_on: string;
  is_tentative: boolean;
};

export type HolidayTemplate = {
  id: string;
  name: string;
  year: number;
  level: TemplateLevel;
  status: "draft" | "published";
  reference: string | null;
  note: string | null;
  published_at: string | null;
  updated_at: string;
  item_count: number;
  /** Schools that imported at least one item. */
  schools?: number;
  items?: TemplateItem[];
};

export type TemplateBody = Pick<HolidayTemplate, "name" | "year" | "level" | "reference" | "note">;
export type TemplateItemBody = Omit<TemplateItem, "id">;

const base = "/platform/holiday-templates";

export const listTemplates = () => call<{ items: HolidayTemplate[] }>(apiClient.get(base));
export const getTemplate = (id: string) => call<HolidayTemplate>(apiClient.get(`${base}/${id}`));
export const createTemplate = (body: TemplateBody) => call<HolidayTemplate>(apiClient.post(base, body));
export const updateTemplate = (id: string, body: TemplateBody) =>
  call<HolidayTemplate>(apiClient.put(`${base}/${id}`, body));
export const putTemplateItems = (id: string, items: TemplateItemBody[]) =>
  call<HolidayTemplate>(apiClient.put(`${base}/${id}/items`, { items }));
export const publishTemplate = (id: string) => call<HolidayTemplate>(apiClient.post(`${base}/${id}/publish`));
export const unpublishTemplate = (id: string) =>
  call<HolidayTemplate>(apiClient.post(`${base}/${id}/unpublish`));
export const deleteTemplate = (id: string) => call<void>(apiClient.delete(`${base}/${id}`));
