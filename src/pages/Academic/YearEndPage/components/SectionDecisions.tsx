import { useSchoolMutation, useYearEndSection } from "@/api/hooks/useSchool";
import {
  applyYearEnd,
  type YearEndItem,
  type YearEndOutcome,
  type YearEndRow,
  type YearEndSection,
} from "@/api/services/schoolService";
import { toApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import TableBody from "@/components/common/Table/TableBody";
import TableCell from "@/components/common/Table/TableCell";
import TableHead from "@/components/common/Table/TableHead";
import TableHeader from "@/components/common/Table/TableHeader";
import TableRow from "@/components/common/Table/TableRow";
import { SortHeader } from "@/components/DataTable/SortHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useRollSort } from "@/hooks/useRollSort";
import { ariaSort } from "@/lib/rollSort";
import { useMemo, useState } from "react";
import { decidedLabel, MOVES, OUTCOMES } from "../outcomes";

type Props = { yearId: string; sectionId: string };

/** One section's students: result, merit and a decision each (PRD 12 §4.3). */
export function SectionDecisions({ yearId, sectionId }: Props) {
  const query = useYearEndSection(yearId, sectionId);
  return (
    <QueryState query={query} label="students" loadingClassName="h-64">
      {query.data && (
        <Body key={query.dataUpdatedAt} yearId={yearId} data={query.data} />
      )}
    </QueryState>
  );
}

type Decision = { outcome: YearEndOutcome; sectionId: string; roll: string };

/** Empty section value: placed later, at re-admission. */
const LATER = "__later";

function initial(rows: YearEndRow[]): Record<string, Decision> {
  return Object.fromEntries(
    rows
      .filter((row) => !row.decided && row.suggested)
      .map((row) => [
        row.enrollment_id,
        {
          outcome: row.suggested!.outcome,
          sectionId: row.suggested!.class_section_id ?? "",
          roll: row.suggested!.roll_number
            ? String(row.suggested!.roll_number)
            : "",
        },
      ])
  );
}

function resultText(row: YearEndRow) {
  const r = row.result;
  if (!r) return "—";
  if (r.outcome === "pending") return "Marks pending";
  if (r.outcome === "rated") return "Rated";
  if (r.outcome === "fail")
    return `Fail${r.failed_subjects ? ` (${r.failed_subjects} subject${r.failed_subjects === 1 ? "" : "s"})` : ""}`;
  return r.gpa
    ? `GPA ${Number(r.gpa).toFixed(2)}`
    : r.letter
      ? r.letter
      : "Pass";
}

const formatMarks = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
}).format;

/** "412 / 600 · 68.7%" for exams with marks; nothing for rated or pending results. */
function totalText(row: YearEndRow) {
  const r = row.result;
  if (!r || r.outcome === "rated" || Number(r.total_full) === 0) return null;
  const total = `${formatMarks(Number(r.total_obtained))} / ${formatMarks(Number(r.total_full))}`;
  return r.percent === null ? total : `${total} · ${formatMarks(r.percent)}%`;
}

/** 1 → "1st", 2 → "2nd", 11 → "11th". */
function ordinal(n: number) {
  const tens = n % 100;
  const suffix =
    tens >= 11 && tens <= 13
      ? "th"
      : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ??
        "th");
  return `${n}${suffix}`;
}

