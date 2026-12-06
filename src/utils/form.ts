/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { InputsGroupType } from "@/types/dynamicformTypes";
import { z } from "zod";

export const dynamicFormSchemaGenerator = (inputList: InputsGroupType[]) => {
  const groupSchema: {
    [key: string]: any;
  } = {};

  inputList.forEach((section) => {
    const schema: {
      [key: string]: any;
    } = {};

    if (section?.fields) {
      section.fields.forEach((input: any) => {
        let fieldSchema: any = z.any();

        switch (input.type) {
          case "text":
          case "select":
          case "textarea":
          case "radio":
            fieldSchema = z.string();
            break;
          case "checkbox":
            fieldSchema = z.union([
              z.boolean(),
              z.string().transform((val) => val.toLowerCase() === "true"),
            ]);
            break;
          case "number":
            fieldSchema = z.number();
            break;

          default:
            fieldSchema = z.string();
        }

        if (input.is_required) {
          if (input.type == "checkbox") {
            fieldSchema = fieldSchema.refine((val: boolean) => val === true, {
              message: `${input.label} is required`,
            });
          } else {
            fieldSchema = fieldSchema.min(1, `${input.label} is required`);
          }
        }
        schema[input.key] = fieldSchema;
      });
    }
    groupSchema[section.title] = z.object(schema);
  });

  return z.object(groupSchema);
};

export const mapGroupedDefaultValue = <TGroupedFromType, ExportType>(
  groupedForm: TGroupedFromType[]
): ExportType => {
  return groupedForm.reduce(
    // @ts-ignore
    (accum: { [key: string]: any }, section: InputsGroupType) => {
      // console.log(section, "asd");
      if (section?.fields) {
        accum[section.title] = section.fields.reduce((acc: any, input: any) => {
          return {
            ...acc,
            [input.key]: input.default_value,
          };
        }, {});
      }
      return accum;
    },
    {}
  ) as unknown as ExportType;
};
