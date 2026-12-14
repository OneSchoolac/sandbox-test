import type {
  Tabulation,
  TabulationRow,
} from "@/api/services/assessmentsService";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconAward,
  IconPercentage,
  IconUsers,
} from "@tabler/icons-react";
import { useMemo } from "react";
import { analyse } from "../analysis";

/** Per-class summary (PRD 08 decision 14): pass rate, GPA 5, grade spread per subject, failures. */
export function ResultAnalysis({
  sheet,
  rows,
  onOpenStudent,
}: {
  sheet: Tabulation;
  rows: TabulationRow[];
  onOpenStudent: (row: TabulationRow) => void;
}) {
  const gpa = sheet.result_scheme === "gpa";
  const a = useMemo(() => analyse(rows), [rows]);
  return (
    <div className="grid gap-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pass rate"
          icon={IconPercentage}
          value={a.passRate === null ? "—" : `${a.passRate}%`}
          hint={`${a.passed} of ${a.decided} with a full result${a.pending ? ` · ${a.pending} incomplete` : ""}`}
        />
        {gpa ? (
          <StatCard
            label="GPA 5"
            icon={IconAward}
            tone="success"
            value={a.gpa5}
            hint={
              a.averageGpa === null
                ? "No passed student yet"
                : `Average GPA ${a.averageGpa.toFixed(2)} among passed`
            }
          />
        ) : (
          <StatCard
            label="Passed"
            icon={IconAward}
            tone="success"
            value={a.passed}
            hint="Students who passed every subject"
          />
        )}
        <StatCard
          label="Failed"
          icon={IconUsers}
          tone="danger"
          value={a.failed.length}
          hint={
            a.failed.length
              ? "Listed below with their subjects"
              : "Nobody failed"
          }
        />
        <StatCard
          label="Most failed subject"
          icon={IconAlertTriangle}
          tone="warning"
          value={<span className="text-xl">{a.mostFailed?.name ?? "—"}</span>}
          hint={
            a.mostFailed
              ? `${a.mostFailed.failed} student${a.mostFailed.failed === 1 ? "" : "s"} failed or absent`
              : "No failures"
          }
        />
      </div>
      <section className="overflow-hidden rounded-xl border">
        <h3 className="border-b px-4 py-3 text-sm font-semibold">
          Failed students{a.failed.length ? ` (${a.failed.length})` : ""}
          <span className="text-muted-foreground block text-xs font-normal">
            Click a name for the report card.
          </span>
        </h3>
        {a.failed.length === 0 ? (
          <p className="text-muted-foreground p-6 text-center text-sm">
            No student failed.
          </p>
        ) : (
          <ul className="divide-y">
            {a.failed.map(({ row, subjects }) => (
              <li
                key={row.student_id}
                className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm"
              >
                <span className="text-muted-foreground w-10 tabular-nums">
                  {row.roll_number ?? "—"}
                </span>
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left font-medium hover:text-ring hover:underline"
                  onClick={() => onOpenStudent(row)}
                >
                  {row.name}
                  <span className="text-muted-foreground font-normal">
                    {" "}
                    · {row.class_section_name}
                  </span>
                </button>
                <span className="flex flex-wrap gap-1.5">
                  {subjects.map((name) => (
                    <StatusBadge key={name} tone="danger">
                      {name}
                    </StatusBadge>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="overflow-hidden rounded-xl border">
        <h3 className="border-b px-4 py-3 text-sm font-semibold">
          Grades by subject
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Subject</th>
                {a.grades.map((grade) => (
                  <th
                    key={grade}
                    className="px-3 py-2.5 text-right font-semibold"
                  >
                    {grade}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-right font-semibold">Absent</th>
                <th className="px-4 py-2.5 text-right font-semibold">
                  Pass rate
                </th>
              </tr>
            </thead>
            <tbody>
              {a.subjects.map((subject) => (
                <tr key={subject.code} className="border-t">
                  <td className="px-4 py-2.5 font-medium">{subject.name}</td>
                  {a.grades.map((grade) => (
                    <td
                      key={grade}
                      className={cn(
                        "px-3 py-2.5 text-right tabular-nums",
                        !subject.grades[grade] && "text-muted-foreground"
                      )}
                    >
                      {subject.grades[grade] ?? 0}
                    </td>
                  ))}
                  <td
                    className={cn(
                      "px-3 py-2.5 text-right tabular-nums",
                      !subject.absent && "text-muted-foreground"
                    )}
                  >
                    {subject.absent}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {subject.passRate === null ? "—" : `${subject.passRate}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
