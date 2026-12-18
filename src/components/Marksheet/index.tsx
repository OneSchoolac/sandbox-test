import { StatusBadge } from "@/components/StatusBadge";
import { toBnDigits } from "@/i18n/format";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { bn as bnDates } from "date-fns/locale";
import type { ReactNode } from "react";
import {
  formatMark,
  marksheetLabels,
  type DocumentLocale,
  type MarksheetData,
  type MarksheetLabels,
} from "./utils";

const outcomeTone = {
  pass: "success",
  fail: "danger",
  pending: "neutral",
} as const;

function Fact({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="font-medium break-words">{value}</dd>
    </div>
  );
}

/** One figure of the summary band: small label, big value. */
function Figure({
  label,
  value,
  note,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  className?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground text-xs font-medium">{label}</dt>
      <dd
        className={cn(
          "text-xl leading-tight font-bold tabular-nums",
          className
        )}
      >
        {value}
      </dd>
      {note && <dd className="text-muted-foreground text-xs">{note}</dd>}
    </div>
  );
}

/** Bangla first, English under it: the "both" document language. */
function Pair({ bn, en }: { bn: string; en: string }) {
  if (bn === en) return <>{en}</>;
  return (
    <>
      <span lang="bn" className="block">
        {bn}
      </span>
      <span lang="en" className="block text-[0.85em] font-normal opacity-75">
        {en}
      </span>
    </>
  );
}

/**
 * One student's result for one exam (PRD 08 P8). The same sheet is used
 * everywhere a result is shown: admin report cards, the public check and the
 * portals. Places add their own extras around it.
 *
 * Order follows what a reader looks for: who it is, the answer (result, GPA,
 * total, position), then the subjects, with failed ones marked in words and
 * colour so they survive a black-and-white print.
 *
 * `locale`: the screen copy uses the reader's language; printed copies use
 * the school's document language (`en`, `bn` or `both`, I18N-17). Bangla
 * gets Bangla digits and Bangla names where the school has them; grades,
 * GPA and grade points stay in Latin script, as on board marksheets.
 */
