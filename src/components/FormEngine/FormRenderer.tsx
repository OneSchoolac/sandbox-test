import Button from "@/components/common/Button";
import { cn } from "@/lib/utils";
import type {
  FormFieldDef,
  FormSectionDef,
  FormSettings,
  Locale,
} from "@/types/formBuilder";
import { useEffect, useId, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  buildAnswerSchema,
  defaultAnswers,
  isFieldVisible,
  type Answers,
  type RenderContext,
} from "./answers";
import { FieldControl } from "./FieldControl";
import { allFields, localize } from "./utils";

type FormRendererProps = {
  sections: FormSectionDef[];
  settings: FormSettings;
  context?: RenderContext;
  locale?: Locale;
  /** Shown above the steps, e.g. the institute card in the preview. */
  header?: React.ReactNode;
  /** Label of the final button. */
  completeLabel?: string;
  /** Disables the final button while the answers are being sent. */
  submitting?: boolean;
  /** Field errors from the server ({ answer key: message }); the form jumps to
   * the first step that has one. Pass a new object to show them again. */
  serverErrors?: Record<string, string>;
  /** Answers known up front (e.g. the mobile a re-admission was found with). */
  initialAnswers?: Answers;
  onComplete: (answers: Answers) => void;
};

const COPY = {
  en: {
    next: "Next",
    back: "Back",
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    submit: "Submit application",
    sending: "Sending…",
  },
  bn: {
    next: "পরবর্তী",
    back: "পেছনে",
    step: (n: number, of: number) => `ধাপ ${n} / ${of}`,
    submit: "আবেদন জমা দিন",
    sending: "পাঠানো হচ্ছে…",
  },
};

/**
 * Applicant-facing renderer for an admission form definition. With
 * settings.layout "steps" each section is a step (Figma 02.03); only the
 * visible fields of the current step are validated before moving on.
 */
export function FormRenderer({
  sections,
  settings,
  context,
  locale = "en",
  header,
  completeLabel,
  submitting = false,
  serverErrors,
  initialAnswers,
  onComplete,
}: FormRendererProps) {
  const copy = COPY[locale];
  const formId = useId();
  const stepped = settings.layout === "steps" && sections.length > 1;
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);

  const form = useForm<Answers>({
    defaultValues: {
      ...defaultAnswers(allFields(sections)),
      ...initialAnswers,
    },
  });
  const answers = form.watch();

  const pageSections = stepped ? [sections[step]] : sections;
  const visible = (fields: FormFieldDef[]) =>
    fields.filter((field) => isFieldVisible(field, answers, context));

  /** Validate the current page; maps zod issues onto react-hook-form errors. */
  const validatePage = () => {
    const fields = visible(pageSections.flatMap((section) => section.fields));
    form.clearErrors();
    const result = buildAnswerSchema(fields, locale).safeParse(
      form.getValues()
    );
    if (result.success) return true;
    for (const issue of result.error.issues) {
      form.setError(String(issue.path[0]), { message: issue.message });
    }
    const first = result.error.issues[0]?.path[0];
    if (first !== undefined) form.setFocus(String(first));
    return false;
  };

  const goTo = (target: number) => {
    setStep(target);
    setReached((value) => Math.max(value, target));
  };

  const onNext = () => {
    if (!validatePage()) return;
    if (stepped && step < sections.length - 1) {
      goTo(step + 1);
      return;
    }
    onComplete(form.getValues());
  };

  const isLast = !stepped || step === sections.length - 1;

  // Server-side field errors: show them and open the step that holds the first.
  useEffect(() => {
    if (!serverErrors) return;
    const keys = Object.keys(serverErrors);
    if (!keys.length) return;
    const target = sections.findIndex((section) =>
      section.fields.some((field) => keys.includes(field.key))
    );
    if (stepped && target >= 0) {
      setStep(target);
      setReached((value) => Math.max(value, target));
    }
    for (const key of keys) form.setError(key, { message: serverErrors[key] });
  }, [serverErrors, sections, stepped, form]);

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onNext();
      }}
      className="bg-card overflow-hidden rounded-xl border"
    >
      {header && <div className="bg-muted/40 border-b px-5 py-4">{header}</div>}

      {stepped && (
        <ol className="flex flex-wrap gap-2 px-5 pt-5" aria-label="Steps">
          {sections.map((section, index) => (
            <li key={section.id}>
              <button
                type="button"
                disabled={index > reached}
                aria-current={index === step ? "step" : undefined}
                onClick={() => goTo(index)}
                className={cn(
                  "rounded-full border px-3 py-1 text-sm font-semibold disabled:opacity-60",
                  index === step
                    ? "border-ring/40 bg-ring/10 text-ring"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                {index + 1}.{" "}
                {localize(section.stepLabel ?? section.title, locale)}
              </button>
            </li>
          ))}
        </ol>
      )}

      <div className="flex flex-col gap-6 p-5">
        {pageSections.map((section) => (
          <fieldset key={section.id} className="grid gap-5">
            <legend className={cn("mb-4 font-semibold", stepped && "sr-only")}>
              {localize(section.title, locale)}
            </legend>
            {section.description && (
              <p className="text-muted-foreground -mt-2 text-sm">
                {localize(section.description, locale)}
              </p>
            )}
            <div
              className={cn(
                "grid gap-x-5 gap-y-4",
                settings.columns === 2 && "sm:grid-cols-2"
              )}
            >
              {visible(section.fields).map((field) => {
                const inputId = `${formId}-${field.key}`;
                const error = form.formState.errors[field.key]?.message;
                const help = localize(field.help, locale);
                return (
                  <div
                    key={field.id}
                    className={cn(
                      "grid content-start gap-2",
                      field.width === "full" && "sm:col-span-2"
                    )}
                  >
                    <label htmlFor={inputId} className="text-sm font-semibold">
                      {localize(field.label, locale)}
                      {field.required && (
                        <span aria-hidden className="text-destructive">
                          {" "}
                          *
                        </span>
                      )}
                    </label>
                    <Controller
                      control={form.control}
                      name={field.key}
                      render={({ field: control }) => (
                        <FieldControl
                          field={field}
                          id={inputId}
                          value={control.value}
                          onChange={control.onChange}
                          onBlur={control.onBlur}
                          invalid={!!error}
                          describedBy={`${inputId}-hint`}
                          locale={locale}
                        />
                      )}
                    />
                    <div id={`${inputId}-hint`} className="grid gap-1">
                      {help && (
                        <p className="text-muted-foreground text-xs">{help}</p>
                      )}
                      {error && (
                        <p className="text-destructive text-xs">
                          {String(error)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex items-center gap-3 border-t px-5 py-4">
        {stepped && (
          <p className="text-muted-foreground flex-1 text-sm">
            {copy.step(step + 1, sections.length)}
          </p>
        )}
        <div className="ml-auto flex gap-2">
          {stepped && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={step === 0}
              onClick={() => setStep((value) => value - 1)}
            >
              {copy.back}
            </Button>
          )}
          <Button type="submit" size="lg" disabled={isLast && submitting}>
            {!isLast
              ? copy.next
              : submitting
                ? copy.sending
                : (completeLabel ?? copy.submit)}
          </Button>
        </div>
      </div>
    </form>
  );
}