function Body({ yearId, data }: { yearId: string; data: YearEndSection }) {
  const [decisions, setDecisions] = useState(() => initial(data.items));
  const open = data.items.filter((row) => !row.decided);
  const rollSort = useRollSort(data.items, (row) => row.roll_number);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(open.map((row) => row.enrollment_id))
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [general, setGeneral] = useState<string[]>([]);
  const readmission = data.target_year?.roll_method === "readmission";
  const level = data.section.class_level_id;

  // Sections a decision can go to: same class to keep back, higher classes to promote.
  const sectionsFor = useMemo(() => {
    const same = data.target_sections.filter((s) => s.class_level_id === level);
    const others = data.target_sections.filter(
      (s) => s.class_level_id !== level
    );
    return (outcome: YearEndOutcome) => (outcome === "repeat" ? same : others);
  }, [data.target_sections, level]);

  // Same section name in the next class (or this class when kept back), else the first.
  const defaultSection = (outcome: YearEndOutcome) => {
    // Re-admission order: no section until the family re-admits.
    if (readmission) return "";
    const options = sectionsFor(outcome);
    const wanted = outcome === "repeat" ? level : data.next_class_level_id;
    const inClass = options.filter((s) => s.class_level_id === wanted);
    return (
      (
        inClass.find((s) => s.name === data.section.name) ??
        inClass[0] ??
        options[0]
      )?.id ?? ""
    );
  };

  const update = (id: string, patch: Partial<Decision>) => {
    setDecisions((current) => {
      const next = { ...current[id], ...patch };
      // A new outcome picks a fitting section (or none) and drops a roll that no longer applies.
      if (patch.outcome) {
        const options = sectionsFor(patch.outcome);
        if (!MOVES.includes(patch.outcome)) next.sectionId = "";
        else if (!options.some((s) => s.id === next.sectionId))
          next.sectionId = defaultSection(patch.outcome);
        if (!MOVES.includes(patch.outcome)) next.roll = "";
      }
      return { ...current, [id]: next };
    });
    setErrors((current) => ({ ...current, [id]: [] }));
  };

  const setAll = (patch: Partial<Decision>) => {
    for (const id of selected) update(id, patch);
  };

  const apply = useSchoolMutation({
    mutationFn: (items: YearEndItem[]) =>
      applyYearEnd({ yearId, items, idempotency_key: crypto.randomUUID() }),
    success: (result) =>
      `${result.applied} decision${result.applied === 1 ? "" : "s"} saved${result.undecided ? ` · ${result.undecided} still to decide this year` : ""}`,
    onError: (err) => {
      const api = toApiError(err);
      const raw = api.fields?.items;
      if (api.error !== "year_end_invalid" || !raw) return false;
      try {
        const rows = JSON.parse(raw) as {
          enrollment_id: string | null;
          errors: string[];
        }[];
        setErrors(
          Object.fromEntries(
            rows
              .filter((r) => r.enrollment_id)
              .map((r) => [r.enrollment_id as string, r.errors])
          )
        );
        setGeneral(
          rows.filter((r) => !r.enrollment_id).flatMap((r) => r.errors)
        );
      } catch {
        return false;
      }
      return true;
    },
  });

  const items: YearEndItem[] = [...selected]
    .filter((id) => decisions[id])
    .map((id) => {
      const d = decisions[id];
      const moves = MOVES.includes(d.outcome);
      return {
        enrollment_id: id,
        outcome: d.outcome,
        class_section_id:
          moves && d.sectionId && d.sectionId !== LATER ? d.sectionId : null,
        roll_number: moves && d.roll ? Number(d.roll) : null,
      };
    });
  const missingSection = items.some(
    (item) =>
      MOVES.includes(item.outcome) && !item.class_section_id && !readmission
  );
  const allSelected = open.length > 0 && selected.size === open.length;

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
        <div className="grid gap-0.5">
          <h2 className="text-base font-semibold">
            {data.section.class_name} {data.section.name}
          </h2>
          <p className="text-muted-foreground text-sm">
            {data.exam
              ? `Results and merit from ${data.exam.name}.`
              : "No published exam this year, so merit follows the old roll order."}
            {data.target_year && ` Going into ${data.target_year.name}.`}
          </p>
        </div>
        {open.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground text-sm">
              {selected.size} selected:
            </span>
            <Select
              onValueChange={(value) =>
                setAll({ outcome: value as YearEndOutcome })
              }
            >
              <SelectTrigger
                className="h-9 w-44"
                aria-label="Set decision for selected students"
              >
                <SelectValue placeholder="Set decision" />
              </SelectTrigger>
              <SelectContent>
                {OUTCOMES.filter(
                  (o) => !(data.graduates && o.value === "promote_conditional")
                ).map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {general.length > 0 && (
        <p className="text-destructive border-b px-4 py-2 text-sm">
          {general.join(" ")}
        </p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label="Select all undecided students"
                  checked={allSelected}
                  disabled={!open.length}
                  onCheckedChange={(checked) =>
                    setSelected(
                      checked
                        ? new Set(open.map((r) => r.enrollment_id))
                        : new Set()
                    )
                  }
                />
              </TableHead>
              <TableHead aria-sort={ariaSort(rollSort.direction)}>
                <SortHeader
                  label="Roll"
                  direction={rollSort.direction}
                  onToggle={rollSort.toggle}
                />
              </TableHead>
              <TableHead>Student</TableHead>
              <TableHead>Result</TableHead>
              <TableHead className="text-right">Total marks</TableHead>
              <TableHead>Merit</TableHead>
              <TableHead>Decision</TableHead>
              <TableHead>New class</TableHead>
              <TableHead>New roll</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rollSort.sorted.map((row) => {
              const d = decisions[row.enrollment_id];
              const moves = d && MOVES.includes(d.outcome);
              const rowErrors = errors[row.enrollment_id] ?? [];
              const done = row.decided
                ? (decidedLabel[row.outcome ?? row.status] ??
                  decidedLabel.completed)
                : null;
              return (
                <TableRow
                  key={row.enrollment_id}
                  data-state={
                    selected.has(row.enrollment_id) ? "selected" : undefined
                  }
                >
                  <TableCell>
                    {!row.decided && (
                      <Checkbox
                        aria-label={`Select ${row.name}`}
                        checked={selected.has(row.enrollment_id)}
                        onCheckedChange={(checked) =>
                          setSelected((current) => {
                            const next = new Set(current);
                            if (checked) next.add(row.enrollment_id);
                            else next.delete(row.enrollment_id);
                            return next;
                          })
                        }
                      />
                    )}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {row.roll_number ?? "—"}
                  </TableCell>
                  <TableCell>
                    <div className="grid">
                      <span className="font-medium">{row.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {row.admission_number ?? "No student ID"}
                        {row.group_name ? ` · ${row.group_name}` : ""}
                      </span>
                      {row.readmission && (
                        <span className="text-muted-foreground text-xs">
                          Applied for re-admission ·{" "}
                          {row.readmission.application_number}
                          {!row.decided && " (on the annual result)"}
                        </span>
                      )}
                      {rowErrors.length > 0 && (
                        <span className="text-destructive text-xs">
                          {rowErrors.join(" ")}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <span
                      className={
                        row.result?.outcome === "fail"
                          ? "text-destructive"
                          : undefined
                      }
                    >
                      {resultText(row)}
                    </span>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap tabular-nums">
                    {totalText(row) ?? "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {row.merit_position ? ordinal(row.merit_position) : "—"}
                  </TableCell>
                  {done ? (
                    <TableCell colSpan={3}>
                      <StatusBadge tone={done.tone}>{done.label}</StatusBadge>
                    </TableCell>
                  ) : d ? (
                    <>
                      <TableCell>
                        <Select
                          value={d.outcome}
                          onValueChange={(value) =>
                            update(row.enrollment_id, {
                              outcome: value as YearEndOutcome,
                            })
                          }
                        >
                          <SelectTrigger
                            className="h-9 w-44"
                            aria-label={`Decision for ${row.name}`}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {OUTCOMES.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {moves ? (
                          <Select
                            value={d.sectionId || (readmission ? LATER : "")}
                            onValueChange={(value) =>
                              update(row.enrollment_id, { sectionId: value })
                            }
                          >
                            <SelectTrigger
                              className="h-9 w-48"
                              aria-label={`New class for ${row.name}`}
                            >
                              <SelectValue placeholder="Pick a section" />
                            </SelectTrigger>
                            <SelectContent>
                              {readmission && (
                                <SelectItem value={LATER}>
                                  At re-admission
                                </SelectItem>
                              )}
                              {sectionsFor(d.outcome).map((s) => (
                                <SelectItem key={s.id} value={s.id}>
                                  {s.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {moves && d.sectionId && d.sectionId !== LATER ? (
                          <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={d.roll}
                            onChange={(event) =>
                              update(row.enrollment_id, {
                                roll: event.target.value,
                              })
                            }
                            aria-label={`New roll for ${row.name}`}
                            className="h-9 w-20"
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </>
                  ) : (
                    <TableCell colSpan={3} className="text-muted-foreground">
                      —
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </table>
      </div>

      {open.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3">
          {missingSection && (
            <span className="text-muted-foreground text-sm">
              Pick a new class for every promoted or kept-back student.
            </span>
          )}
          <Button
            size="lg"
            disabled={!items.length || missingSection || apply.isPending}
            onClick={() => {
              setErrors({});
              setGeneral([]);
              apply.mutate(items);
            }}
          >
            {apply.isPending
              ? "Saving…"
              : `Save ${items.length} decision${items.length === 1 ? "" : "s"}`}
          </Button>
        </div>
      )}
    </Card>
  );
}
