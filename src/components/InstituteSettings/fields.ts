import {
  SETTINGS_BOUNDS,
  type SettingsSection,
  type SettingsSections,
} from "@/api/services/settingsService";

// Which fields each settings card shows, and how (spec institute-settings).
// A form holds strings: "none" stands for null, "true"/"false" for booleans.

export const NONE = "none";

export type SelectSpec = {
  kind: "select";
  name:
    | "default_locale"
    | "document_locale"
    | "playful_effects"
    | "guardian_milestones";
  options: readonly string[];
  /** i18n key prefix of the option labels in the `settings` namespace. */
  optionKey:
    | "options.locale"
    | "options.document"
    | "options.playful"
    | "options.onOff";
};
export type NumberSpec = {
  kind: "number";
  name: "refresh_seconds" | "attendance_live_seconds" | "teacher_daily_limit";
  min: number;
  max: number;
};
/** Options from the school (`SettingsRead.choices`); "none" = no limit. */
export type ChoiceSpec = { kind: "choice"; name: "student_login_min_class" };
export type FieldSpec = SelectSpec | NumberSpec | ChoiceSpec;

/** Sections shown as generic cards; attendance has its own card
 * (`components/Attendance`) with copy in the `attendance` namespace. */
export type GenericSection = Exclude<SettingsSection, "attendance">;

export const SECTION_FIELDS: Record<GenericSection, FieldSpec[]> = {
  language: [
    {
      kind: "select",
      name: "default_locale",
      options: [NONE, "bn", "en"],
      optionKey: "options.locale",
    },
    {
      kind: "select",
      name: "document_locale",
      options: ["both", "bn", "en"],
      optionKey: "options.document",
    },
  ],
  family: [
    { kind: "choice", name: "student_login_min_class" },
    {
      kind: "select",
      name: "playful_effects",
      options: ["user_opt_out", "user_opt_in", "locked_off"],
      optionKey: "options.playful",
    },
    {
      kind: "select",
      name: "guardian_milestones",
      options: ["true", "false"],
      optionKey: "options.onOff",
    },
  ],
  dashboard: [
    {
      kind: "number",
      name: "refresh_seconds",
      ...SETTINGS_BOUNDS.refresh_seconds,
    },
    {
      kind: "number",
      name: "attendance_live_seconds",
      ...SETTINGS_BOUNDS.attendance_live_seconds,
    },
  ],
  routine: [
    {
      kind: "number",
      name: "teacher_daily_limit",
      ...SETTINGS_BOUNDS.teacher_daily_limit,
    },
  ],
};

export const SECTION_ORDER: GenericSection[] = [
  "language",
  "family",
  "dashboard",
  "routine",
];

export type FieldState = {
  value: unknown;
  override: unknown;
  default: unknown;
};

export const fieldsOf = (
  sections: SettingsSections,
  section: SettingsSection
) => sections[section] as unknown as Record<string, FieldState>;

/** Field value → form string. */
export const toForm = (value: unknown) =>
  value === null || value === undefined ? NONE : String(value);

/** Form string → PATCH value. */
export const fromForm = (spec: FieldSpec, value: string) => {
  if (spec.kind === "number") return Number(value);
  if (value === NONE) return null;
  if (value === "true" || value === "false") return value === "true";
  return value;
};

export const isWhole = (value: string, min: number, max: number) => {
  const n = Number(value);
  return /^\d+$/.test(value.trim()) && n >= min && n <= max;
};
