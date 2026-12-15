// Institute settings (spec institute-settings, #36; backend
// `application/services/settings.py`). A school stores overrides only; every
// field comes back as its effective value, the override and the platform
// default. Only the Owner edits (one section per PATCH; `null` = back to the
// default). School admins read the same shape from `/settings`.
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

export type SettingField<T> = { value: T; override: T | null; default: T };

export type SettingsSections = {
  language: {
    default_locale: SettingField<"en" | "bn" | null>;
    document_locale: SettingField<"en" | "bn" | "both">;
  };
  family: {
    /** A class level id of the school; null = no limit. */
    student_login_min_class: SettingField<string | null>;
    playful_effects: SettingField<PlayfulMode>;
    guardian_milestones: SettingField<boolean>;
  };
  dashboard: { refresh_seconds: SettingField<number> };
  routine: { teacher_daily_limit: SettingField<number> };
};

export type PlayfulMode = "user_opt_out" | "user_opt_in" | "locked_off";
export type SettingsSection = keyof SettingsSections;
export type SettingChoice = { value: string; label: string; label_bn: string | null };
export type SettingsRead = {
  sections: SettingsSections;
  editable: boolean;
  /** Options that depend on the school (its class levels). */
  choices: { student_login_min_class: SettingChoice[] };
};
/** A PATCH body: the fields sent change; `null` removes an override. */
export type SectionPatch<S extends SettingsSection> = {
  [F in keyof SettingsSections[S]]?: SettingsSections[S][F] extends SettingField<
    infer T
  >
    ? T | null
    : never;
};

/** Server bounds. */
export const SETTINGS_BOUNDS = {
  refresh_seconds: { min: 15, max: 600 },
  teacher_daily_limit: { min: 1, max: 15 },
} as const;

export const settingsKeys = {
  institute: (id: string) => ["platform", "institute", id, "settings"] as const,
  school: ["settings"] as const,
};

export const getInstituteSettings = (instituteId: string) =>
  call<SettingsRead>(
    apiClient.get(`/platform/institutes/${instituteId}/settings`)
  );

export const patchInstituteSettings = <S extends SettingsSection>(
  instituteId: string,
  section: S,
  body: SectionPatch<S>
) =>
  call<SettingsRead>(
    apiClient.patch(
      `/platform/institutes/${instituteId}/settings/${section}`,
      body
    )
  );

export const getSchoolSettings = () =>
  call<SettingsRead>(apiClient.get("/settings"));
