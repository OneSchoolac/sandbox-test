import type {
  ApiPeriod,
  ApiRoutineEntry,
  ApiSectionRoutine,
} from "@/api/services/routineService";
import ToggleGroup from "@/components/common/ToggleGroup";
import ToggleGroupItem from "@/components/common/ToggleGroup/ToggleGroupItem";
import { toneClass as tones, toneDotClass, toneRingClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import {
  IconAlertTriangle,
  IconArrowsExchange,
  IconArrowsMove,
  IconCopy,
  IconCircleCheck,
  IconGripVertical,
  IconLoader2,
  IconPlus,
} from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { useRef, useState } from "react";
import {
  byWeekOrder,
  cellMap,
  clock,
  DAY_NAMES,
  DAY_SHORT,
  entryWhat,
  periodTimes,
  shortDays,
  shortName,
  span,
  subjectTone,
  tally,
} from "../utils";
import { ChangesList } from "./ChangesList";
import { Paper, PaperHeader, PaperSignatures } from "./Paper";
import { cellId, useRoutineDrag } from "./useRoutineDrag";

type RoutineSheetProps = {
  school: string;
  data: ApiSectionRoutine;
  /** Admin: boxes become buttons and classes can be dragged. */
  editable: boolean;
  onAdd?: (weekday: number, periodId: string) => void;
  onOpen?: (entry: ApiRoutineEntry) => void;
};

type Drag = ReturnType<typeof useRoutineDrag>;

/** Pointer drags land where the pointer is; keyboard drags snap to the nearest box. */
const collision: CollisionDetection = (args) =>
  args.pointerCoordinates ? pointerWithin(args) : closestCenter(args);

/** Arrow keys jump to the next box in that direction, not 25 pixels. */
const nextBox: KeyboardCoordinateGetter = (event, { context }) => {
  const step: Record<string, [number, number]> = {
    ArrowRight: [1, 0],
    ArrowLeft: [-1, 0],
    ArrowDown: [0, 1],
    ArrowUp: [0, -1],
  };
  const dir = step[event.code];
  const from = context.collisionRect;
  if (!dir || !from) return undefined;
  event.preventDefault();
  const cx = from.left + from.width / 2;
  const cy = from.top + from.height / 2;
  let best: { left: number; top: number; width: number; height: number } | null = null;
  let bestScore = Infinity;
  for (const container of context.droppableContainers.getEnabled()) {
    const rect = context.droppableRects.get(container.id);
    if (!rect) continue;
    const dx = rect.left + rect.width / 2 - cx;
    const dy = rect.top + rect.height / 2 - cy;
    const along = dx * dir[0] + dy * dir[1];
    if (along <= 4) continue;
    const score = along + 3 * Math.abs(dx * dir[1] + dy * dir[0]);
    if (score < bestScore) {
      best = rect;
      bestScore = score;
    }
  }
  if (!best) return undefined;
  return {
    x: best.left + best.width / 2 - from.width / 2,
    y: best.top + best.height / 2 - from.height / 2,
  };
};

/** One section's week on paper: days down the side, periods across the top. */
export function RoutineSheet({ school, data, editable, onAdd, onOpen }: RoutineSheetProps) {
  // Move or copy on drop; Option/Alt flips it for one drag.
  const [copyMode, setCopyMode] = useState(false);
  const drag = useRoutineDrag(data, copyMode);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: nextBox })
  );
  // A drag ends with a pointer-up; don't let it also open the class.
  const dragged = useRef(false);

  const { section, routine, schedule, entries } = data;
  if (!routine || !schedule) return null;
  const days = [...schedule.weekdays].sort(byWeekOrder);
  const short = new Set(shortDays(schedule.periods));
  const cells = cellMap(entries);
  const names = Object.fromEntries(data.subjects.map((s) => [s.id, s.name]));
  const weekly = tally(entries, data.targets, names);
  const stamp =
    routine.status === "draft"
      ? { label: "Draft", detail: "Not yet published" }
      : {
          label: "Published",
          detail: routine.published_at
            ? format(parseISO(routine.published_at), "d MMM yyyy")
            : undefined,
        };

  const where = (weekday: number, periodId: string) => {
    const period = schedule.periods.find((p) => p.id === periodId);
    const times = period && periodTimes(period, weekday);
    return `${DAY_NAMES[weekday]}, ${period?.label ?? ""}${times ? ` (${span(times.starts_at, times.ends_at)})` : ""}`;
  };
  const entryById = (id: string | number) => entries.find((e) => e.id === id);
  const announcements: Announcements = {
    onDragStart: ({ active }) => {
      const e = entryById(active.id);
      return e ? `Picked up ${entryWhat(e)}, ${where(e.weekday, e.bell_period_id)}.` : "";
    },
    onDragOver: ({ over }) => (over ? `Over ${where(...splitKey(String(over.id)))}.` : "Not over a box."),
    onDragEnd: ({ over }) =>
      over ? `Dropped on ${where(...splitKey(String(over.id)))}.` : "Dropped outside the sheet. Nothing moved.",
    onDragCancel: () => "Move cancelled. Nothing moved.",
  };

  const table = (
    <table className="w-full min-w-[720px] border-collapse text-sm">
      <caption className="sr-only">
        Weekly class routine of {section.label}. Rows are days, columns are periods.
      </caption>
      <thead>
        <tr>
          <th
            scope="col"
            className="border-paper-line text-paper-muted w-20 border p-2 text-left text-xs font-semibold uppercase"
          >
            Day
          </th>
          {schedule.periods.map((period) => (
            <PeriodHeading key={period.id} period={period} />
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day, rowIndex) => (
          <tr key={day}>
            <th scope="row" className="border-paper-line border p-2 text-left align-middle font-bold">
              <span className="hidden sm:inline">{DAY_NAMES[day]}</span>
              <span className="sm:hidden">{DAY_SHORT[day]}</span>
              {short.has(day) && (
                <span className="text-paper-muted block text-[11px] font-normal italic">Short day</span>
              )}
            </th>
            {schedule.periods.map((period) =>
              period.kind === "break" ? (
                rowIndex === 0 ? (
                  <BreakColumn key={period.id} period={period} rows={days.length} />
                ) : null
              ) : (
                <Cell
                  key={period.id}
                  day={day}
                  period={period}
                  entries={cells.get(cellId(day, period.id)) ?? []}
                  editable={editable}
                  drag={drag}
                  onAdd={onAdd}
                  onOpen={(entry) => {
                    if (!dragged.current) onOpen?.(entry);
                  }}
                />
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <Paper stamp={stamp}>
      <PaperHeader
        school={school}
        title="Class Routine"
        lines={[
          { label: "Class", value: section.label },
          ...(section.academic_year ? [{ label: "Academic year", value: section.academic_year.name }] : []),
          { label: "Class teacher", value: section.class_teacher?.name ?? "—" },
          { label: "Bell times", value: schedule.name },
        ]}
      />

      {editable && (
        <div className="mx-3 mt-4 flex flex-col gap-2 sm:mx-6 sm:flex-row sm:items-center print:hidden">
          <DropHint drag={drag} />
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={copyMode ? "copy" : "move"}
            onValueChange={(value) => value && setCopyMode(value === "copy")}
            aria-label="What a drag does"
            className="bg-paper shrink-0 self-start font-sans sm:self-auto"
          >
            <ToggleGroupItem value="move" aria-label="Drag moves a class" className="px-3">
              <IconArrowsMove />
              Move
            </ToggleGroupItem>
            <ToggleGroupItem value="copy" aria-label="Drag copies a class" className="px-3">
              <IconCopy />
              Copy
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      )}

      <div className="overflow-x-auto px-3 pt-4 sm:px-6">
        {editable ? (
          <DndContext
            sensors={sensors}
            collisionDetection={collision}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable:
                  "To move a class, press space on its handle, use the arrow keys to choose a box, then press space again. Escape cancels.",
              },
            }}
            onDragStart={(event) => {
              dragged.current = true;
              drag.onDragStart(event);
            }}
            onDragOver={drag.onDragOver}
            onDragCancel={() => {
              drag.onDragCancel();
              setTimeout(() => (dragged.current = false), 0);
            }}
            onDragEnd={(event) => {
              drag.onDragEnd(event);
              setTimeout(() => (dragged.current = false), 0);
            }}
          >
            {table}
            <DragOverlay dropAnimation={null}>
              {drag.active && (
                <div
                  className={cn(
                    "bg-paper text-paper-foreground ring-paper-line relative flex w-44 rotate-2 flex-col gap-0.5 rounded-[3px] px-2 py-1.5 font-serif text-sm shadow-xl ring-1",
                    drag.copying ? "cursor-copy" : "cursor-grabbing"
                  )}
                >
                  {drag.copying && (
                    <span className="bg-primary text-primary-foreground dark:bg-ring absolute -top-2.5 -right-2.5 flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-sans text-[10px] font-semibold shadow">
                      <IconPlus className="size-3" aria-hidden />
                      Copy
                    </span>
                  )}
                  <EntryInk entry={drag.active} />
                </div>
              )}
            </DragOverlay>
          </DndContext>
        ) : (
          table
        )}
      </div>

      {weekly.length > 0 && (
        <section aria-label="Periods per week" className="px-6 pt-4 sm:px-10">
          <p className="text-paper-muted mb-1.5 text-xs font-semibold tracking-widest uppercase">
            Periods per week
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {weekly.map((row) => {
              const gap = row.target ? row.count - row.target : 0;
              return (
                <li key={row.label} className="flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", toneDotClass[row.tone])} />
                  {row.label}
                  <span className="text-paper-muted tabular-nums">
                    × {row.count}
                    {row.target ? ` of ${row.target}` : ""}
                  </span>
                  {gap !== 0 && (
                    <span className="text-paper-stamp text-xs italic">
                      {gap < 0 ? `${-gap} short` : `${gap} over`}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ChangesList changes={data.changes} />

      {routine.note && <p className="px-6 pt-3 text-sm italic sm:px-10">Note: {routine.note}</p>}

      <PaperSignatures
        names={[{ role: "Class teacher", name: section.class_teacher?.name }, { role: "Head of institution" }]}
      />
    </Paper>
  );
}

const splitKey = (key: string): [number, string] => {
  const [day, periodId] = key.split(":");
  return [Number(day), periodId];
};

/** The line under the letterhead that says what a drop would do, before letting go. */
function DropHint({ drag }: { drag: Drag }) {
  const { active, target, verdict } = drag;
  let tone: "muted" | "success" | "warning" | "danger" = "muted";
  let icon: React.ReactNode = <IconGripVertical className="size-4 shrink-0" aria-hidden />;
  let text: React.ReactNode = drag.copyMode
    ? "Copy is on: drag a class to another box to add the same class there. The original stays."
    : "Tip: drag a class to move it, or hold Option (Alt) while dragging to copy it. Drop on another class to swap the two.";

  if (drag.busy) {
    icon = <IconLoader2 className="size-4 shrink-0 animate-spin" aria-hidden />;
    text = "Saving…";
  } else if (active && !target) {
    text = `${drag.copying ? "Copying" : "Moving"} ${entryWhat(active)}. Drop it on a box; breaks and skipped periods don't take classes.${
      drag.copying ? "" : " Hold Option (Alt) to copy instead."
    }`;
  } else if (active && target) {
    const to = `${DAY_NAMES[target.weekday]}, ${target.periodLabel} (${span(target.startsAt, target.endsAt)})`;
    const action = drag.copying
      ? `copy ${entryWhat(active)} to ${to}`
      : target.swap
        ? `swap ${entryWhat(active)} with ${entryWhat(target.swap)}`
        : `move ${entryWhat(active)} to ${to}`;
    const result = verdict?.data;
    if (target.same) {
      text = drag.copying ? "Drop it on another box to make a copy." : "That's where it is now.";
    } else if (!result) {
      icon = <IconLoader2 className="size-4 shrink-0 animate-spin" aria-hidden />;
      text = `Checking ${to}…`;
    } else if (result.error || result.clashes.length > 0) {
      tone = "danger";
      icon = <IconAlertTriangle className="size-4 shrink-0" aria-hidden />;
      text = (
        <>
          <strong>Can't {action}.</strong> {result.error ?? result.clashes[0].message}
          {result.clashes.length > 1 && ` (and ${result.clashes.length - 1} more)`}
        </>
      );
    } else {
      tone = result.warnings.length ? "warning" : "success";
      icon = drag.copying ? (
        <IconCopy className="size-4 shrink-0" aria-hidden />
      ) : target.swap ? (
        <IconArrowsExchange className="size-4 shrink-0" aria-hidden />
      ) : (
        <IconCircleCheck className="size-4 shrink-0" aria-hidden />
      );
      text = (
        <>
          <strong>Let go to {action}.</strong>{" "}
          {result.warnings.length > 0
            ? result.warnings[0].message
            : drag.copying
              ? `Same teacher, room and notes. ${entryWhat(active)} stays on ${DAY_NAMES[active.weekday]} too.`
              : target.swap
                ? `${entryWhat(target.swap)} goes to ${DAY_NAMES[active.weekday]}, ${active.period_label}.`
                : "Teacher, room and class are free."}
        </>
      );
    }
  }

  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-9 flex-1 items-center gap-2 rounded-md px-3 py-1.5 font-sans text-sm",
        tone === "muted" ? "text-paper-muted bg-paper-ruled/60" : tones[tone]
      )}
    >
      {icon}
      <span>{text}</span>
    </p>
  );
}

function PeriodHeading({ period }: { period: ApiPeriod }) {
  return (
    <th
      scope="col"
      className={cn("border-paper-line border p-2 text-center align-bottom", period.kind === "break" && "w-10 px-1")}
    >
      {period.kind === "class" && <span className="block font-bold">{period.label}</span>}
      <span className="text-paper-muted block text-[11px] font-normal whitespace-nowrap tabular-nums">
        {period.kind === "break" ? (
          <>
            {clock(period.starts_at)}
            <br />
            {clock(period.ends_at)}
          </>
        ) : (
          span(period.starts_at, period.ends_at)
        )}
      </span>
    </th>
  );
}

function BreakColumn({ period, rows }: { period: ApiPeriod; rows: number }) {
  return (
    <td
      rowSpan={rows}
      className="border-paper-line bg-paper-ruled/60 text-paper-muted border text-center align-middle"
    >
      <span className="inline-block text-xs font-bold tracking-[0.4em] uppercase [writing-mode:vertical-rl]">
        {period.label}
      </span>
    </td>
  );
}

type CellProps = {
  day: number;
  period: ApiPeriod;
  entries: ApiRoutineEntry[];
  editable: boolean;
  drag: Drag;
  onAdd?: (weekday: number, periodId: string) => void;
  onOpen?: (entry: ApiRoutineEntry) => void;
};

function Cell({ day, period, entries, editable, drag, onAdd, onOpen }: CellProps) {
  const times = periodTimes(period, day);
  const key = cellId(day, period.id);
  const { setNodeRef, isOver } = useDroppable({ id: key, disabled: !editable || !times });

  if (!times) {
    return (
      <td
        className="border-paper-line text-paper-muted h-[4.5rem] border bg-[repeating-linear-gradient(135deg,transparent_0,transparent_6px,var(--paper-line)_6px,var(--paper-line)_7px)] text-center align-middle text-[11px] italic"
        aria-label={`${period.label} isn't held on ${DAY_NAMES[day]}`}
      >
        <span className="bg-paper rounded px-1">not held</span>
      </td>
    );
  }

  const where = `${DAY_NAMES[day]}, ${period.label} (${span(times.starts_at, times.ends_at)})`;
  const hovering = isOver && drag.target?.key === key && !drag.target.same;
  const result = hovering ? drag.verdict?.data : undefined;
  return (
    <td
      ref={setNodeRef}
      className={cn(
        "border-paper-line group/cell relative h-[4.5rem] border p-0 align-top transition-shadow",
        hovering && "ring-2 ring-inset",
        hovering && !result && "ring-paper-muted",
        hovering &&
          result &&
          toneRingClass[
            result.error || result.clashes.length ? "danger" : result.warnings.length ? "warning" : "success"
          ],
        hovering && !!(result?.error || result?.clashes.length) && "bg-destructive/10"
      )}
    >
      {times.changed && (
        <span className="text-paper-muted absolute top-0.5 right-1 text-[10px] tabular-nums">
          {span(times.starts_at, times.ends_at)}
        </span>
      )}
      <div className="flex h-full flex-col">
        {entries.map((entry, index) => (
          <EntryBox
            key={entry.id}
            entry={entry}
            where={where}
            editable={editable}
            divided={index > 0}
            swapTarget={hovering && drag.target?.swap?.id === entry.id}
            copying={drag.copying}
            onOpen={onOpen}
          />
        ))}
        {editable && (
          <button
            type="button"
            onClick={() => onAdd?.(day, period.id)}
            aria-label={entries.length ? `Add a parallel group, ${where}` : `Add a class, ${where}`}
            className={cn(
              "text-paper-muted hover:bg-paper-ruled hover:text-paper-foreground focus-visible:ring-ring flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-inset print:hidden",
              entries.length
                ? "h-5 opacity-0 group-hover/cell:opacity-100 focus-visible:opacity-100"
                : "flex-1 opacity-30 group-hover/cell:opacity-100 focus-visible:opacity-100"
            )}
          >
            <IconPlus className="size-4" />
          </button>
        )}
      </div>
    </td>
  );
}

type EntryBoxProps = {
  entry: ApiRoutineEntry;
  where: string;
  editable: boolean;
  divided: boolean;
  /** This class would trade places with the one being dragged. */
  swapTarget: boolean;
  /** A copy is being dragged, so the original stays as it is. */
  copying: boolean;
  onOpen?: (entry: ApiRoutineEntry) => void;
};

function EntryBox({ entry, where, editable, divided, swapTarget, copying, onOpen }: EntryBoxProps) {
  const { setNodeRef, setActivatorNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: entry.id,
    data: { entry },
    disabled: !editable,
  });
  const base = cn(
    "relative flex w-full flex-1 flex-col",
    divided && "border-paper-line border-t border-dashed",
    isDragging && (copying ? "outline-paper-muted outline-1 -outline-offset-2 outline-dashed" : "opacity-30"),
    swapTarget && "bg-paper-ruled outline-paper-muted outline-2 -outline-offset-4 outline-dashed"
  );
  if (!editable) {
    return (
      <div className={cn(base, "items-start gap-0.5 px-2 py-1.5")}>
        <EntryInk entry={entry} />
      </div>
    );
  }
  return (
    // Pointer drags start anywhere on the class; the keyboard uses the handle.
    <div ref={setNodeRef} onPointerDown={listeners?.onPointerDown as React.PointerEventHandler | undefined} className={cn(base, "group/entry touch-none")}>
      <button
        type="button"
        onClick={() => onOpen?.(entry)}
        aria-label={`Edit ${entryWhat(entry)}, ${where}`}
        className="hover:bg-paper-ruled focus-visible:ring-ring flex w-full flex-1 cursor-grab flex-col items-start gap-0.5 px-2 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset active:cursor-grabbing"
      >
        <EntryInk entry={entry} />
      </button>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        onKeyDown={listeners?.onKeyDown as React.KeyboardEventHandler | undefined}
        aria-label={`Move ${entryWhat(entry)}, ${where}`}
        className="text-paper-muted hover:text-paper-foreground focus-visible:ring-ring absolute right-0.5 bottom-0.5 rounded p-0.5 opacity-0 outline-none group-hover/entry:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 print:hidden"
      >
        <IconGripVertical className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

function EntryInk({ entry }: { entry: ApiRoutineEntry }) {
  const key = entry.subject?.id ?? `title:${entryWhat(entry)}`;
  const problems = [
    entry.teacher?.status === "leave" && `${entry.teacher.name} is on leave`,
    entry.teacher?.status === "former" && `${entry.teacher.name} has left`,
    entry.room?.archived && `${entry.room.name} is no longer in use`,
  ].filter(Boolean) as string[];
  return (
    <>
      <span className="flex w-full items-center gap-1.5 leading-tight font-bold">
        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", toneDotClass[subjectTone(key)])} />
        <span className="truncate">{entryWhat(entry)}</span>
        {problems.length > 0 && (
          <span title={problems.join(". ")} className="ml-auto shrink-0">
            <IconAlertTriangle aria-hidden className="text-paper-stamp size-3.5" />
            <span className="sr-only">{problems.join(". ")}</span>
          </span>
        )}
      </span>
      {entry.group_label && (
        <span className="text-paper-muted text-[11px] leading-tight italic">{entry.group_label}</span>
      )}
      {(entry.teacher || entry.room) && (
        <span className="text-paper-muted w-full truncate text-xs leading-tight">
          {[entry.teacher && shortName(entry.teacher.name), entry.room?.name].filter(Boolean).join(" · ")}
        </span>
      )}
      {entry.combined_with.length > 0 && (
        <span className="text-paper-muted text-[11px] leading-tight">
          with {entry.combined_with.map((item) => item.label).join(", ")}
        </span>
      )}
    </>
  );
}
