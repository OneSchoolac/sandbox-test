import {
  getPublicForm,
  listPublicForms,
  lookupReadmission,
  submitApplication,
  type ReadmissionIdentity,
  type ReadmissionLookup,
  type ReadmissionSibling,
  type SubmitResult,
} from "@/api/services/admissionPublicService";
import { isApiError, toApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Skeleton } from "@/components/common/skeleton";
import { CLASS_FIELD_KEY, type Answers } from "@/components/FormEngine/answers";
import { FormRenderer } from "@/components/FormEngine/FormRenderer";
import { toAsciiDigits } from "@/components/FormEngine/utils";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { useAppLocale } from "@/i18n/locale";
import { fill, useStrings } from "@/i18n/strings";
import { initialsOf, toneFor } from "@/lib/identity";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconCircleCheck } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { withoutClassQuestion } from "../ApplyPage/utils";
import { InstituteHeader } from "../shared/InstituteHeader";
import { Notice } from "../shared/Notice";

const route = getRouteApi("/apply/$slug/readmission");

const localMobile = (value: string) =>
  toAsciiDigits(value)
    .replace(/\D/g, "")
    .replace(/^880/, "")
    .replace(/^0/, "")
    .slice(0, 10);

/**
 * Re-admission (পুনঃভর্তি, PRD 12 §4.5): a current student, found by student ID +
 * guardian mobile, re-admits into the class the school decided at year end. No
 * account. Separate from online admission.
 */
