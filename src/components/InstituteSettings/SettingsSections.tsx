import { errorMessage } from "@/api/errors";
import type {
  SettingChoice,
  SettingsRead,
  SettingsSection,
} from "@/api/services/settingsService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardFooter from "@/components/common/Card/CardFooter";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import Dialog from "@/components/common/Dialog";
import DialogContent from "@/components/common/Dialog/DialogContent";
import DialogDescription from "@/components/common/Dialog/DialogDescription";
import DialogFooter from "@/components/common/Dialog/DialogFooter";
import DialogHeader from "@/components/common/Dialog/DialogHeader";
import DialogTitle from "@/components/common/Dialog/DialogTitle";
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
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount } from "@/i18n/format";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconInfoCircle, IconRestore } from "@tabler/icons-react";
import { useBlocker } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { z } from "zod";
import {
  fieldsOf,
  fromForm,
  isWhole,
  NONE,
  SECTION_FIELDS,
  SECTION_ORDER,
  toForm,
  type FieldSpec,
  type FieldState,
  type GenericSection,
} from "./fields";

export type SaveSection = (
  section: SettingsSection,
  patch: Record<string, unknown>
) => Promise<SettingsRead>;

type SettingsSectionsProps = {
  data: SettingsRead;
  /** Omit for the read-only view (school admins). */
  onSave?: SaveSection;
};

/**
 * Institute settings as one card per section (spec institute-settings).
 * Each card saves on its own; leaving with unsaved changes asks first.
 * Without `onSave` the same cards render read-only.
 */
