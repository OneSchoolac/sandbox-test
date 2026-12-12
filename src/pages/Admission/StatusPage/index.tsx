import {
  checkApplicationStatus,
  listPublicForms,
  type PublicStatus,
} from "@/api/services/admissionPublicService";
import { toApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { StatusBadge } from "@/components/StatusBadge";
import { toAsciiDigits } from "@/components/FormEngine/utils";
import { useLocale } from "@/hooks/useLocale";
import type { Tone } from "@/lib/tones";
import { IconArrowLeft } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import { formatDhaka } from "@/utils/dhakaTime";
import { statusCopy } from "../shared/copy";
import { InstituteHeader } from "../shared/InstituteHeader";
import { Notice } from "../shared/Notice";

const route = getRouteApi("/apply/$slug/status");

const statusTone: Record<string, Tone> = {
  accepted: "success",
  converted: "success",
  rejected: "danger",
  waitlisted: "warning",
  called_for_test: "brand",
  called_for_meeting: "brand",
};

/**
 * A parent checks an application with its number and the guardian mobile
 * (pilot D9). Shows the status and any test or meeting time and place.
 */
export default function StatusPage() {
  const { slug } = route.useParams();
  const copy = statusCopy[useLocale()];
  const [number, setNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [touched, setTouched] = useState(false);

  const institute = useQuery({
    queryKey: ["public-admission", slug],
    queryFn: () => listPublicForms(slug),
    retry: false,
  });
  const check = useMutation({
    mutationFn: () =>
      checkApplicationStatus(slug, {
        application_number: number.trim(),
        guardian_mobile: mobile.trim(),
      }),
  });
  const failure = check.error ? toApiError(check.error) : null;
  const message = failure
    ? failure.status === 404
      ? copy.notFound
      : failure.error === "rate_limited"
        ? copy.rateLimited
        : copy.generic
    : null;

  return (
    <>
      {institute.data && (
        <InstituteHeader
          institute={institute.data.institute}
          subtitle={copy.title}
        />
      )}
      <form
        noValidate
        className="bg-card grid gap-4 rounded-xl border p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setTouched(true);
          if (number.trim() && mobile.trim()) check.mutate();
        }}
      >
        {!institute.data && <h1 className="text-lg font-bold">{copy.title}</h1>}
        <p className="text-muted-foreground text-sm">{copy.hint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="status-number"
            label={copy.number}
            placeholder={copy.numberPlaceholder}
            value={number}
            onChange={(value) => setNumber(toAsciiDigits(value).toUpperCase())}
            error={touched && !number.trim() ? copy.required : undefined}
            autoComplete="off"
          />
          <Field
            id="status-mobile"
            label={copy.mobile}
            placeholder={copy.mobilePlaceholder}
            value={mobile}
            onChange={(value) => setMobile(toAsciiDigits(value))}
            error={touched && !mobile.trim() ? copy.required : undefined}
            type="tel"
            autoComplete="tel"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="sm:justify-self-start"
          disabled={check.isPending}
        >
          {check.isPending ? copy.checking : copy.check}
        </Button>
      </form>

      {message && <Notice tone="error" title={message} />}
      {check.data && !check.isPending && <Result status={check.data} />}

      <Link
        to="/apply/$slug"
        params={{ slug }}
        className="text-ring flex items-center gap-1.5 self-center text-sm font-semibold hover:underline"
      >
        <IconArrowLeft className="size-4" />
        {copy.apply}
      </Link>
    </>
  );
}

function Result({ status }: { status: PublicStatus }) {
  const copy = statusCopy[useLocale()];
  const rows: [string, string | null][] = [
    [copy.applicant, status.applicant_name],
    [copy.className, status.class_name],
    [copy.submitted, formatDhaka(status.submitted_at, false)],
    [
      copy.schedule,
      status.scheduled_at ? formatDhaka(status.scheduled_at) : null,
    ],
    [copy.venue, status.venue],
  ];

  return (
    <section
      aria-live="polite"
      className="bg-card grid gap-4 rounded-xl border p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-lg font-bold">
          {status.application_number}
        </p>
        <StatusBadge tone={statusTone[status.status] ?? "neutral"} dot>
          {status.status_label}
        </StatusBadge>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="grid gap-0.5">
              <dt className="text-muted-foreground text-xs">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}

type FieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
};

function Field({ id, label, error, onChange, ...input }: FieldProps) {
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <Input
        id={id}
        {...input}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        className="h-11"
      />
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}
