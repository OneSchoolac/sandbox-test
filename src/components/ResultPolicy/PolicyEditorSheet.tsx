import { errorMessage } from "@/api/errors";
import { isApiError } from "@/api/services/identityService";
import {
  EXAM_TYPES,
  POLICY_SECTIONS,
  type ExamChoice,
  type PolicyComponent,
  type PolicyDocument,
  type PolicyOverride,
  type PolicySection,
  type SubjectChoice,
} from "@/api/services/resultPolicyService";
import Button from "@/components/common/Button";
import { InfoTip } from "@/components/InfoTip";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Switch } from "@/components/common/Switch";
import { Label } from "@/components/common/Label";
import { formatNumber } from "@/i18n/format";
import { cn } from "@/lib/utils";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { createContext, useContext, useId, useState } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldPath,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { blankComponent, cleanDocument, weightTotal } from "./policyText";

type Doc = PolicyDocument;
type Name = FieldPath<Doc>;
const as = (name: string) => name as Name;

/** Server field errors by document path ("components.1.weight"). */
const ErrorsContext = createContext<Record<string, string>>({});

function FieldError({ path }: { path: string }) {
  const message = useContext(ErrorsContext)[path];
  if (!message) return null;
  return (
    <p role="alert" className="text-destructive text-xs">
      {message}
    </p>
  );
}

/** Errors at or under `prefix` that no field below shows. */
function SectionErrors({
  prefix,
  shown,
}: {
  prefix: string;
  shown?: string[];
}) {
  const errors = useContext(ErrorsContext);
  const rows = Object.entries(errors).filter(
    ([k]) =>
      (k === prefix || k.startsWith(`${prefix}.`)) && !shown?.includes(k),
  );
  if (!rows.length) return null;
  return (
    <div role="alert" className="text-destructive grid gap-1 text-xs">
      {rows.map(([k, v]) => (
        <p key={k}>{v}</p>
      ))}
    </div>
  );
}

function Help({ about, text }: { about: string; text?: string }) {
  const { t } = useTranslation("resultPolicy");
  if (!text) return null;
  return <InfoTip label={t("help.about", { name: about })} text={text} />;
}

function NumField({
  control,
  name,
  label,
  help,
  hint,
  className,
}: {
  control: Control<Doc>;
  name: string;
  label: string;
  help?: string;
  hint?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id} className="text-sm font-semibold">
          {label}
        </Label>
        <Help about={label} text={help} />
      </div>
      <Controller
        control={control}
        name={as(name)}
        render={({ field }) => (
          <Input
            id={id}
            type="number"
            inputMode="numeric"
            className="h-10"
            value={field.value == null ? "" : String(field.value)}
            onChange={(e) =>
              field.onChange(
                e.target.value === "" ? null : Number(e.target.value),
              )
            }
            onBlur={field.onBlur}
          />
        )}
      />
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      <FieldError path={name} />
    </div>
  );
}

function TextField({
  control,
  name,
  label,
  help,
  className,
}: {
  control: Control<Doc>;
  name: string;
  label: string;
  help?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id} className="text-sm font-semibold">
          {label}
        </Label>
        <Help about={label} text={help} />
      </div>
      <Controller
        control={control}
        name={as(name)}
        render={({ field }) => (
          <Input
            id={id}
            className="h-10"
            value={typeof field.value === "string" ? field.value : ""}
            onChange={(e) => field.onChange(e.target.value)}
            onBlur={field.onBlur}
          />
        )}
      />
      <FieldError path={name} />
    </div>
  );
}

