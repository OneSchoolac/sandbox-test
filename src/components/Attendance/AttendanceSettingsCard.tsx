import { applyFieldErrors, errorMessage } from "@/api/errors";
import {
  SETTINGS_BOUNDS,
  type FineMode,
  type SectionPatch,
  type SettingsSections,
} from "@/api/services/settingsService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardFooter from "@/components/common/Card/CardFooter";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormLabel from "@/components/common/Form/FormLabel";
import FormMessage from "@/components/common/Form/FormMessage";
import { Input } from "@/components/common/Input";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Switch } from "@/components/common/Switch";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount } from "@/i18n/format";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { FormProvider, useForm, type Path } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { z } from "zod";

type Section = SettingsSections["attendance"];
const SWITCHES = [
  "late_enabled",
  "absence_sms",
  "missing_later_sms",
  "exam_day_attendance",
] as const;
const FINE_MODES: FineMode[] = ["off", "track_only", "visible"];
const { correction_hours: HOURS, low_attendance_percent: PERCENT } =
  SETTINGS_BOUNDS;

const whole = (min: number, max: number, optional: boolean) => (v: string) =>
  (optional && v.trim() === "") ||
  (/^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max);

type Values = {
  late_enabled: boolean;
  absence_sms: boolean;
  missing_later_sms: boolean;
  exam_day_attendance: boolean;
  correction_hours: string;
  low_attendance_percent: string;
  fine_mode: FineMode;
};

const toValues = (s: Section): Values => ({
  late_enabled: s.late_enabled.value,
  absence_sms: s.absence_sms.value,
  missing_later_sms: s.missing_later_sms.value,
  exam_day_attendance: s.exam_day_attendance.value,
  correction_hours:
    s.correction_hours.value === null ? "" : String(s.correction_hours.value),
  low_attendance_percent: String(s.low_attendance_percent.value),
  fine_mode: s.fine_mode.value,
});

type Props = {
  section: Section;
  /** Omit to show the values read-only. */
  onSave?: (patch: SectionPatch<"attendance">) => Promise<unknown>;
};

/** The institute-wide attendance settings (AT-O-10…15). One audit row per save. */
export function AttendanceSettingsCard({ section, onSave }: Props) {
  const { t } = useTranslation("attendance");
  const schema = useMemo(
    () =>
      z.object({
        late_enabled: z.boolean(),
        absence_sms: z.boolean(),
        missing_later_sms: z.boolean(),
        exam_day_attendance: z.boolean(),
        correction_hours: z
          .string()
          .refine(whole(HOURS.min, HOURS.max, true), t("settings.range", HOURS)),
        low_attendance_percent: z
          .string()
          .refine(
            whole(PERCENT.min, PERCENT.max, false),
            t("settings.range", PERCENT)
          ),
        fine_mode: z.enum(["off", "track_only", "visible"]),
      }),
    [t]
  );
  const values = useMemo(() => toValues(section), [section]);
  const form = useForm<Values>({ resolver: zodResolver(schema), values });
  const { isDirty, isSubmitting, dirtyFields } = form.formState;
  const readOnly = !onSave;

  const submit = form.handleSubmit(async (next) => {
    if (!onSave) return;
    const patch: SectionPatch<"attendance"> = {};
    for (const key of SWITCHES) if (dirtyFields[key]) patch[key] = next[key];
    if (dirtyFields.correction_hours)
      patch.correction_hours =
        next.correction_hours.trim() === "" ? null : Number(next.correction_hours);
    if (dirtyFields.low_attendance_percent)
      patch.low_attendance_percent = Number(next.low_attendance_percent);
    if (dirtyFields.fine_mode) patch.fine_mode = next.fine_mode;
    try {
      await onSave(patch);
      toast.success(t("settings.saved"));
    } catch (err) {
      if (!applyFieldErrors(form, err)) toast.error(errorMessage(err));
    }
  });

  const badge = (name: keyof Section) => {
    const changed = section[name].override !== null;
    return (
      <StatusBadge tone={changed ? "purple" : "neutral"}>
        {changed ? t("settings.badgeChanged") : t("settings.badgeDefault")}
      </StatusBadge>
    );
  };
  const label = (name: keyof Section) => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <FormLabel>{t(`settings.fields.${name}.label`)}</FormLabel>
      {badge(name)}
    </div>
  );
  const numberField = (
    name: "correction_hours" | "low_attendance_percent",
    bounds: { min: number; max: number }
  ) => (
    <FormField<Values>
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="grid min-w-0 gap-2">
          {label(name)}
          {readOnly ? (
            <p className="text-sm font-semibold">
              {name === "correction_hours"
                ? section.correction_hours.value === null
                  ? t("settings.endOfDay")
                  : t("settings.hours", { count: section.correction_hours.value })
                : `${formatCount(section.low_attendance_percent.value)}%`}
            </p>
          ) : (
            <FormControl>
              <Input
                type="number"
                inputMode="numeric"
                min={bounds.min}
                max={bounds.max}
                className="w-40"
                placeholder={
                  name === "correction_hours"
                    ? t("settings.fields.correction_hours.placeholder")
                    : undefined
                }
                disabled={isSubmitting}
                {...field}
                value={field.value as string}
              />
            </FormControl>
          )}
          <FormDescription>
            {t(`settings.fields.${name}.hint`, bounds)}
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <Card className="min-w-0 gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">{t("settings.title")}</CardTitle>
        <CardDescription>
          {readOnly ? t("settings.readOnly") : t("settings.description")}
        </CardDescription>
      </CardHeader>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <CardContent className="grid gap-5">
            {SWITCHES.map((name) => (
              <FormField<Values>
                key={name}
                control={form.control}
                name={name as Path<Values>}
                render={({ field }) => (
                  <FormItem className="grid min-w-0 gap-2">
                    {label(name)}
                    <div className="flex items-center gap-3">
                      <FormControl>
                        <Switch
                          checked={field.value as boolean}
                          onCheckedChange={field.onChange}
                          disabled={readOnly || isSubmitting}
                          aria-label={t(`settings.fields.${name}.label`)}
                        />
                      </FormControl>
                      <span className="text-sm font-medium">
                        {field.value ? t("settings.on") : t("settings.off")}
                      </span>
                    </div>
                    <FormDescription>
                      {t(`settings.fields.${name}.hint`)}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            {numberField("correction_hours", HOURS)}
            {numberField("low_attendance_percent", PERCENT)}
            <FormField<Values>
              control={form.control}
              name="fine_mode"
              render={({ field }) => (
                <FormItem className="grid min-w-0 gap-2">
                  {label("fine_mode")}
                  {readOnly ? (
                    <p className="text-sm font-semibold">
                      {t(`settings.fineModes.${section.fine_mode.value}`)}
                    </p>
                  ) : (
                    <Select
                      value={field.value as string}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full min-w-0 [&>span]:truncate">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {FINE_MODES.map((mode) => (
                          <SelectItem key={mode} value={mode}>
                            {t(`settings.fineModes.${mode}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <FormDescription>
                    {t("settings.fields.fine_mode.hint")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
          {!readOnly && (
            <CardFooter className="justify-end">
              <Button type="submit" disabled={!isDirty || isSubmitting}>
                {isSubmitting ? t("settings.saving") : t("settings.save")}
              </Button>
            </CardFooter>
          )}
        </form>
      </FormProvider>
    </Card>
  );
}
