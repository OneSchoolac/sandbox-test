import type { MessageChannel } from "@/api/services/assessmentsService";
import { toApiError } from "@/api/services/identityService";
import {
  checkResult,
  getPublicResultExams,
  type ResultCheck,
} from "@/api/services/resultsService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { FilterTabs } from "@/components/FilterTabs";
import { toAsciiDigits } from "@/components/FormEngine/utils";
import { Marksheet } from "@/components/Marksheet";
import { useDocumentLocale } from "@/components/Marksheet/useDocumentLocale";
import {
  examLabel,
  marksheetFromPublished,
} from "@/components/Marksheet/utils";
import { useAppLocale } from "@/i18n/locale";
import { useStrings } from "@/i18n/strings";
import { InstituteHeader } from "@/pages/Admission/shared/InstituteHeader";
import { Notice } from "@/pages/Admission/shared/Notice";
import { IconPrinter } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";

const route = getRouteApi("/check-result/$slug/");

type Mode = "id" | "roll";
const isEmail = (value: string) => value.includes("@");

/**
 * Public result check (PRD 08 R-S1): a guardian or student picks a published
 * exam, names the student by ID or by class and roll, and proves it with a
 * phone or email the school has on record. No login, no one-time code.
 */
export default function CheckResultPage() {
  const { slug } = route.useParams();
  const copy = useStrings("public", "checkResult");
  const [examId, setExamId] = useState("");
  const [mode, setMode] = useState<Mode>("id");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [roll, setRoll] = useState("");
  const [contact, setContact] = useState("");
  const [wantCopy, setWantCopy] = useState(false);
  const [channels, setChannels] = useState<MessageChannel[]>([]);
  const [touched, setTouched] = useState(false);

  const exams = useQuery({
    queryKey: ["public-results", slug],
    queryFn: () => getPublicResultExams(slug),
    retry: false,
  });
  const exam = exams.data?.items.find(
    (item) => item.id === (examId || exams.data?.items[0]?.id)
  );
  const email = isEmail(contact);
  const available: MessageChannel[] = email ? ["email"] : ["sms", "whatsapp"];
  const chosen = wantCopy
    ? channels.filter((channel) => available.includes(channel))
    : [];

  const check = useMutation({
    mutationFn: () =>
      checkResult(slug, {
        exam_id: exam!.id,
        ...(mode === "id"
          ? { admission_number: admissionNumber.trim() }
          : { class_section_id: sectionId, roll_number: Number(roll) }),
        contact: contact.trim(),
        send_copy: chosen,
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

  const identified =
    mode === "id" ? !!admissionNumber.trim() : !!sectionId && Number(roll) > 0;
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (exam && identified && contact.trim()) check.mutate();
  };

  if (exams.isError) return <Notice tone="error" title={copy.unavailable} />;

  return (
    <>
      {exams.data && (
        <InstituteHeader
          institute={{
            name: exams.data.institute.name,
            type: "",
            logo_url: exams.data.institute.logo_url,
          }}
          subtitle={copy.title}
        />
      )}
      {check.data ? (
        <Checked
          result={check.data}
          school={exams.data?.institute.name}
          onAnother={() => check.reset()}
        />
      ) : (
        <form
          noValidate
          onSubmit={submit}
          className="bg-card grid gap-4 rounded-xl border p-5 print:hidden"
        >
          {!exams.data && <h1 className="text-lg font-bold">{copy.title}</h1>}
          <p className="text-muted-foreground text-sm">{copy.hint}</p>
          {exams.data && exams.data.items.length === 0 ? (
            <Notice title={copy.noExams} />
          ) : (
            <>
              <FieldShell id="result-exam" label={copy.exam}>
                <Select
                  value={exam?.id ?? ""}
                  onValueChange={(value) => {
                    setExamId(value);
                    setSectionId("");
                  }}
                >
                  <SelectTrigger id="result-exam" className="h-11 w-full">
                    <SelectValue placeholder={copy.examPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {(exams.data?.items ?? []).map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {examLabel(item.name, item.academic_year_name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FieldShell>
              <FilterTabs
                value={mode}
                onValueChange={setMode}
                items={[
                  { value: "id", label: copy.byId },
                  { value: "roll", label: copy.byRoll },
                ]}
              />
              {mode === "id" ? (
                <TextField
                  id="result-id"
                  label={copy.studentId}
                  placeholder={copy.studentIdPlaceholder}
                  value={admissionNumber}
                  onChange={(value) => setAdmissionNumber(toAsciiDigits(value))}
                  error={
                    touched && !admissionNumber.trim()
                      ? copy.required
                      : undefined
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
                  <FieldShell
                    id="result-section"
                    label={copy.section}
                    error={touched && !sectionId ? copy.required : undefined}
                  >
                    <Select value={sectionId} onValueChange={setSectionId}>
                      <SelectTrigger
                        id="result-section"
                        className="h-11 w-full"
                      >
                        <SelectValue placeholder={copy.sectionPlaceholder} />
                      </SelectTrigger>
                      <SelectContent>
                        {(exam?.sections ?? []).map((section) => (
                          <SelectItem key={section.id} value={section.id}>
                            {section.class_level_name} · {section.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FieldShell>
                  <TextField
                    id="result-roll"
                    label={copy.roll}
                    placeholder="12"
                    inputMode="numeric"
                    value={roll}
                    onChange={(value) =>
                      setRoll(toAsciiDigits(value).replace(/\D/g, ""))
                    }
                    error={
                      touched && !(Number(roll) > 0) ? copy.required : undefined
                    }
                  />
                </div>
              )}
              <TextField
                id="result-contact"
                label={copy.contact}
                placeholder={copy.contactPlaceholder}
                hint={copy.contactHint}
                autoComplete="tel"
                value={contact}
                onChange={(value) => setContact(toAsciiDigits(value))}
                error={touched && !contact.trim() ? copy.required : undefined}
              />
              <div className="grid gap-2">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox
                    checked={wantCopy}
                    onCheckedChange={(checked: boolean | "indeterminate") => {
                      setWantCopy(checked === true);
                      if (checked === true && channels.length === 0)
                        setChannels(available.slice(0, 1));
                    }}
                  />
                  {copy.sendCopy}
                </label>
                {wantCopy && (
                  <div className="flex flex-wrap gap-2 pl-6">
                    {available.map((channel) => (
                      <label
                        key={channel}
                        className="flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm"
                      >
                        <Checkbox
                          checked={channels.includes(channel)}
                          onCheckedChange={() =>
                            setChannels((current) =>
                              current.includes(channel)
                                ? current.filter((c) => c !== channel)
                                : [...current, channel]
                            )
                          }
                        />
                        {copy.channels[channel]}
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-11 w-full"
                disabled={check.isPending || !exam}
              >
                {check.isPending ? copy.checking : copy.check}
              </Button>
            </>
          )}
        </form>
      )}
      {message && (
        <Notice
          tone="error"
          title={message}
          detail={failure?.status === 404 ? copy.notFoundDetail : undefined}
        />
      )}
    </>
  );
}

function Checked({
  result,
  school,
  onAnother,
}: {
  result: ResultCheck;
  school?: string;
  onAnother: () => void;
}) {
  const locale = useAppLocale();
  const copy = useStrings("public", "checkResult");
  const data = marksheetFromPublished(result, { school });
  const documentLocale = useDocumentLocale(data.documentLocale);
  return (
    <>
      <section
        aria-live="polite"
        className="bg-card rounded-xl border p-5 print:hidden"
      >
        <Marksheet data={data} locale={locale} />
      </section>
      <div data-print-root data-print-portrait className="hidden print:block">
        <Marksheet data={data} locale={documentLocale} className="p-2" />
      </div>
      {result.copy.sent.length > 0 && (
        <Notice
          title={`${copy.sent} ${result.copy.sent.map((channel) => copy.channels[channel]).join(", ")}.`}
        />
      )}
      {result.copy.not_sent.length > 0 && (
        <Notice
          tone="error"
          title={`${copy.notSent} ${result.copy.not_sent.map((item) => copy.channels[item.channel]).join(", ")}.`}
        />
      )}
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <Button variant="outline" onClick={() => window.print()}>
          <IconPrinter />
          {copy.print}
        </Button>
        <Button variant="ghost" onClick={onAnother}>
          {copy.another}
        </Button>
      </div>
    </>
  );
}

function FieldShell({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid content-start gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="text-muted-foreground text-xs">{hint}</p>
      )}
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

type TextFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  inputMode?: "numeric" | "text";
  autoComplete?: string;
};

function TextField({
  id,
  label,
  error,
  hint,
  onChange,
  ...input
}: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} error={error} hint={hint}>
      <Input
        id={id}
        {...input}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        className="h-11"
      />
    </FieldShell>
  );
}