export function Marksheet({
  data,
  signatures = false,
  locale = "en",
  className,
}: {
  data: MarksheetData;
  signatures?: boolean;
  locale?: DocumentLocale;
  className?: string;
}) {
  const gpa = data.scheme === "gpa";
  const marks = data.scheme !== "descriptive";
  const parts = data.subjects.some((subject) => subject.parts);
  const position = data.positions;
  const both = locale === "both";
  /** A label in the document language. */
  const l = (get: (labels: MarksheetLabels) => string): ReactNode =>
    both ? (
      <Pair bn={get(marksheetLabels.bn)} en={get(marksheetLabels.en)} />
    ) : (
      get(marksheetLabels[locale])
    );
  /** Plain text in the document language (lists, inline notes). */
  const text = (get: (labels: MarksheetLabels) => string) =>
    both
      ? `${get(marksheetLabels.bn)} / ${get(marksheetLabels.en)}`
      : get(marksheetLabels[locale]);
  /** Content with an optional Bangla name. */
  const name = (en: string, bn?: string | null): ReactNode =>
    !bn || locale === "en" ? en : both ? <Pair bn={bn} en={en} /> : bn;
  const plainName = (en: string, bn?: string | null) =>
    !bn || locale === "en" ? en : both ? `${bn} (${en})` : bn;
  /** Bangla digits only for a Bangla-only document. */
  const n = (value: string) => (locale === "bn" ? toBnDigits(value) : value);
  const mark = (value: number | string | null | undefined) =>
    n(formatMark(value));

  const failed = data.subjects.filter(
    (subject) => subject.passed === false || subject.status === "absent"
  );
  const status = (subject: MarksheetData["subjects"][number]): ReactNode =>
    subject.status === "entered"
      ? mark(subject.obtained)
      : subject.status === "absent"
        ? l((x) => x.absent)
        : subject.status === "exempt"
          ? l((x) => x.exempt)
          : "—";
  const rating = (subject: MarksheetData["subjects"][number]) =>
    subject.rating ? name(subject.rating, subject.ratingBn) : null;
  return (
    <article
      data-slot="marksheet"
      lang={both ? undefined : locale}
      className={cn("grid gap-4 text-sm", className)}
    >
      <header className="flex flex-wrap items-end justify-between gap-2 border-b pb-3">
        <div className="min-w-0">
          {data.school && (
            <p className="text-muted-foreground text-xs">{data.school}</p>
          )}
          <h2 className="text-base font-semibold">{n(data.exam)}</h2>
        </div>
        {data.correctedAt && (
          <StatusBadge tone="warning">
            {text((x) => x.corrected)}{" "}
            {n(
              format(parseISO(data.correctedAt), "d MMM yyyy", {
                locale: locale === "bn" ? bnDates : undefined,
              })
            )}
          </StatusBadge>
        )}
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        <Fact
          label={l((x) => x.student)}
          value={name(data.student.name, data.student.nameBn)}
        />
        <Fact
          label={l((x) => x.studentId)}
          value={data.student.admissionNumber ?? "—"}
        />
        <Fact
          label={l((x) => x.className)}
          value={
            [
              plainName(data.student.className, data.student.classNameBn),
              data.student.sectionName,
            ]
              .filter(Boolean)
              .join(" · ") || "—"
          }
        />
        <Fact
          label={l((x) => x.roll)}
          value={
            data.student.rollNumber === null
              ? "—"
              : n(String(data.student.rollNumber))
          }
        />
      </dl>
      <dl className="bg-muted/40 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 sm:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
        <Figure
          label={l((x) => x.result)}
          value={l((x) => x.outcome[data.outcome])}
          className={toneTextClass[outcomeTone[data.outcome]]}
        />
        {marks && gpa && (
          <Figure
            label={l((x) => x.gpa)}
            value={data.gpa === null ? "—" : data.gpa.toFixed(2)}
            note={
              data.grade ? (
                <>
                  {text((x) => x.grade)} {name(data.grade, data.gradeBn)}
                </>
              ) : undefined
            }
          />
        )}
        {(!marks || !gpa) && data.grade && (
          <Figure
            label={l((x) => x.grade)}
            value={name(data.grade, data.gradeBn)}
          />
        )}
        {marks && (
          <Figure
            label={l((x) => x.total)}
            value={`${mark(data.totalObtained)}/${mark(data.totalFull)}`}
            note={data.percent === null ? undefined : `${mark(data.percent)}%`}
          />
        )}
        {position && (
          <Figure
            label={l((x) => x.sectionPosition)}
            value={
              position.section === null ? "—" : n(String(position.section))
            }
          />
        )}
        {position && (
          <Figure
            label={l((x) => x.classPosition)}
            value={position.class === null ? "—" : n(String(position.class))}
          />
        )}
      </dl>
      {failed.length > 0 && (
        <p className="text-destructive text-sm font-medium">
          {text((x) => x.failedIn)}:{" "}
          {failed
            .map((subject) => plainName(subject.name, subject.nameBn))
            .join(", ")}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px]">
          <thead>
            <tr className="text-muted-foreground border-b text-left text-xs">
              <th className="py-2 pr-3 font-semibold">{l((x) => x.subject)}</th>
              {marks && (
                <th className="px-2 py-2 text-right font-semibold">
                  {l((x) => x.full)}
                </th>
              )}
              {parts && (
                <th className="px-2 py-2 text-right font-semibold">
                  {l((x) => x.parts)}
                </th>
              )}
              {marks && (
                <th className="px-2 py-2 text-right font-semibold">
                  {l((x) => x.obtained)}
                </th>
              )}
              <th className="px-2 py-2 text-right font-semibold">
                {l((x) => x.grade)}
              </th>
              {gpa && (
                <th className="py-2 pl-2 text-right font-semibold">
                  {l((x) => x.point)}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {data.subjects.map((subject) => {
              const low =
                subject.passed === false || subject.status === "absent";
              return (
                <tr
                  key={subject.code}
                  className={cn(
                    "border-b last:border-0",
                    low && "bg-destructive/5"
                  )}
                >
                  <td className="py-2.5 pr-3 pl-1">
                    <span className="font-medium">
                      {name(subject.name, subject.nameBn)}
                    </span>
                    {subject.isFourth && (
                      <span className="text-muted-foreground text-xs">
                        {" "}
                        · {text((x) => x.fourth)}
                      </span>
                    )}
                    {!subject.inGpa && gpa && (
                      <span className="text-muted-foreground text-xs">
                        {" "}
                        · {text((x) => x.notInGpa)}
                      </span>
                    )}
                    {subject.components && (
                      <span className="block text-xs text-muted-foreground">
                        {Object.entries(subject.components)
                          .map(([key, value]) => `${key}: ${mark(value)}`)
                          .join(" · ")}
                      </span>
                    )}
                  </td>
                  {marks && (
                    <td className="text-muted-foreground px-2 py-2.5 text-right tabular-nums">
                      {mark(subject.fullMarks)}
                    </td>
                  )}
                  {parts && (
                    <td className="text-muted-foreground px-2 py-2.5 text-right tabular-nums">
                      {subject.parts
                        ? [
                            subject.parts.written,
                            subject.parts.mcq,
                            subject.parts.practical,
                          ]
                            .map((part) => mark(part))
                            .join(" · ")
                        : ""}
                    </td>
                  )}
                  {marks && (
                    <td
                      className={cn(
                        "px-2 py-2.5 text-right font-medium tabular-nums",
                        low && "text-destructive font-semibold"
                      )}
                    >
                      {subject.grace && subject.status === "entered"
                        ? `${mark((subject.obtained ?? 0) - subject.grace)} + ${mark(subject.grace)} ${locale === "bn" ? "অনুগ্রহ নম্বর" : "grace"}`
                        : status(subject)}
                    </td>
                  )}
                  <td
                    className={cn(
                      "px-2 py-2.5 text-right font-semibold",
                      low && "text-destructive"
                    )}
                  >
                    {rating(subject) ??
                      subject.grade ??
                      (marks ? "—" : status(subject))}
                  </td>
                  {gpa && (
                    <td className="py-2.5 pr-1 pl-2 text-right tabular-nums">
                      {subject.gradePoint === null
                        ? "—"
                        : subject.gradePoint.toFixed(2)}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {gpa &&
        data.gpaWithoutFourth !== null &&
        data.gpaWithoutFourth !== data.gpa && (
          <p className="text-muted-foreground text-xs">
            {text((x) => x.withoutFourth)}: {data.gpaWithoutFourth.toFixed(2)}
          </p>
        )}
      {signatures && (
        <footer className="mt-10 grid grid-cols-3 gap-8 text-center text-xs">
          {marksheetLabels.en.signatures.map((_, i) => (
            <p key={i} className="border-t pt-1.5">
              {l((x) => x.signatures[i])}
            </p>
          ))}
        </footer>
      )}
    </article>
  );
}
