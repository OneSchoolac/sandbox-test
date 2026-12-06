import type { InputFormOptionsType } from "./dynamicformTypes";

export type DropdownValue = {
  label: string;
  value: string;
};

export type FormField = {
  label: string;
  key: string;
  type: string;
  is_required: boolean;
  default_value?: string;
  dropdown_values?: InputFormOptionsType;
};

export type FormSection = {
  title: string;
  order: number;
  fields: FormField[];
};

export type CreateApplicationFormRequest = {
  target_session_id: string;
  institute_id: string;
  title: string;
  publish_online: boolean;
  sections: FormSection[];
};
