import {
  getPublicForm,
  listPublicForms,
  submitApplication,
  type PublicFormItem,
  type SubmitResult,
} from "@/api/services/admissionPublicService";
import { isApiError, toApiError } from "@/api/services/identityService";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Skeleton } from "@/components/common/skeleton";
import { CLASS_FIELD_KEY, type Answers } from "@/components/FormEngine/answers";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { suggestLocale, useLocale } from "@/hooks/useLocale";
import { formatTaka } from "@/utils/currency";
import { IconCalendarDue, IconCash, IconSearch } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { formatDhaka } from "@/utils/dhakaTime";
import { applyCopy } from "../shared/copy";
import { Notice } from "../shared/Notice";
import { InstituteHeader } from "../shared/InstituteHeader";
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
  const locale = useLocale();
  const copy = applyCopy[locale];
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
  const locale = useLocale();
  const copy = applyCopy[locale];
  // One key per filled-in form: pressing Submit again after a network error
  // can't create a second application.
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>();

  const definition = useQuery({
    queryKey: ["public-admission", slug, form.id],
    queryFn: () => getPublicForm(slug, form.id),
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
  if (definition.isError || !definition.data || !settings) {
    return <Notice tone="error" title={copy.errors.closed} />;
  }

  const submit = async (answers: Answers) => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitApplication(slug, form.id, {
        answers: { ...answers, [CLASS_FIELD_KEY]: className },
        className,
        idempotencyKey,
      });
      onSubmitted(result);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.fields) setServerErrors({ ...apiError.fields });
      setError(
        apiError.error === "rate_limited"
          ? copy.errors.rateLimited
          : (apiError.error as string) === "duplicate_application"
            ? copy.errors.duplicate
            : apiError.status === 404
              ? copy.errors.closed
              : apiError.status === 0
                ? copy.errors.network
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
              {copy.lastDate(formatDhaka(closesAt))}
            </li>
          )}
          {fee ? (
            <li className="flex items-center gap-2">
              <IconCash className="size-4 shrink-0" />
              {copy.fee(formatTaka(fee))}
            </li>
          ) : null}
        </ul>
      )}
      {error && <Notice tone="error" title={error} />}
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
        submitting={submitting}
        serverErrors={serverErrors}
        onComplete={submit}
      />
    </div>
  );
}