function ChoiceField({
  control,
  name,
  label,
  help,
  options,
  className,
}: {
  control: Control<Doc>;
  name: string;
  label: string;
  help?: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <div className="flex items-center gap-1.5">
        <Label htmlFor={id} className="text-sm font-semibold">
          {label}
        </Label>
        <Help about={label} text={help} />
      </div>
      <Controller
        control={control}
        name={as(name)}
        render={({ field }) => (
          <Select
            value={typeof field.value === "string" ? field.value : ""}
            onValueChange={field.onChange}
          >
            <SelectTrigger id={id} className="h-10 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <FieldError path={name} />
    </div>
  );
}

function SwitchField({
  control,
  name,
  label,
  help,
}: {
  control: Control<Doc>;
  name: string;
  label: string;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <div className="flex items-center gap-3">
        <Controller
          control={control}
          name={as(name)}
          render={({ field }) => (
            <Switch
              id={id}
              checked={field.value === true}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <Label htmlFor={id} className="text-sm">
          {label}
        </Label>
        <Help about={label} text={help} />
      </div>
      <FieldError path={name} />
    </div>
  );
}

function SubjectChecks({
  control,
  name,
  label,
  help,
  subjects,
}: {
  control: Control<Doc>;
  name:
    | "pass_rules.core_subject_ids"
    | "pass_rules.must_pass_not_counted_subject_ids";
  label: string;
  help: string;
  subjects: SubjectChoice[];
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
        {label}
        <Help about={label} text={help} />
      </legend>
      {subjects.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("editor.pass.noSubjects")}
        </p>
      ) : (
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <div className="grid gap-2 sm:grid-cols-2">
              {subjects.map((s) => {
                const checked = field.value.includes(s.id);
                return (
                  <label key={s.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(on) =>
                        field.onChange(
                          on
                            ? [...field.value, s.id]
                            : field.value.filter((x) => x !== s.id),
                        )
                      }
                    />
                    {(bn && s.name_bn) || s.name_en}
                  </label>
                );
              })}
            </div>
          )}
        />
      )}
      <SectionErrors prefix={name} />
    </fieldset>
  );
}

