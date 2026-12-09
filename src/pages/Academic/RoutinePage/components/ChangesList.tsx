import type { ApiSubstitution } from "@/api/services/routineService";
import { format, parseISO } from "date-fns";
import { entryWhat, shortName } from "../utils";

type ChangesListProps = {
  changes: ApiSubstitution[];
  /** On a teacher's week: their cover duties read "covers", not "covered by them". */
  teacherId?: string;
  /** Show the class name (teacher and room weeks span classes). */
  withClass?: boolean;
};

/** Cover and cancellations for the next two weeks, as a note under the sheet. */
export function ChangesList({ changes, teacherId, withClass }: ChangesListProps) {
  if (!changes.length) return null;
  return (
    <section aria-label="Changes in the next two weeks" className="px-6 pt-4 sm:px-10">
      <p className="text-paper-muted mb-1.5 text-xs font-semibold tracking-widest uppercase">
        Changes in the next two weeks
      </p>
      <ul className="grid gap-0.5 text-sm">
        {changes.map((change) => {
          const entry = change.entry;
          const covering = !!teacherId && change.substitute?.id === teacherId;
          return (
            <li key={change.id}>
              <span className="font-semibold">{format(parseISO(change.on_date), "EEE d MMM")}</span>
              {entry && (
                <>
                  {" "}
                  · {entry.period_label} · {withClass ? `${entry.section_label} · ` : ""}
                  {entryWhat(entry)}
                </>
              )}{" "}
              —{" "}
              {change.is_cancelled ? (
                <span className="text-paper-stamp">cancelled</span>
              ) : covering ? (
                <span className="font-semibold">
                  you cover it{entry?.teacher ? ` for ${shortName(entry.teacher.name)}` : ""}
                </span>
              ) : (
                <>covered by {change.substitute ? shortName(change.substitute.name) : "another teacher"}</>
              )}
              {change.note && <span className="text-paper-muted italic"> ({change.note})</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
