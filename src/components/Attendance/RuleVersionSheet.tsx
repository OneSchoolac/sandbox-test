import { applyFieldErrors, errorMessage } from "@/api/errors";
import type {
  RuleFieldsInput,
  RuleMode,
  RuleVersion,
} from "@/api/services/attendanceService";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormLabel from "@/components/common/Form/FormLabel";
import FormMessage from "@/components/common/Form/FormMessage";
import { Input } from "@/components/common/Input";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FormDateField } from "@/components/FormFields/FormDateField";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { formatCount } from "@/i18n/format";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { z } from "zod";

/** "default" = the class goes back to the institute default (classes only). */
type ModeChoice = RuleMode | "default";

const MODES: RuleMode[] = ["once_a_day", "chosen_periods", "every_period"];
const PERIOD_CHOICES = ["1", "2", "3", "4", "5", "6", "7", "8", "last"];
/** Whole-number fields; the optional ones are empty for "none". */
const FINE_FIELDS = [
  "fine_absent",
  "fine_late",
  "fine_missing_later",
  "free_absences",
  "free_lates",
  "monthly_fine_limit",
] as const;
type FineField = (typeof FINE_FIELDS)[number];
const OPTIONAL_FINES: FineField[] = [
  "fine_missing_later",
  "monthly_fine_limit",
];

type Values = {
  starts_on: string;
  mode: ModeChoice;
  periods: string[];
  low_attendance_percent: string;
} & Record<FineField, string>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** yyyy-mm-dd: the server's today (Dhaka), the earliest start date. */
  today: string;
  /** The class's name for a class rule; omit for the institute default. */
  classLabel?: string;
  /** A planned version to edit; omit to add a new one. */
  version?: RuleVersion;
  onSave: (body: RuleFieldsInput) => Promise<unknown>;
};

const text = (n: number | null | undefined) =>
  n === null || n === undefined ? "" : String(n);

function defaults(today: string, version?: RuleVersion): Values {
  return {
    starts_on: version?.starts_on ?? today,
    mode: version
      ? version.uses_default
        ? "default"
        : (version.mode ?? "once_a_day")
      : "once_a_day",
    periods: version?.periods.length ? version.periods.map(String) : ["1"],
    low_attendance_percent: text(version?.low_attendance_percent),
    fine_absent: text(version?.fine_absent ?? 0),
    fine_late: text(version?.fine_late ?? 0),
    fine_missing_later: text(version?.fine_missing_later),
    free_absences: text(version?.free_absences ?? 0),
    free_lates: text(version?.free_lates ?? 0),
    monthly_fine_limit: text(version?.monthly_fine_limit),
  };
}

const wholeOrEmpty = (v: string) => v.trim() === "" || /^\d+$/.test(v.trim());
const toNumber = (v: string) => (v.trim() === "" ? null : Number(v));

/**
 * Add or edit a rule version for the institute default or one class
 * (AT-O-03 to AT-O-07, AT-O-16). Fine amounts are whole taka; they are only
 * stored until fines are charged (#56).
 */