function Block({
  section,
  forClass,
  own,
  onOwn,
  children,
}: {
  section: PolicySection;
  forClass: boolean;
  own: boolean;
  onOwn: (on: boolean) => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation("resultPolicy");
  const id = useId();
  return (
    <section className="grid gap-4 border-t pt-5 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-1.5 font-semibold">
          {t(`sections.${section}`)}
          <Help
            about={t(`sections.${section}`)}
            text={t(`help.sections.${section}`)}
          />
        </h3>
        {forClass && (
          <div className="flex items-center gap-2">
            <Switch id={id} checked={own} onCheckedChange={onOwn} />
            <Label htmlFor={id} className="text-sm">
              {t("editor.ownSection")}
            </Label>
          </div>
        )}
      </div>
      {own ? (
        children
      ) : (
        <p className="text-muted-foreground text-sm">{t("editor.inherits")}</p>
      )}
    </section>
  );
}

function ComponentRow({
  control,
  index,
  exams,
  onRemove,
}: {
  control: Control<Doc>;
  index: number;
  exams: ExamChoice[];
  onRemove: () => void;
}) {
  const { t } = useTranslation("resultPolicy");
  const at = `components.${index}`;
  const c = useWatch({
    control,
    name: `components.${index}`,
  }) as PolicyComponent;
  const reportOnly = c.kind === "manual" && !c.counted;
  return (
    <div className="bg-muted/40 grid gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          {t(`kinds.${c.kind}`)}
          <Help about={t(`kinds.${c.kind}`)} text={t(`help.kinds.${c.kind}`)} />
        </span>
        <Button type="button" variant="ghost" size="icon" onClick={onRemove}>
          <IconTrash className="size-4" />
          <span className="sr-only">{t("editor.removeRow")}</span>
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {c.kind === "exam" && (
          <>
            <Controller
              control={control}
              name={as(`${at}.exam_id`)}
              render={({ field }) => (
                <div className="grid content-start gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <Label className="text-sm font-semibold">
                      {t("editor.components.exam")}
                    </Label>
                    <Help
                      about={t("editor.components.exam")}
                      text={t("help.exam")}
                    />
                  </div>
                  <Select
                    value={field.value ? String(field.value) : "type"}
                    onValueChange={(v) =>
                      field.onChange(v === "type" ? null : v)
                    }
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="type">
                        {t("editor.components.byType")}
                      </SelectItem>
                      {exams.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError path={`${at}.exam_id`} />
                </div>
              )}
            />
            {!c.exam_id && (
              <ChoiceField
                control={control}
                name={`${at}.exam_type`}
                help={t("help.examType")}
                label={t("editor.components.examType")}
                options={EXAM_TYPES.map((x) => ({
                  value: x,
                  label: t(`examTypes.${x}`),
                }))}
              />
            )}
          </>
        )}
        {c.kind === "class_tests" && (
          <>
            <ChoiceField
              control={control}
              name={`${at}.aggregate`}
              help={t("help.aggregate")}
              label={t("editor.components.aggregate")}
              options={(["all", "average", "best_n"] as const).map((x) => ({
                value: x,
                label: t(`editor.components.aggregates.${x}`),
              }))}
            />
            {c.aggregate === "best_n" && (
              <NumField
                control={control}
                name={`${at}.best_n`}
                help={t("help.bestN")}
                label={t("editor.components.bestN")}
              />
            )}
          </>
        )}
        {c.kind === "manual" && (
          <>
            <TextField
              control={control}
              name={`${at}.label_en`}
              help={t("help.label")}
              label={t("editor.components.labelEn")}
            />
            <TextField
              control={control}
              name={`${at}.label_bn`}
              label={t("editor.components.labelBn")}
            />
            <NumField
              control={control}
              name={`${at}.max_marks`}
              help={t("help.maxMarks")}
              label={t("editor.components.maxMarks")}
            />
            <ChoiceField
              control={control}
              name={`${at}.entered_by`}
              help={t("help.enteredBy")}
              label={t("editor.components.enteredBy")}
              options={(["subject_teacher", "class_teacher"] as const).map(
                (x) => ({
                  value: x,
                  label: t(`editor.components.enteredByOptions.${x}`),
                }),
              )}
            />
            <div className="sm:col-span-2">
              <SwitchField
                control={control}
                name={`${at}.counted`}
                help={t("help.counted")}
                label={t("editor.components.counted")}
              />
            </div>
          </>
        )}
        {!reportOnly && (
          <>
            <ChoiceField
              control={control}
              name={`${at}.mode`}
              help={t("help.mode")}
              label={t("editor.components.mode")}
              options={(["weight", "add"] as const).map((x) => ({
                value: x,
                label: t(`editor.components.modes.${x}`),
              }))}
            />
            {c.mode === "weight" ? (
              <NumField
                control={control}
                name={`${at}.weight`}
                help={t("help.weight")}
                label={t("editor.components.weight")}
              />
            ) : (
              <NumField
                control={control}
                name={`${at}.scale_to`}
                help={t("help.scaleTo")}
                label={t("editor.components.scaleTo")}
                hint={t("editor.components.scaleHint")}
              />
            )}
          </>
        )}
      </div>
      <SectionErrors
        prefix={at}
        shown={[
          "exam_id",
          "exam_type",
          "aggregate",
          "best_n",
          "label_en",
          "label_bn",
          "max_marks",
          "entered_by",
          "counted",
          "mode",
          "weight",
          "scale_to",
        ].map((f) => `${at}.${f}`)}
      />
    </div>
  );
}

function Components({
  control,
  exams,
}: {
  control: Control<Doc>;
  exams: ExamChoice[];
}) {
  const { t } = useTranslation("resultPolicy");
  const { fields, append, remove } = useFieldArray({
    control,
    name: "components",
    keyName: "_id",
  });
  const components = useWatch({ control, name: "components" });
  const [kind, setKind] = useState<PolicyComponent["kind"]>("exam");
  return (
    <div className="grid gap-3">
      <p className="text-muted-foreground text-sm">
        {t("editor.components.hint")}
      </p>
      {fields.map((f, i) => (
        <ComponentRow
          key={f._id}
          control={control}
          index={i}
          exams={exams}
          onRemove={() => remove(i)}
        />
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={kind}
          onValueChange={(v) => setKind(v as PolicyComponent["kind"])}
        >
          <SelectTrigger
            className="h-10 w-44"
            aria-label={t("editor.components.kind")}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["exam", "class_tests", "manual"] as const).map((k) => (
              <SelectItem key={k} value={k}>
                {t(`kinds.${k}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant="outline"
          onClick={() => append(blankComponent(kind, components))}
        >
          <IconPlus className="size-4" />
          {t("editor.components.add")}
        </Button>
        <span className="text-muted-foreground ml-auto text-sm">
          {t("editor.components.total", {
            total: formatNumber(weightTotal(components)),
          })}
        </span>
      </div>
    </div>
  );
}

function AttendanceBands({ control }: { control: Control<Doc> }) {
  const { t } = useTranslation("resultPolicy");
  const { fields, append, remove } = useFieldArray({
    control,
    name: "attendance.bands",
  });
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
        {t("editor.attendance.bands")}
        <Help about={t("editor.attendance.bands")} text={t("help.bands")} />
      </legend>
      {fields.map((f, i) => (
        <div key={f.id} className="flex items-end gap-2">
          <NumField
            control={control}
            name={`attendance.bands.${i}.min_percent`}
            label={t("editor.attendance.bandFrom")}
            className="flex-1"
          />
          <NumField
            control={control}
            name={`attendance.bands.${i}.marks`}
            label={t("editor.attendance.bandMarks")}
            className="flex-1"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => remove(i)}
          >
            <IconTrash className="size-4" />
            <span className="sr-only">{t("editor.removeRow")}</span>
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={() => append({ min_percent: 0, marks: 0 })}
      >
        <IconPlus className="size-4" />
        {t("editor.attendance.addBand")}
      </Button>
      <FieldError path="attendance.bands" />
    </fieldset>
  );
}

function DivisionBands({ control }: { control: Control<Doc> }) {
  const { t } = useTranslation("resultPolicy");
  const { fields, append, remove } = useFieldArray({
    control,
    name: "grading.division_bands" as "attendance.bands",
  });
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
        {t("editor.grading.divisions")}
        <Help
          about={t("editor.grading.divisions")}
          text={t("help.divisions")}
        />
      </legend>
      {fields.map((f, i) => (
        <div
          key={f.id}
          className="grid grid-cols-2 items-end gap-2 rounded-lg border p-2 sm:grid-cols-[5rem_1fr_1fr_auto_auto]"
        >
          <NumField
            control={control}
            name={`grading.division_bands.${i}.min_percent`}
            label={t("editor.attendance.bandFrom")}
          />
          <TextField
            control={control}
            name={`grading.division_bands.${i}.name_en`}
            label={t("editor.grading.divisionEn")}
          />
          <TextField
            control={control}
            name={`grading.division_bands.${i}.name_bn`}
            label={t("editor.grading.divisionBn")}
          />
          <SwitchField
            control={control}
            name={`grading.division_bands.${i}.passed`}
            label={t("editor.grading.passed")}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => remove(i)}
          >
            <IconTrash className="size-4" />
            <span className="sr-only">{t("editor.removeRow")}</span>
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={() =>
          (
            append as unknown as (v: {
              min_percent: number;
              name_en: string;
              name_bn: string;
              passed: boolean;
            }) => void
          )({ min_percent: 0, name_en: "", name_bn: "", passed: true })
        }
      >
        <IconPlus className="size-4" />
        {t("editor.grading.addDivision")}
      </Button>
      <FieldError path="grading.division_bands" />
    </fieldset>
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  yearName: string;
  /** Set for a class's own policy; empty for the institute default. */
  className_?: string;
  initial: PolicyDocument;
  /** Class only: the sections it overrides now. */
  ownSections?: PolicySection[];
  exams: ExamChoice[];
  subjects: SubjectChoice[];
  onSave: (document: PolicyDocument | PolicyOverride) => Promise<unknown>;
};

/** Edit the institute default or a class's own sections (spec stories 8–34). */
export function PolicyEditorSheet({
  open,
  onOpenChange,
  yearName,
  className_,
  initial,
  ownSections,
  exams,
  subjects,
  onSave,
}: Props) {
  const { t } = useTranslation("resultPolicy");
  const forClass = className_ !== undefined;
  const form = useForm<Doc>({ defaultValues: initial });
  const control = form.control;
  const [own, setOwn] = useState<Record<PolicySection, boolean>>(
    () =>
      Object.fromEntries(
        POLICY_SECTIONS.map((s) => [
          s,
          !forClass || (ownSections ?? []).includes(s),
        ]),
      ) as Record<PolicySection, boolean>,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const marksMode = useWatch({ control, name: "attendance.marks_mode" });
  const graceOn = useWatch({ control, name: "grace.enabled" });
  const scheme = useWatch({ control, name: "grading.scheme" });
  const conditional = useWatch({
    control,
    name: "promotion.conditional_enabled",
  });

  const block = (section: PolicySection, children: React.ReactNode) => (
    <Block
      section={section}
      forClass={forClass}
      own={own[section]}
      onOwn={(on) => setOwn((o) => ({ ...o, [section]: on }))}
    >
      {children}
      <FieldError path={section} />
    </Block>
  );

  const submit = form.handleSubmit(async (values) => {
    setErrors({});
    setSaving(true);
    const doc = cleanDocument(values);
    const body: PolicyDocument | PolicyOverride = forClass
      ? Object.fromEntries(
          POLICY_SECTIONS.filter((s) => own[s]).map((s) => [s, doc[s]]),
        )
      : doc;
    try {
      await onSave(body);
      toast.success(t("editor.saved"));
      onOpenChange(false);
    } catch (err) {
      if (isApiError(err) && err.fields) {
        setErrors(err.fields);
        toast.error(t("editor.fixErrors"));
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-2xl"
        // Autofocus would land on an info icon and open its tooltip.
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">
            {forClass
              ? t("editor.classTitle", { name: className_ })
              : t("editor.defaultTitle")}
          </SheetTitle>
          <SheetDescription>
            {t("editor.description", { year: yearName })}
          </SheetDescription>
        </SheetHeader>
        <ErrorsContext.Provider value={errors}>
          <form
            onSubmit={submit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="grid flex-1 content-start gap-5 overflow-y-auto px-4 py-5 sm:px-6">
              <SectionErrors prefix="document" />
              {block(
                "components",
                <Components control={control} exams={exams} />,
              )}
              {block(
                "missing_exam",
                <ChoiceField
                  control={control}
                  name="missing_exam.excused_absence"
                  help={t("help.excused")}
                  label={t("editor.missingExam.label")}
                  options={(["rescale", "count_zero"] as const).map((x) => ({
                    value: x,
                    label: t(`editor.missingExam.options.${x}`),
                  }))}
                />,
              )}
              {block(
                "pass_rules",
                <>
                  <NumField
                    control={control}
                    name="pass_rules.pass_percent"
                    help={t("help.passPercent")}
                    label={t("editor.pass.percent")}
                    className="sm:max-w-xs"
                  />
                  <SwitchField
                    control={control}
                    name="pass_rules.annual_pass_required"
                    help={t("help.annualPass")}
                    label={t("editor.pass.annual")}
                  />
                  <SubjectChecks
                    control={control}
                    name="pass_rules.core_subject_ids"
                    help={t("help.core")}
                    label={t("editor.pass.core")}
                    subjects={subjects}
                  />
                  <SubjectChecks
                    control={control}
                    name="pass_rules.must_pass_not_counted_subject_ids"
                    help={t("help.notCounted")}
                    label={t("editor.pass.notCounted")}
                    subjects={subjects}
                  />
                </>,
              )}
              {block(
                "attendance",
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ChoiceField
                      control={control}
                      name="attendance.marks_mode"
                      help={t("help.marksMode")}
                      label={t("editor.attendance.marksMode")}
                      options={(["off", "bands", "deduction"] as const).map(
                        (x) => ({
                          value: x,
                          label: t(`editor.attendance.modes.${x}`),
                        }),
                      )}
                    />
                    {marksMode !== "off" && (
                      <ChoiceField
                        control={control}
                        name="attendance.apply_to"
                        help={t("help.applyTo")}
                        label={t("editor.attendance.applyTo")}
                        options={(["each_subject", "total"] as const).map(
                          (x) => ({
                            value: x,
                            label: t(`editor.attendance.applyOptions.${x}`),
                          }),
                        )}
                      />
                    )}
                  </div>
                  {marksMode === "bands" && (
                    <AttendanceBands control={control} />
                  )}
                  {marksMode === "deduction" && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <NumField
                        control={control}
                        name="attendance.deduction_below_percent"
                        help={t("help.below")}
                        label={t("editor.attendance.below")}
                      />
                      <NumField
                        control={control}
                        name="attendance.deduction_step_percent"
                        help={t("help.step")}
                        label={t("editor.attendance.step")}
                      />
                      <NumField
                        control={control}
                        name="attendance.deduction_marks_per_step"
                        help={t("help.perStep")}
                        label={t("editor.attendance.perStep")}
                      />
                      <NumField
                        control={control}
                        name="attendance.deduction_max_marks"
                        help={t("help.maxDeduction")}
                        label={t("editor.attendance.maxDeduction")}
                      />
                    </div>
                  )}
                  <NumField
                    control={control}
                    name="attendance.minimum_percent"
                    help={t("help.minimum")}
                    label={t("editor.attendance.minimum")}
                    hint={t("editor.attendance.minimumHint")}
                  />
                </>,
              )}
              {block(
                "grace",
                <>
                  <SwitchField
                    control={control}
                    name="grace.enabled"
                    help={t("help.graceEnabled")}
                    label={t("editor.grace.enabled")}
                  />
                  {graceOn && (
                    <div className="grid grid-cols-3 gap-3">
                      <NumField
                        control={control}
                        name="grace.per_subject"
                        help={t("help.perSubject")}
                        label={t("editor.grace.perSubject")}
                      />
                      <NumField
                        control={control}
                        name="grace.max_subjects"
                        help={t("help.maxSubjects")}
                        label={t("editor.grace.maxSubjects")}
                      />
                      <NumField
                        control={control}
                        name="grace.max_total"
                        help={t("help.maxTotal")}
                        label={t("editor.grace.maxTotal")}
                      />
                      <ChoiceField
                        control={control}
                        name="grace.reach"
                        help={t("help.reach")}
                        label={t("editor.grace.reach")}
                        className="col-span-3 sm:col-span-2"
                        options={(["pass", "grade_edge"] as const).map((x) => ({
                          value: x,
                          label: t(`editor.grace.reachOptions.${x}`),
                        }))}
                      />
                    </div>
                  )}
                </>,
              )}
              {block(
                "grading",
                <>
                  <ChoiceField
                    control={control}
                    name="grading.scheme"
                    help={t("help.scheme")}
                    label={t("editor.grading.scheme")}
                    className="sm:max-w-xs"
                    options={(
                      [
                        "class",
                        "gpa",
                        "letter",
                        "division",
                        "descriptive",
                      ] as const
                    ).map((x) => ({
                      value: x,
                      label: t(`schemes.${x}`),
                    }))}
                  />
                  {scheme === "division" ? (
                    <DivisionBands control={control} />
                  ) : (
                    scheme === "gpa" && (
                      <p className="text-muted-foreground text-sm">
                        {t("editor.grading.bandsDefault")}
                      </p>
                    )
                  )}
                </>,
              )}
              {block(
                "promotion",
                <>
                  <SwitchField
                    control={control}
                    name="promotion.conditional_enabled"
                    help={t("help.conditional")}
                    label={t("editor.promotion.conditional")}
                  />
                  {conditional && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <NumField
                          control={control}
                          name="promotion.max_failed_subjects"
                          help={t("help.maxFailed")}
                          label={t("editor.promotion.maxFailed")}
                        />
                        <NumField
                          control={control}
                          name="promotion.min_final_percent"
                          help={t("help.minPercent")}
                          label={t("editor.promotion.minPercent")}
                        />
                      </div>
                      <TextField
                        control={control}
                        name="promotion.condition_text_en"
                        help={t("help.conditionText")}
                        label={t("editor.promotion.conditionEn")}
                      />
                      <TextField
                        control={control}
                        name="promotion.condition_text_bn"
                        label={t("editor.promotion.conditionBn")}
                      />
                      <p className="text-muted-foreground text-xs">
                        {t("editor.promotion.coreNote")}
                      </p>
                    </>
                  )}
                </>,
              )}
              {block(
                "merit",
                <div className="grid gap-3 sm:grid-cols-2">
                  <ChoiceField
                    control={control}
                    name="merit.source"
                    help={t("help.meritSource")}
                    label={t("editor.merit.source")}
                    options={(["final", "annual"] as const).map((x) => ({
                      value: x,
                      label: t(`editor.merit.sources.${x}`),
                    }))}
                  />
                  <ChoiceField
                    control={control}
                    name="merit.failed_students"
                    help={t("help.meritFailed")}
                    label={t("editor.merit.failed")}
                    options={(["none", "after_passed"] as const).map((x) => ({
                      value: x,
                      label: t(`editor.merit.failedOptions.${x}`),
                    }))}
                  />
                </div>,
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
              <Button type="submit" disabled={saving}>
                {t("editor.save")}
              </Button>
            </SheetFooter>
          </form>
        </ErrorsContext.Provider>
      </SheetContent>
    </Sheet>
  );
}