export function SettingsSections({ data, onSave }: SettingsSectionsProps) {
  const { t } = useTranslation("settings");
  const editable = !!onSave && data.editable;
  const [dirty, setDirty] = useState<GenericSection[]>([]);
  const markDirty = useCallback(
    (section: GenericSection, isDirty: boolean) =>
      setDirty((current) => {
        const has = current.includes(section);
        if (isDirty === has) return current;
        return isDirty
          ? [...current, section]
          : current.filter((s) => s !== section);
      }),
    []
  );
  const blocker = useBlocker({
    shouldBlockFn: () => dirty.length > 0,
    enableBeforeUnload: () => dirty.length > 0,
    withResolver: true,
  });

  return (
    <div className="grid gap-6">
      {!editable && (
        <p className="bg-muted/40 text-muted-foreground flex items-start gap-2 rounded-xl border px-4 py-3 text-sm">
          <IconInfoCircle className="mt-0.5 size-4 shrink-0" />
          {t("managed")}
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        {SECTION_ORDER.map((section) => (
          <SectionCard
            key={section}
            section={section}
            fields={fieldsOf(data.sections, section)}
            choices={data.choices}
            onSave={editable ? onSave : undefined}
            onDirtyChange={markDirty}
          />
        ))}
      </div>
      <Dialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => !open && blocker.reset?.()}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("unsaved.title")}</DialogTitle>
            <DialogDescription>
              {t("unsaved.description", {
                sections: dirty.map((s) => t(`sections.${s}.title`)).join(", "),
              })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => blocker.reset?.()}>
              {t("unsaved.stay")}
            </Button>
            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
              {t("unsaved.leave")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type SectionCardProps = {
  section: GenericSection;
  fields: Record<string, FieldState>;
  choices: SettingsRead["choices"] | undefined;
  onSave?: SaveSection;
  onDirtyChange: (section: GenericSection, dirty: boolean) => void;
};

function SectionCard({
  section,
  fields,
  choices,
  onSave,
  onDirtyChange,
}: SectionCardProps) {
  const { t } = useTranslation("settings");
  const specs = SECTION_FIELDS[section];
  const values = useMemo(
    () =>
      Object.fromEntries(
        specs.map((spec) => [spec.name, toForm(fields[spec.name]?.value)])
      ),
    [fields, specs]
  );
  const schema = useMemo(
    () =>
      z.object(
        Object.fromEntries(
          specs.map((spec) => [
            spec.name,
            spec.kind === "number"
              ? z.string().refine((v) => isWhole(v, spec.min, spec.max), {
                  message: t("errors.range", {
                    min: spec.min,
                    max: spec.max,
                  }),
                })
              : z.string(),
          ])
        )
      ),
    [specs, t]
  );
  const form = useForm<Record<string, string>>({
    resolver: zodResolver(schema),
    values,
    resetOptions: { keepDirtyValues: false },
  });
  const [saving, setSaving] = useState(false);
  const isDirty = form.formState.isDirty;
  // Report to the page so leaving can warn (SET-04).
  useEffect(
    () => onDirtyChange(section, isDirty),
    [onDirtyChange, section, isDirty]
  );

  const title = t(`sections.${section}.title`);
  const save = async (patch: Record<string, unknown>, message: string) => {
    if (!onSave) return;
    setSaving(true);
    try {
      await onSave(section, patch);
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  const submit = form.handleSubmit((next) => {
    const dirtyFields = form.formState.dirtyFields;
    const patch = Object.fromEntries(
      specs
        .filter((spec) => dirtyFields[spec.name])
        .map((spec) => [spec.name, fromForm(spec, next[spec.name])])
    );
    return save(patch, t("saved", { section: title }));
  });

  return (
    <Card className="min-w-0 gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">{title}</CardTitle>
        <CardDescription>
          {t(`sections.${section}.description`)}
        </CardDescription>
      </CardHeader>
      <FormProvider {...form}>
        <form onSubmit={submit} noValidate className="grid gap-4">
          <CardContent className="grid gap-5">
            {specs.map((spec) => (
              <SettingFieldRow
                key={spec.name}
                spec={spec}
                state={fields[spec.name]}
                choices={
                  spec.kind === "choice" ? (choices?.[spec.name] ?? []) : []
                }
                readOnly={!onSave}
                busy={saving}
                control={form.control}
                onReset={() =>
                  save(
                    { [spec.name]: null },
                    t("resetDone", { field: t(`fields.${spec.name}.label`) })
                  )
                }
              />
            ))}
          </CardContent>
          {onSave && (
            <CardFooter className="justify-end">
              <Button type="submit" disabled={!isDirty || saving}>
                {saving ? t("saving") : t("save")}
              </Button>
            </CardFooter>
          )}
        </form>
      </FormProvider>
    </Card>
  );
}

type SettingFieldRowProps = {
  spec: FieldSpec;
  state: FieldState | undefined;
  /** Options of a `choice` field. */
  choices: SettingChoice[];
  readOnly: boolean;
  busy: boolean;
  control: ReturnType<typeof useForm<Record<string, string>>>["control"];
  onReset: () => void;
};

function SettingFieldRow({
  spec,
  state,
  choices,
  readOnly,
  busy,
  control,
  onReset,
}: SettingFieldRowProps) {
  const { t, i18n } = useTranslation("settings");
  const bn = i18n.resolvedLanguage === "bn";
  // value → label for select and choice fields ("none" first for choices).
  const options: { value: string; label: string }[] =
    spec.kind === "select"
      ? spec.options.map((option) => ({
          value: option,
          label: t(`${spec.optionKey}.${option}` as "options.locale.none"),
        }))
      : spec.kind === "choice"
        ? [
            { value: NONE, label: t("options.noLimit") },
            ...choices.map((c) => ({
              value: c.value,
              label: (bn && c.label_bn) || c.label,
            })),
          ]
        : [];
  const overridden = state?.override !== null && state?.override !== undefined;
  const label = t(`fields.${spec.name}.label`);
  const show = (value: unknown): string =>
    spec.kind === "number"
      ? formatCount(Number(value))
      : (options.find((o) => o.value === toForm(value))?.label ?? "—");
  const hint =
    spec.kind === "number"
      ? t(`fields.${spec.name}.hint`, { min: spec.min, max: spec.max })
      : t(`fields.${spec.name}.hint` as "fields.default_locale.hint");

  return (
    <FormField
      control={control}
      name={spec.name}
      render={({ field }) => (
        <FormItem className="grid min-w-0 gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FormLabel>{label}</FormLabel>
            <StatusBadge tone={overridden ? "purple" : "neutral"}>
              {overridden ? t("badge.overridden") : t("badge.default")}
            </StatusBadge>
          </div>
          {readOnly ? (
            <p className="text-sm font-semibold">{show(state?.value)}</p>
          ) : spec.kind !== "number" ? (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={busy}
            >
              <FormControl>
                <SelectTrigger className="w-full min-w-0 [&>span]:truncate">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <FormControl>
              <Input
                type="number"
                inputMode="numeric"
                min={spec.min}
                max={spec.max}
                className="w-32"
                disabled={busy}
                {...field}
              />
            </FormControl>
          )}
          <FormDescription>
            {hint}
            {overridden && (
              <> · {t("defaultIs", { value: show(state?.default) })}</>
            )}
          </FormDescription>
          <FormMessage />
          {!readOnly && overridden && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              disabled={busy}
              onClick={onReset}
            >
              <IconRestore className="size-4" />
              {t("reset")}
            </Button>
          )}
        </FormItem>
      )}
    />
  );
}