export default function ReadmissionPage() {
  const { slug } = route.useParams();
  const locale = useAppLocale();
  const copy = useStrings("admission", "readmission");
  const [studentId, setStudentId] = useState("");
  const [mobile, setMobile] = useState("");
  const [touched, setTouched] = useState(false);
  const [identity, setIdentity] = useState<ReadmissionIdentity | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  /** The last child's answers, offered to the next child (same guardian). */
  const [carried, setCarried] = useState<Answers>({});

  const school = useQuery({
    queryKey: ["public-admission", slug],
    queryFn: () => listPublicForms(slug),
  });
  const find = useMutation({
    mutationFn: (body: ReadmissionIdentity) => lookupReadmission(slug, body),
  });
  const failure = find.error ? toApiError(find.error) : null;
  // "Wait for the result / the office" isn't the family's mistake: shown as
  // info, in Bangla from local copy (the API message is English, with the name).
  const waiting =
    failure?.status === 409 && failure.error in copy.waiting
      ? locale === "en" && typeof failure.details.message === "string"
        ? failure.details.message
        : copy.waiting[failure.error as keyof typeof copy.waiting]
      : null;
  const message =
    failure && !waiting
      ? failure.status === 404
        ? copy.notFound
        : failure.error === "rate_limited"
          ? copy.rateLimited
          : typeof failure.details.message === "string" &&
              failure.status === 409
            ? failure.details.message
            : copy.generic
      : null;
  const found = find.data;
  // Siblings come with a found child, or with a child who must wait (409).
  const siblings: ReadmissionSibling[] =
    found?.siblings ??
    (Array.isArray(failure?.details.siblings)
      ? (failure.details.siblings as ReadmissionSibling[])
      : []);

  // "Another student" keeps the mobile: it is usually the same guardian.
  const reset = () => {
    find.reset();
    setIdentity(null);
    setResult(null);
    setStudentId("");
    setTouched(false);
  };
  const lookUp = (admissionNumber: string) => {
    if (!identity) return;
    const body = { ...identity, admission_number: admissionNumber };
    setResult(null);
    setStudentId(admissionNumber);
    setIdentity(body);
    find.mutate(body);
    window.scrollTo({ top: 0 });
  };

  return (
    <>
      {(found?.institute ?? school.data?.institute) && (
        <InstituteHeader
          institute={found?.institute ?? school.data!.institute}
          subtitle={copy.title}
        />
      )}
      {!found && (
        <form
          noValidate
          className="bg-card grid gap-4 rounded-xl border p-5"
          onSubmit={(event) => {
            event.preventDefault();
            setTouched(true);
            if (!studentId.trim() || !/^1\d{9}$/.test(mobile)) return;
            const body = {
              admission_number: toAsciiDigits(studentId.trim()),
              guardian_mobile: `+880${mobile}`,
            };
            setIdentity(body);
            find.mutate(body);
          }}
        >
          <div>
            <h1 className="text-xl font-semibold">{copy.title}</h1>
            <p className="text-muted-foreground mt-1 text-sm">{copy.hint}</p>
          </div>
          <label className="grid gap-1.5 text-sm font-semibold">
            {copy.studentId}
            <Input
              value={studentId}
              onChange={(event) => setStudentId(event.target.value)}
              placeholder={copy.studentIdPlaceholder}
              autoComplete="off"
              className="h-11"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold">
            {copy.mobile}
            <span className="relative">
              <span className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-normal">
                +880
              </span>
              <Input
                type="tel"
                value={mobile}
                onChange={(event) => setMobile(localMobile(event.target.value))}
                placeholder={copy.mobilePlaceholder}
                inputMode="numeric"
                autoComplete="tel-national"
                className="h-11 pl-14"
              />
            </span>
          </label>
          {touched && !studentId.trim() && (
            <p className="text-destructive text-sm">{copy.required}</p>
          )}
          {touched && !/^1\d{9}$/.test(mobile) && (
            <p className="text-destructive text-sm">{copy.invalidMobile}</p>
          )}
          {waiting && <Notice title={waiting} />}
          {message && <Notice tone="error" title={message} />}
          {siblings.length > 0 && (
            <SiblingList siblings={siblings} onReadmit={lookUp} />
          )}
          <Button size="lg" type="submit" disabled={find.isPending}>
            {find.isPending ? copy.finding : copy.find}
          </Button>
        </form>
      )}

      {found && identity && (
        <>
          <StudentCard found={found} />
          {result || found.application ? (
            <div className="bg-card grid justify-items-center gap-2 rounded-xl border p-6 text-center">
              <IconCircleCheck className={`size-10 ${toneTextClass.success}`} />
              <h2 className="text-lg font-semibold">{copy.done}</h2>
              <p className="font-mono text-2xl font-semibold tracking-wide">
                {result?.application_number ??
                  found.application?.application_number}
              </p>
              <p className="text-muted-foreground max-w-md text-sm">
                {result
                  ? copy.doneHint
                  : fill(copy.already, {
                      number: found.application?.application_number ?? "",
                    })}
              </p>
            </div>
          ) : found.forms.length === 0 ? (
            <Notice title={copy.noForm} />
          ) : (
            <ReadmissionForm
              key={found.student.admission_number}
              slug={slug}
              formId={found.forms[0].id}
              className={found.next_class.name}
              identity={identity}
              carried={carried}
              onSubmitted={(submitted, answers) => {
                setResult(submitted);
                setCarried(answers);
              }}
            />
          )}
          {siblings.length > 0 && (
            <SiblingList siblings={siblings} onReadmit={lookUp} />
          )}
          <Button
            variant="outline"
            className="justify-self-center"
            onClick={reset}
          >
            {copy.another}
          </Button>
        </>
      )}
    </>
  );
}

function StudentCard({ found }: { found: ReadmissionLookup }) {
  const copy = useStrings("admission", "readmission");
  const { student } = found;
  return (
    <div className="bg-card flex items-center gap-4 rounded-xl border p-5">
      {student.photo_url ? (
        <img
          src={student.photo_url}
          alt=""
          className="size-14 rounded-full object-cover"
        />
      ) : (
        <InitialsAvatar
          initials={initialsOf(student.name)}
          tone={toneFor(student.name)}
          className="size-14"
        />
      )}
      <div className="grid gap-0.5">
        <p className="text-lg font-semibold">{student.name}</p>
        <p className="text-muted-foreground text-sm">
          {student.admission_number} ·{" "}
          {fill(copy.current, {
            placement: found.current.placement,
            year: found.current.year,
          })}
          {found.decision && ` · ${copy.decision[found.decision] ?? ""}`}
        </p>
        <p className="text-ring text-sm font-semibold">
          {fill(copy.next, { className: found.next_class.name })}
        </p>
      </div>
    </div>
  );
}

