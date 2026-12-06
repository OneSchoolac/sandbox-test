import type { admissionFormCreationSchema } from "@/pages/Applications/FormListPage/utils";
import type { z } from "zod";

export type InputFormType = z.infer<typeof admissionFormCreationSchema>;
export type InputsGroupType = InputFormType["sections"][0];
export type InputType = InputsGroupType["fields"][0];
export type InputFormOptionsType = InputType["dropdown_values"];
