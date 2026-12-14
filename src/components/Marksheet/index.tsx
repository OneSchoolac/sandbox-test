import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import {
  formatMark,
  marksheetLabels,
  type MarksheetData,
  type MarksheetLabels,
} from "./utils";

const outcomeTone = {
  pass: "success",
  fail: "danger",
  pending: "neutral",
} as const;

function Fact({ label, value }: { label: string; value: string }) {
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
  label: string;
  value: React.ReactNode;
  note?: string;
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

/**
 * One student's result for one exam (PRD 08 P8). The same sheet is used
 * everywhere a result is shown: admin report cards, the public check and the
 * portals. Places add their own extras around it.
 *
 * Order follows what a reader looks for: who it is, the answer (result, GPA,
 * total, position), then the subjects, with failed ones marked in words and
 * colour so they survive a black-and-white print.
 */
export function Marksheet({
  data,
  signatures = false,
  labels = marksheetLabels.en,
  className,
}: {
  data: MarksheetData;
  signatures?: boolean;
  labels?: MarksheetLabels;
  className?: string;
}) {
  const gpa = data.scheme === "gpa";
  const marks = data.scheme !== "descriptive";
  const parts = data.subjects.some((subject) => subject.parts);
  const position = data.positions;
  const l = labels;
  const failed = data.subjects.filter(
    (subject) => subject.passed === false || subject.status === "absent"
  );
  const status = (subject: MarksheetData["subjects"][number]) =>
    subject.status === "entered"
      ? formatMark(subject.obtained)
      : subject.status === "absent"
        ? l.absent
        : subject.status === "exempt"
          ? l.exempt
          : "—";
  return (
    <article
      data-slot="marksheet"
      className={cn("grid gap-4 text-sm", className)}
    >
      <header className="flex flex-wrap items-end justify-between gap-2 border-b pb-3">
        <div className="min-w-0">
          {data.school && (
            <p className="text-muted-foreground text-xs">{data.school}</p>
          )}
          <h2 className="text-base font-semibold">{data.exam}</h2>
        </div>
        {data.correctedAt && (
          <StatusBadge tone="warning">
            {l.corrected} {format(parseISO(data.correctedAt), "d MMM yyyy")}
          </StatusBadge>
        )}
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
        <Fact label={l.student} value={data.student.name} />
        <Fact label={l.studentId} value={data.student.admissionNumber ?? "—"} />
        <Fact
          label={l.className}
          value={
            [data.student.className, data.student.sectionName]
              .filter(Boolean)
              .join(" · ") || "—"
          }
        />
        <Fact
          label={l.roll}
          value={
            data.student.rollNumber === null
              ? "—"
              : String(data.student.rollNumber)
          }
        />
      </dl>
      <dl className="bg-muted/40 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border p-4 sm:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
        <Figure
          label={l.result}
          value={l.outcome[data.outcome]}
          className={toneTextClass[outcomeTone[data.outcome]]}
        />
        {marks && gpa && (
          <Figure
            label={l.gpa}
            value={data.gpa === null ? "—" : data.gpa.toFixed(2)}
            note={data.grade ? `${l.grade} ${data.grade}` : undefined}
          />
        )}
        {(!marks || !gpa) && data.grade && (
          <Figure label={l.grade} value={data.grade} />
        )}
        {marks && (
          <Figure
            label={l.total}
            value={`${formatMark(data.totalObtained)}/${formatMark(data.totalFull)}`}
            note={
              data.percent === null ? undefined : `${formatMark(data.percent)}%`
            }
          />
        )}
        {position && (
          <Figure
            label={l.sectionPosition}
            value={position.section === null ? "—" : position.section}
          />
        )}
        {position && (
          <Figure
            label={l.classPosition}
            value={position.class === null ? "—" : position.class}
          />
        )}
      </dl>
      {failed.length > 0 && (
        <p className="text-destructive text-sm font-medium">
          {l.failedIn}: {failed.map((subject) => subject.name).join(", ")}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px]">
          <thead>
            <tr className="text-muted-foreground border-b text-left text-xs">
              <th className="py-2 pr-3 font-semibold">{l.subject}</th>
              {marks && (
                <th className="px-2 py-2 text-right font-semibold">{l.full}</th>
              )}
              {parts && (
                <th className="px-2 py-2 text-right font-semibold">
                  {l.parts}
                </th>
              )}
              {marks && (
                <th className="px-2 py-2 text-right font-semibold">
                  {l.obtained}
                </th>
              )}
              <th className="px-2 py-2 text-right font-semibold">{l.grade}</th>
              {gpa && (
                <th className="py-2 pl-2 text-right font-semibold">
                  {l.point}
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
                    <span className="font-medium">{subject.name}</span>
                    {subject.isFourth && (
                      <span className="text-muted-foreground text-xs">
                        {" "}
                        · {l.fourth}
                      </span>
                    )}
                    {!subject.inGpa && gpa && (
                      <span className="text-muted-foreground text-xs">
                        {" "}
                        · {l.notInGpa}
                      </span>
                    )}
                  </td>
                  {marks && (
                    <td className="text-muted-foreground px-2 py-2.5 text-right tabular-nums">
                      {formatMark(subject.fullMarks)}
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
                            .map((part) => formatMark(part))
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
                      {status(subject)}
                    </td>
                  )}
                  <td
                    className={cn(
                      "px-2 py-2.5 text-right font-semibold",
                      low && "text-destructive"
                    )}
                  >
                    {subject.rating ??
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
            {l.withoutFourth}: {data.gpaWithoutFourth.toFixed(2)}
          </p>
        )}
      {signatures && (
        <footer className="mt-10 grid grid-cols-3 gap-8 text-center text-xs">
          {l.signatures.map((label) => (
            <p key={label} className="border-t pt-1.5">
              {label}
            </p>
          ))}
        </footer>
      )}
    </article>
  );
}