export function RuleVersionSheet({
  open,
  onOpenChange,
  today,
  classLabel,
  version,
  onSave,
}: Props) {
  const { t } = useTranslation("attendance");
  const forClass = classLabel !== undefined;
  const schema = useMemo(() => {
    const whole = z.string().refine(wholeOrEmpty, t("editor.errors.whole"));
    return z
      .object({
        starts_on: z
          .string()
          .min(1, t("editor.errors.date"))
          .refine((v) => v >= today, t("editor.errors.past")),
        mode: z.enum([
          "once_a_day",
          "chosen_periods",
          "every_period",
          "default",
        ]),
        periods: z.array(z.string()),
        low_attendance_percent: z
          .string()
          .refine(
            (v) =>
              v.trim() === "" ||
              (/^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 100),
            t("editor.errors.range")
          ),
        fine_absent: whole,
        fine_late: whole,
        fine_missing_later: whole,
        free_absences: whole,
        free_lates: whole,
        monthly_fine_limit: whole,
      })
      .refine((v) => v.mode !== "chosen_periods" || v.periods.length > 0, {
        path: ["periods"],
        message: t("editor.errors.periods"),
      });
  }, [t, today]);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults(today, version),
  });
  const mode = form.watch("mode");
  const busy = form.formState.isSubmitting;

  const submit = form.handleSubmit(async (v) => {
    const body: RuleFieldsInput =
      v.mode === "default"
        ? { starts_on: v.starts_on, uses_default: true }
        : {
            starts_on: v.starts_on,
            mode: v.mode,
            periods:
              v.mode === "chosen_periods"
                ? v.periods.map((p) => (p === "last" ? "last" : Number(p)))
                : [],
            low_attendance_percent: toNumber(v.low_attendance_percent),
            fine_absent: toNumber(v.fine_absent) ?? 0,
            fine_late: toNumber(v.fine_late) ?? 0,
            fine_missing_later: toNumber(v.fine_missing_later),
            free_absences: toNumber(v.free_absences) ?? 0,
            free_lates: toNumber(v.free_lates) ?? 0,
            monthly_fine_limit: toNumber(v.monthly_fine_limit),
          };
    try {
      await onSave(body);
      toast.success(t("editor.saved"));
      onOpenChange(false);
    } catch (err) {
      if (!applyFieldErrors(form, err)) toast.error(errorMessage(err));
    }
  });

  const title = version
    ? t("editor.editTitle")
    : forClass
      ? t("editor.classTitle", { name: classLabel })
      : t("editor.title");
  const modeOptions: { value: ModeChoice; label: string }[] = [
    ...MODES.map((m) => ({ value: m, label: t(`rules.modes.${m}`) })),
    ...(forClass
      ? [{ value: "default" as const, label: t("rules.usesDefault") }]
      : []),
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">{title}</SheetTitle>
          <SheetDescription>
            {forClass && version ? `${classLabel} · ` : ""}
            {t("editor.description")}
          </SheetDescription>
        </SheetHeader>
        <FormProvider {...form}>
          <form
            onSubmit={submit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-5">
              <FormDateField<Values>
                name="starts_on"
                label={t("editor.startsOn")}
                description={t("editor.startsOnHint")}
                required
              />
              <FormSelectField<Values>
                name="mode"
                label={t("editor.mode")}
                description={
                  mode === "default" ? t("editor.usesDefaultHint") : undefined
                }
                options={modeOptions}
                required
              />
              {mode === "chosen_periods" && (
                <FormField
                  control={form.control}
                  name="periods"
                  render={({ field }) => (
                    <FormItem className="grid gap-2">
                      <FormLabel className="font-semibold">
                        {t("editor.periods")}
                      </FormLabel>
                      <FormControl>
                        <ChipGroup
                          type="multiple"
                          aria-label={t("editor.periods")}
                          value={field.value}
                          onValueChange={field.onChange}
                          options={PERIOD_CHOICES.map((p) => ({
                            value: p,
                            label:
                              p === "last"
                                ? t("editor.periodLast")
                                : formatCount(Number(p)),
                          }))}
                        />
                      </FormControl>
                      <FormDescription>
                        {t("editor.periodsHint")}
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
              {mode !== "default" && (
                <>
                  <NumberField
                    form={form}
                    name="low_attendance_percent"
                    label={t("editor.lowLevel")}
                    hint={t("editor.lowLevelHint")}
                  />
                  <fieldset className="grid gap-4 border-t pt-5">
                    <legend className="sr-only">
                      {t("editor.fines.title")}
                    </legend>
                    <div className="grid gap-1">
                      <p className="font-semibold">{t("editor.fines.title")}</p>
                      <p className="text-muted-foreground text-sm">
                        {t("editor.fines.hint")}
                      </p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {FINE_FIELDS.map((name) => (
                        <NumberField
                          key={name}
                          form={form}
                          name={name}
                          label={t(`editor.fines.${name}.label`)}
                          hint={t(`editor.fines.${name}.hint`)}
                          placeholder={
                            OPTIONAL_FINES.includes(name)
                              ? t("editor.fines.none")
                              : undefined
                          }
                        />
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
            </div>
            <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                {t("editor.cancel")}
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? t("editor.saving") : t("editor.save")}
              </Button>
            </SheetFooter>
          </form>
        </FormProvider>
      </SheetContent>
    </Sheet>
  );
}

function NumberField({
  form,
  name,
  label,
  hint,
  placeholder,
}: {
  form: UseFormReturn<Values>;
  name: FineField | "low_attendance_percent";
  label: string;
  hint: string;
  placeholder?: string;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="grid content-start gap-2">
          <FormLabel className="font-semibold">{label}</FormLabel>
          <FormControl>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              className="w-32"
              placeholder={placeholder}
              {...field}
            />
          </FormControl>
          <FormDescription>{hint}</FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
