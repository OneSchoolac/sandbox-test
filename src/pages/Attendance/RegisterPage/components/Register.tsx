import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import { errorMessage } from "@/api/errors";
import { attendanceKeys, fineKeys } from "@/api/hooks/useAttendance";
import { saveRollCall, type RollCall } from "@/api/services/attendanceService";
import { isApiError } from "@/api/services/identityService";
import { labelOf, nextStatus } from "@/components/Attendance/rollCall";
import { useOnline } from "@/hooks/useOnline";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import {
  clearDraft,
  countMarks,
  marksFrom,
  readDraft,
  studentName,
  writeDraft,
  type Marks,
} from "../draft";
import { NoteDialog } from "./NoteDialog";
import { RegisterFooter } from "./RegisterFooter";
import { StudentRow } from "./StudentRow";

type RegisterProps = {
  rollCall: RollCall;
  /** Where the marks are kept on the phone; read again on every mount (a submit clears it). */
  storageKey: string;
  /** The admin may still correct after the window closes. */
  canCorrectClosed: boolean;
};

/** Everyone Present, tap the exceptions (spec attendance §Frontend, AT-T-03…09). */
export function Register({
  rollCall,
  storageKey,
  canCorrectClosed,
}: RegisterProps) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const online = useOnline();
  const queryClient = useQueryClient();
  const [marks, setMarks] = useState<Marks>(() =>
    marksFrom(rollCall.students, readDraft(storageKey)?.marks),
  );
  const [noteFor, setNoteFor] = useState<{
    id: string;
    session: number;
  } | null>(null);
  const editable = rollCall.status !== "closed" || canCorrectClosed;
  const submitted = rollCall.status !== "not_taken";
  const counts = countMarks(rollCall.students, marks);

  const change = (next: Marks) => {
    setMarks(next);
    writeDraft(storageKey, rollCall, next);
  };

  const save = useMutation({
    mutationFn: () =>
      saveRollCall(rollCall.key, {
        records: rollCall.students.map((s) => ({
          student_id: s.student_id,
          status: marks[s.student_id]?.status ?? "present",
          note: marks[s.student_id]?.note ?? null,
        })),
      }),
    onSuccess: (out) => {
      clearDraft(storageKey);
      queryClient.setQueryData(attendanceKeys.rollCall(rollCall.key), out);
      void queryClient.invalidateQueries({ queryKey: attendanceKeys.today });
      void queryClient.invalidateQueries({ queryKey: ["attendance", "live"] });
      // Daily status, percentages and fines follow from the records (#56).
      void queryClient.invalidateQueries({ queryKey: ["attendance", "monthly"] });
      void queryClient.invalidateQueries({ queryKey: ["attendance", "monthly-day"] });
      void queryClient.invalidateQueries({ queryKey: ["attendance", "student"] });
      void queryClient.invalidateQueries({ queryKey: fineKeys.all });
      toast.success(
        submitted ? t("register.corrected") : t("register.submitted"),
      );
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      // The window closed or the list changed: show the server's current state.
      if (
        isApiError(err) &&
        (err.status === 409 || String(err.error) === "roll_call_list")
      ) {
        void queryClient.invalidateQueries({
          queryKey: attendanceKeys.rollCall(rollCall.key),
        });
      }
    },
  });

  // A combined class: one list, a heading per section (AT-T-13). Drafts kept
  // before #54 have no `sections`.
  const sections = rollCall.sections?.length
    ? rollCall.sections
    : [rollCall.section];
  const grouped = sections.length > 1;
  const groups = sections
    .map((section) => ({
      section,
      students: grouped
        ? rollCall.students.filter((s) => s.section_id === section.id)
        : rollCall.students,
    }))
    .filter((g) => g.students.length > 0);

  const row = (student: (typeof rollCall.students)[number]) => {
    const mark = marks[student.student_id] ?? {
      status: "present" as const,
      note: null,
    };
    return (
      <li key={student.student_id}>
        <StudentRow
          student={student}
          mark={mark}
          disabled={!editable || save.isPending}
          onTap={() =>
            change({
              ...marks,
              [student.student_id]: {
                ...mark,
                status: nextStatus(mark.status, rollCall.late_enabled),
              },
            })
          }
          onNote={() =>
            setNoteFor({ id: student.student_id, session: Date.now() })
          }
        />
      </li>
    );
  };

  const noteStudent = rollCall.students.find(
    (s) => s.student_id === noteFor?.id,
  );

  return (
    <>
      <p className="text-muted-foreground -mt-2 text-sm">
        {t("register.students", {
          n: formatCount(rollCall.students.length, locale),
        })}
        {editable &&
          ` · ${rollCall.late_enabled ? t("register.tapHint") : t("register.tapHintNoLate")}`}
      </p>
      {rollCall.students.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border p-8 text-center text-sm">
          {t("register.noStudents")}
        </p>
      ) : (
        <div className="space-y-4">
          {grouped && (
            <p className="text-muted-foreground text-sm">
              {t("register.combined")}
            </p>
          )}
          {groups.map(({ section, students }) => (
            <section
              key={section.id}
              aria-label={grouped ? labelOf(section, locale) : undefined}
            >
              {grouped && (
                <h2 className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold">
                  <span>{labelOf(section, locale)}</span>
                  <span className="text-muted-foreground font-normal">
                    {t("register.students", {
                      n: formatCount(students.length, locale),
                    })}
                  </span>
                </h2>
              )}
              <ul className="bg-card -mx-4 divide-y overflow-hidden border-y sm:mx-0 sm:rounded-xl sm:border-x">
                {students.map(row)}
              </ul>
            </section>
          ))}
        </div>
      )}
      <RegisterFooter
        counts={counts}
        lateEnabled={rollCall.late_enabled}
        online={online}
        editable={editable && rollCall.students.length > 0}
        submitted={submitted}
        saving={save.isPending}
        onSubmit={() => save.mutate()}
      />
      {noteFor && noteStudent && (
        <NoteDialog
          key={noteFor.session}
          open
          name={studentName(noteStudent, locale)}
          note={marks[noteStudent.student_id]?.note ?? null}
          onOpenChange={(open) => !open && setNoteFor(null)}
          onSave={(note) => {
            const mark = marks[noteStudent.student_id] ?? {
              status: "present" as const,
              note: null,
            };
            change({ ...marks, [noteStudent.student_id]: { ...mark, note } });
            setNoteFor(null);
          }}
        />
      )}
    </>
  );
}
