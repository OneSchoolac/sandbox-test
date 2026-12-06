export type DropdownValue = {
  label: string;
  value: string;
};

export type FormField = {
  id: string;
  label: string;
  key: string;
  type: string;
  is_required: boolean;
  is_disabled: boolean;
  default_value: string;
  dropdown_values?: DropdownValue[];
};

export type FormSection = {
  id: string;
  admission_form_id: string;
  title: string;
  order: number;
  fields: FormField[];
};

export type AdmissionForm = {
  id: string;
  target_session_id: string;
  institute_id: string;
  title: string;
  publish_online: boolean;
  created_at: string;
  updated_at: string;
  created_by_user_id: string;
  updated_by_user_id: string | null;
  sections: FormSection[];
};
