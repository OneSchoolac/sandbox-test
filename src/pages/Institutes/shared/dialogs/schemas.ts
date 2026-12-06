import { z } from "zod";
import { divisions } from "../../InstitutesPage/data";
import { instituteTypeLabels } from "../profiles";

/** Bangladeshi mobile without +880, e.g. 1711-204518. */
export const mobileSchema = z
  .string()
  .trim()
  .regex(/^1\d{3}-?\d{6}$/, "Enter a 10-digit mobile number, e.g. 1711-204518");

/** Same, but may be left empty. */
export const optionalMobileSchema = mobileSchema.or(z.literal(""));

const instituteTypes = Object.keys(instituteTypeLabels) as [
  keyof typeof instituteTypeLabels,
  ...(keyof typeof instituteTypeLabels)[],
];

/** Fields shared by "Add institute · details" (01.04) and "Edit institute info" (01.10). */
export const instituteDetailsShape = {
  name: z.string().trim().min(3, "Enter the institute’s full name"),
  eiin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "EIIN is the 6-digit number from the education board"),
  type: z.enum(instituteTypes),
  division: z.string().min(1, "Choose a division"),
  district: z.string().trim().min(2, "Enter the district"),
  address: z.string().trim().min(3, "Enter the address"),
};

export const instituteTypeOptions = instituteTypes.map((value) => ({
  value,
  label: instituteTypeLabels[value],
}));

export const divisionOptions = divisions.map((division) => ({
  value: division,
  label: division,
}));
