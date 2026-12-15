import {
  getPublicForm,
  listPublicForms,
  submitApplication,
  type PublicFormItem,
  type SubjectChoices,
  type SubmitResult,
} from "@/api/services/admissionPublicService";
import { isApiError, toApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Skeleton } from "@/components/common/skeleton";
import { CLASS_FIELD_KEY, type Answers } from "@/components/FormEngine/answers";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { suggestLocale, useAppLocale } from "@/i18n/locale";
import { fill, useStrings } from "@/i18n/strings";
import { formatTaka } from "@/utils/currency";
import { IconCalendarDue, IconCash, IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { formatDhaka } from "@/utils/dhakaTime";
import { Notice } from "../shared/Notice";
import { InstituteHeader } from "../shared/InstituteHeader";
import { SubjectChoicesFields } from "../shared/SubjectChoicesFields";
import {
  asksAnything,
  choiceProblems,
  matchGroup,
} from "../shared/subjectChoices";
import { Submitted } from "./Submitted";
import { openClasses, withoutClassQuestion } from "./utils";

const route = getRouteApi("/apply/$slug/");

/**
 * Public admission form of one institute (pilot D2): pick the class, fill in
 * the bilingual form with photo and documents, submit, get the application
 * number. No account.
 */
export default function ApplyPage() {
  const { slug } = route.useParams();
  const copy = useStrings("admission", "apply");
  const readmission = useStrings("admission", "readmission");
  const [className, setClassName] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  const forms = useQuery({
    queryKey: ["public-admission", slug],
    queryFn: () => listPublicForms(slug),
    retry: (count, error) =>
      !(isApiError(error) && error.status === 404) && count < 2,
  });
  const classes = useMemo(
    () => openClasses(forms.data?.items ?? []),
    [forms.data]
  );
  // One open class: no need to ask.
  const chosen =
    classes.find((item) => item.className === className) ??
    (classes.length === 1 ? classes[0] : undefined);

  if (forms.isPending) {
    return (
      <div className="grid gap-4" aria-label={copy.loading}>
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }
  if (forms.isError || !forms.data) {
    return <Notice tone="error" title={copy.notFound} />;
  }

  const { institute } = forms.data;
  const header = (
    <InstituteHeader institute={institute} subtitle={copy.title} />
  );

  if (result) {
    return (
      <>
        {header}
        <Submitted
          slug={slug}
          result={result}
          className={chosen?.className}
          onAnother={() => {
            setResult(null);
            setClassName("");
            setAttempt((value) => value + 1);
          }}
        />
      </>
    );
  }

  return (
    <>
      {header}
      {classes.length === 0 ? (
        <Notice title={copy.closed} detail={copy.closedHint} />
      ) : (
        <>
          <div className="bg-card grid gap-3 rounded-xl border p-5">
            <label htmlFor="apply-class" className="font-semibold">
              {copy.chooseClass}
            </label>
            <Select
              value={chosen?.className ?? ""}
              onValueChange={setClassName}
            >
              <SelectTrigger
                id="apply-class"
                className="w-full data-[size=default]:h-11 sm:max-w-xs"
              >
                <SelectValue placeholder={copy.chooseClassHint} />
              </SelectTrigger>
              <SelectContent>
                {classes.map((item) => (
                  <SelectItem key={item.className} value={item.className}>
                    {item.className}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!chosen && (
              <p className="text-muted-foreground text-sm">
                {copy.chooseClassHint}
              </p>
            )}
          </div>
          {chosen && (
            <ApplicationForm
              key={`${chosen.form.id}:${chosen.className}:${attempt}`}
              slug={slug}
              form={chosen.form}
              className={chosen.className}
              onSubmitted={setResult}
            />
          )}
        </>
      )}
      {forms.data.readmission_open && (
        <Link
          to="/apply/$slug/readmission"
          params={{ slug }}
          className="text-ring flex items-center gap-1.5 self-center text-sm font-semibold hover:underline"
        >
          {readmission.link}
        </Link>
      )}
      <Link
        to="/apply/$slug/status"
        params={{ slug }}
        className="text-ring flex items-center gap-1.5 self-center text-sm font-semibold hover:underline"
      >
        <IconSearch className="size-4" />
        {copy.checkStatus}
      </Link>
    </>
  );
}

type ApplicationFormProps = {
  slug: string;
  form: PublicFormItem;
  className: string;
  onSubmitted: (result: SubmitResult) => void;
};

function ApplicationForm({
  slug,
  form,
  className,
  onSubmitted,
}: ApplicationFormProps) {
  const locale = useAppLocale();
  const copy = useStrings("admission", "apply");
  // One key per filled-in form: pressing Submit again after a network error
  // can't create a second application.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>();
  // PRD 11 step 3: after the form, the family picks the class's subjects.
  const [stage, setStage] = useState<"form" | "subjects">("form");
  const [answersDone, setAnswersDone] = useState<Answers | null>(null);
  const [choices, setChoices] = useState<SubjectChoices>({
    group: null,
    picks: {},
  });
  const [choiceErrors, setChoiceErrors] = useState<Record<string, string>>({});

  const definition = useQuery({
    queryKey: ["public-admission", slug, form.id],
    queryFn: () => getPublicForm(slug, form.id),
    retry: (count, error) =>
      !(isApiError(error) && error.status === 404) && count < 2,
  });
  const settings = definition.data?.settings;
  const sections = useMemo(
    () => withoutClassQuestion(definition.data?.sections ?? []),
    [definition.data]
  );

  // Bangla-first or English-first per form, unless the parent chose (D7).
  const firstLanguage = settings?.languages[0];
  useEffect(() => {
    if (firstLanguage) suggestLocale(firstLanguage);
  }, [firstLanguage]);

  if (definition.isPending) {
    return <Skeleton className="h-96 w-full rounded-xl" />;
  }
  // Only a 404 means the form closed; anything else is a load failure.
  if (isApiError(definition.error) && definition.error.status === 404) {
    return <Notice tone="error" title={copy.errors.closed} />;
  }
  if (!definition.data || !settings) {
    return (
      <div className="grid gap-3">
        <Notice
          tone="error"
          title={copy.errors.loadFailed}
          detail={copy.errors.loadFailedHint}
        />
        <Button
          variant="outline"
          className="justify-self-start"
          disabled={definition.isFetching}
          onClick={() => void definition.refetch()}
        >
          {copy.errors.retry}
        </Button>
      </div>
    );
  }

  const plan = definition.data.subject_plans?.[className];
  const asks = asksAnything(plan);

  const fromForm = (answers: Answers) => {
    if (!plan || !asks) return void submit(answers, null);
    setAnswersDone(answers);
    // The form's group answer, if it has one, starts the Subjects step.
    setChoices((current) => ({
      group: current.group ?? matchGroup(plan, answers.group),
      picks: current.picks,
    }));
    setStage("subjects");
    window.scrollTo({ top: 0 });
  };

  const submitChoices = () => {
    if (!plan || !answersDone) return;
    const problems = choiceProblems(plan, choices, copy.subjects);
    setChoiceErrors(problems);
    if (Object.keys(problems).length) return;
    void submit(answersDone, choices);
  };

  const submit = async (
    answers: Answers,
    subjectChoices: SubjectChoices | null
  ) => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitApplication(slug, form.id, {
        answers: { ...answers, [CLASS_FIELD_KEY]: className },
        className,
        idempotencyKey,
        subjectChoices,
      });
      onSubmitted(result);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const apiError = toApiError(err);
      const fields = apiError.fields ?? {};
      const choiceKeys = Object.keys(fields).filter(
        (key) => key === "subject_group" || key.startsWith("slot:")
      );
      // Errors for something the parent can't see would otherwise be silent.
      const shown = new Set(
        sections.flatMap((section) => section.fields.map((field) => field.key))
      );
      const unseen = Object.entries(fields).filter(
        ([key]) => !shown.has(key) && !choiceKeys.includes(key)
      );
      if (choiceKeys.length) {
        setChoiceErrors(
          Object.fromEntries(choiceKeys.map((key) => [key, fields[key]]))
        );
        setStage("subjects");
      } else if (apiError.fields) {
        setServerErrors({ ...apiError.fields });
        setStage("form");
      }
      setError(
        apiError.error === "rate_limited"
          ? copy.errors.rateLimited
          : (apiError.error as string) === "duplicate_application"
            ? copy.errors.duplicate
            : apiError.status === 404
              ? copy.errors.closed
              : apiError.status === 0
                ? copy.errors.network
                : unseen.length
                  ? `${copy.errors.generic} (${unseen
                      .map(([key, message]) => `${key}: ${message}`)
                      .join(" ")})`
                  : apiError.fields
                    ? copy.errors.fix
                    : copy.errors.generic
      );
    } finally {
      setSubmitting(false);
    }
  };

  const fee = settings.applicationFee;
  const closesAt = definition.data.closes_at ?? form.closes_at;

  return (
    <div className="grid gap-4">
      {(fee || closesAt) && (
        <ul className="bg-muted/40 text-muted-foreground grid gap-2 rounded-xl border px-5 py-4 text-sm">
          {closesAt && (
            <li className="flex items-center gap-2">
              <IconCalendarDue className="size-4 shrink-0" />
              {fill(copy.lastDate, { date: formatDhaka(closesAt) })}
            </li>
          )}
          {fee ? (
            <li className="flex items-center gap-2">
              <IconCash className="size-4 shrink-0" />
              {fill(copy.fee, { amount: formatTaka(fee) })}
            </li>
          ) : null}
        </ul>
      )}
      {error && <Notice tone="error" title={error} />}
      {/* Kept mounted while choosing subjects, so Back keeps every answer. */}
      <div hidden={stage !== "form"}>
        <FormRenderer
          sections={sections}
          settings={settings}
          context={{ applyingClass: className }}
          locale={locale}
          header={
            <p className="font-semibold">
              {definition.data.title} · {className}
            </p>
          }
          completeLabel={asks ? copy.subjects.next : undefined}
          submitting={submitting}
          serverErrors={serverErrors}
          onComplete={fromForm}
        />
      </div>
      {stage === "subjects" && plan && (
        <section className="bg-card grid gap-5 rounded-xl border p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">
              {copy.subjects.title} · {className}
            </h2>
            <p className="text-muted-foreground mt-1 text-sm">
              {copy.subjects.hint}
            </p>
          </div>
          <SubjectChoicesFields
            plan={plan}
            value={choices}
            onChange={(next) => {
              setChoices(next);
              setChoiceErrors({});
            }}
            errors={choiceErrors}
            copy={copy.subjects}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              size="lg"
              disabled={submitting}
              onClick={() => setStage("form")}
            >
              {copy.subjects.back}
            </Button>
            <Button size="lg" disabled={submitting} onClick={submitChoices}>
              {submitting ? copy.subjects.submitting : copy.subjects.submit}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
