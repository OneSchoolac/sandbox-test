import { IconHistory } from "@tabler/icons-react";
import type { FieldPath, FieldValues } from "react-hook-form";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { reasonOptions, type AmendmentValues } from "./utils";

/**
 * "Why does a published calendar change?" Each change after publishing is a
 * numbered revision with this reason (docs/prd/dashboard/10-academic-calendar.md).
 * Fields live under `amendment.*` in the surrounding form.
 */
export function AmendmentFields<T extends FieldValues & { amendment: AmendmentValues }>({
  revision,
}: {
  /** The revision this change will become. */
  revision: number;
}) {
  const name = (key: keyof AmendmentValues) => `amendment.${key}` as FieldPath<T>;
  return (
    <fieldset className="bg-muted/40 grid gap-4 rounded-lg border p-4">
      <legend className="flex items-center gap-2 px-1 text-sm font-semibold">
        <IconHistory className="size-4" aria-hidden />
        Amendment r{revision}
      </legend>
      <p className="text-muted-foreground -mt-2 text-xs">
        This calendar is published, so the change is recorded with a reason.
      </p>
      <FormSelectField<T>
        name={name("reason")}
        label="Reason"
        required
        placeholder="Why it changes"
        options={reasonOptions}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormTextField<T> name={name("reference")} label="Notice / memo no." placeholder="Optional" />
        <FormTextField<T> name={name("note")} label="Note" placeholder="Optional" />
      </div>
    </fieldset>
  );
}