function SiblingList({
  siblings,
  onReadmit,
}: {
  siblings: ReadmissionSibling[];
  onReadmit: (admissionNumber: string) => void;
}) {
  const copy = useStrings("admission", "readmission");
  return (
    <section className="bg-card grid gap-3 rounded-xl border p-5">
      <div>
        <h2 className="font-semibold">{copy.siblingsTitle}</h2>
        <p className="text-muted-foreground text-sm">{copy.siblingsHint}</p>
      </div>
      <ul className="divide-border grid divide-y">
        {siblings.map((sibling) => (
          <li
            key={sibling.admission_number}
            className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
          >
            <div className="grid min-w-0 flex-1 gap-0.5">
              <span className="font-medium">{sibling.name}</span>
              <span className="text-muted-foreground text-sm">
                {[
                  sibling.admission_number,
                  sibling.current,
                  sibling.next_class && `→ ${sibling.next_class}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <span
                className={cn(
                  "text-sm",
                  sibling.status === "can_apply"
                    ? "text-ring font-semibold"
                    : sibling.status === "applied"
                      ? toneTextClass.success
                      : "text-muted-foreground"
                )}
              >
                {copy.sibling[sibling.status]}
                {sibling.application_number &&
                  ` · ${sibling.application_number}`}
              </span>
            </div>
            {sibling.status === "can_apply" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => onReadmit(sibling.admission_number)}
              >
                {copy.readmitSibling}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Guardian-level answers to offer the next child: typed values only. Ticks
 * (declarations) are confirmed again and files are uploaded again. */
function carryOver(answers: Answers): Answers {
  return Object.fromEntries(
    Object.entries(answers).filter(
      ([, value]) =>
        typeof value === "string" ||
        (Array.isArray(value) &&
          value.every((item) => typeof item === "string"))
    )
  );
}

type FormProps = {
  slug: string;
  formId: string;
  className: string;
  identity: ReadmissionIdentity;
  carried: Answers;
  onSubmitted: (result: SubmitResult, answers: Answers) => void;
};

function ReadmissionForm({
  slug,
  formId,
  className,
  identity,
  carried,
  onSubmitted,
}: FormProps) {
  const locale = useAppLocale();
  const copy = useStrings("admission", "readmission");
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>();
  const definition = useQuery({
    queryKey: ["public-admission", slug, formId],
    queryFn: () => getPublicForm(slug, formId),
    retry: (count, err) =>
      !(isApiError(err) && err.status === 404) && count < 2,
  });
  const sections = useMemo(
    () => withoutClassQuestion(definition.data?.sections ?? []),
    [definition.data]
  );

  if (definition.isPending)
    return <Skeleton className="h-96 w-full rounded-xl" />;
  const settings = definition.data?.settings;
  if (!definition.data || !settings)
    return <Notice tone="error" title={copy.noForm} />;

  const submit = async (answers: Answers) => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitApplication(slug, formId, {
        answers: { ...answers, [CLASS_FIELD_KEY]: className },
        className,
        idempotencyKey,
        readmission: identity,
      });
      onSubmitted(result, answers);
      window.scrollTo({ top: 0 });
    } catch (err) {
      const apiError = toApiError(err);
      if (apiError.fields) setServerErrors({ ...apiError.fields });
      setError(
        apiError.error === "rate_limited"
          ? copy.rateLimited
          : typeof apiError.details.message === "string"
            ? apiError.details.message
            : copy.generic
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-4">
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
        completeLabel={copy.submit}
        submitting={submitting}
        serverErrors={serverErrors}
        initialAnswers={{
          ...carryOver(carried),
          phone: identity.guardian_mobile,
        }}
        onComplete={(answers) => void submit(answers)}
      />
    </div>
  );
}
