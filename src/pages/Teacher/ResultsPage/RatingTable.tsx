import type {
  MarkInput,
  MarkRating,
  StudentMarkRow,
} from "@/api/services/assessmentsService";
import { ChipGroup } from "@/components/ChipGroup";
import { Input } from "@/components/common/Input";
import { Switch } from "@/components/common/Switch";
import { useState } from "react";
import { RATINGS } from "./ratings";
import { SortHeader } from "@/components/DataTable/SortHeader";
import { ariaSort, type SortDirection } from "@/lib/rollSort";

type Draft = { rating: MarkRating | null; note: string; absent: boolean };

const draftOf = (row: StudentMarkRow): Draft => ({
  rating: (row.rating as MarkRating | null) ?? null,
  note: row.teacher_note ?? "",
  absent: row.entry_status === "absent",
});

/** Descriptive report card entry for pre-primary classes: one rating and an
 * optional remark per child, saved as soon as it changes (PRD 11 step 5). */
export function RatingTable({
  rows,
  rollSort,
  readOnly,
  onSave,
}: {
  rows: StudentMarkRow[];
  /** Roll header sort state; `rows` arrive already in this order. */
  rollSort: { direction: SortDirection; toggle: () => void };
  readOnly: boolean;
  onSave: (mark: MarkInput) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(rows.map((row) => [row.student_id, draftOf(row)]))
  );
  const save = (studentId: string, draft: Draft) => {
    const note = draft.note.trim() || null;
    if (draft.absent)
      onSave({
        student_id: studentId,
        entry_status: "absent",
        teacher_note: note,
      });
    else if (draft.rating)
      onSave({
        student_id: studentId,
        entry_status: "entered",
        rating: draft.rating,
        teacher_note: note,
      });
  };
  const update = (
    studentId: string,
    patch: Partial<Draft>,
    persist: boolean
  ) => {
    const next = {
      ...(drafts[studentId] ?? { rating: null, note: "", absent: false }),
      ...patch,
    };
    setDrafts((current) => ({ ...current, [studentId]: next }));
    if (persist) save(studentId, next);
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-sm">
        <thead className="bg-muted/50 text-muted-foreground text-left text-[11px] tracking-[.03em] uppercase">
          <tr>
            <th
              className="w-[72px] px-4 py-3 font-semibold"
              aria-sort={ariaSort(rollSort.direction)}
            >
              <SortHeader
                label="Roll"
                direction={rollSort.direction}
                onToggle={rollSort.toggle}
              />
            </th>
            <th className="px-4 py-3 font-semibold">Student</th>
            <th className="px-3 py-3 font-semibold">Rating</th>
            <th className="w-[260px] px-3 py-3 font-semibold">Remark</th>
            <th className="w-[90px] px-4 py-3 text-center font-semibold">
              Absent
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const draft = drafts[row.student_id] ?? draftOf(row);
            const disabled = readOnly || !row.editable;
            return (
              <tr key={row.student_id} className="h-[52px] border-t">
                <td className="text-muted-foreground px-4">
                  {row.roll_number ?? "—"}
                </td>
                <td className="text-foreground px-4 font-semibold">
                  {row.name}
                </td>
                <td className="px-3 py-2">
                  {draft.absent ? (
                    <span className="text-muted-foreground">Absent</span>
                  ) : disabled ? (
                    <span>
                      {RATINGS.find((r) => r.value === draft.rating)?.label ??
                        "—"}
                    </span>
                  ) : (
                    <ChipGroup
                      type="single"
                      aria-label={`Rating for ${row.name}`}
                      value={draft.rating ?? ""}
                      onValueChange={(value) =>
                        value &&
                        update(
                          row.student_id,
                          { rating: value as MarkRating },
                          true
                        )
                      }
                      options={RATINGS}
                    />
                  )}
                </td>
                <td className="px-3">
                  <Input
                    value={draft.note}
                    disabled={disabled}
                    maxLength={500}
                    placeholder="Optional"
                    aria-label={`Remark for ${row.name}`}
                    onChange={(event) =>
                      update(
                        row.student_id,
                        { note: event.target.value },
                        false
                      )
                    }
                    onBlur={() => save(row.student_id, draft)}
                    className="h-9"
                  />
                </td>
                <td className="px-4 text-center">
                  <Switch
                    checked={draft.absent}
                    disabled={disabled}
                    aria-label={`${row.name} absent`}
                    onCheckedChange={(checked) =>
                      update(
                        row.student_id,
                        { absent: checked },
                        checked || !!draft.rating
                      )
                    }
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
