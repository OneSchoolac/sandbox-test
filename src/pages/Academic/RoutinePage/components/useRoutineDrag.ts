// Drag and drop on the paper routine. A class dropped on another box takes that
// box's day and period (and its times). Dropping on a box with one class swaps
// the two. In copy mode (the Copy toggle, or holding Option/Alt) the class stays
// and a copy with the same teacher, room and notes lands in the box. While
// hovering, the server checks the drop without saving, so the box turns red
// before the user lets go.
import { errorMessage } from "@/api/errors";
import { routineKeys } from "@/api/hooks/useRoutine";
import {
  duplicateEntry,
  moveEntry,
  type ApiRoutineEntry,
  type ApiSectionRoutine,
  type CheckResult,
  type MoveBody,
} from "@/api/services/routineService";
import { useDebounced } from "@/hooks/useDebounced";
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { cellMap, DAY_NAMES, entryWhat, periodTimes } from "../utils";

export const cellId = (weekday: number, periodId: string) => `${weekday}:${periodId}`;

export type DropTarget = {
  key: string;
  weekday: number;
  periodId: string;
  periodLabel: string;
  startsAt: string;
  endsAt: string;
  /** The class that would trade places, when the box holds exactly one. */
  swap: ApiRoutineEntry | null;
  /** Dropped where it already is. */
  same: boolean;
};

/** Where a dragged class would land, with the details it takes from that box. */
export function dropTarget(
  data: ApiSectionRoutine,
  active: ApiRoutineEntry | null,
  key: string | null,
  cells: Map<string, ApiRoutineEntry[]>
): DropTarget | null {
  if (!active || !key || !data.schedule) return null;
  const [day, periodId] = key.split(":");
  const weekday = Number(day);
  const period = data.schedule.periods.find((p) => p.id === periodId);
  const times = period && periodTimes(period, weekday);
  if (!period || !times) return null;
  const others = (cells.get(key) ?? []).filter((e) => e.id !== active.id);
  const same = active.weekday === weekday && active.bell_period_id === periodId;
  return {
    key,
    weekday,
    periodId,
    periodLabel: period.label,
    startsAt: times.starts_at,
    endsAt: times.ends_at,
    // Parallel groups (two or more classes) stay; the server decides if one more fits.
    swap: !same && others.length === 1 ? others[0] : null,
    same,
  };
}

/** The sheet as it will look after the move, shown at once while the server saves. */
function applyMove(
  data: ApiSectionRoutine,
  entry: ApiRoutineEntry,
  target: DropTarget
): ApiSectionRoutine {
  const from = { weekday: entry.weekday, periodId: entry.bell_period_id };
  const place = (e: ApiRoutineEntry, weekday: number, periodId: string): ApiRoutineEntry => {
    const period = data.schedule?.periods.find((p) => p.id === periodId);
    const times = period && periodTimes(period, weekday);
    return {
      ...e,
      weekday,
      bell_period_id: periodId,
      period_label: period?.label ?? e.period_label,
      starts_at: times?.starts_at ?? e.starts_at,
      ends_at: times?.ends_at ?? e.ends_at,
    };
  };
  return {
    ...data,
    entries: data.entries.map((e) =>
      e.id === entry.id
        ? place(e, target.weekday, target.periodId)
        : target.swap && e.id === target.swap.id
          ? place(e, from.weekday, from.periodId)
          : e
    ),
  };
}

const bodyOf = (target: DropTarget, dryRun: boolean): MoveBody => ({
  weekday: target.weekday,
  bell_period_id: target.periodId,
  swap_with_entry_id: target.swap?.id ?? null,
  dry_run: dryRun,
});

/** The sheet with a copy already in the box, shown while the server saves. */
function applyCopy(data: ApiSectionRoutine, entry: ApiRoutineEntry, target: DropTarget): ApiSectionRoutine {
  return {
    ...data,
    entries: [
      ...data.entries,
      {
        ...entry,
        id: `copy-${entry.id}-${target.key}`,
        weekday: target.weekday,
        bell_period_id: target.periodId,
        period_label: target.periodLabel,
        starts_at: target.startsAt,
        ends_at: target.endsAt,
      },
    ],
  };
}

/** What the server says about one drop, whether moving or copying. */
export type Verdict = { clashes: CheckResult["clashes"]; warnings: CheckResult["warnings"]; error: string | null };

/** Copy mode: the Copy toggle, flipped while Option/Alt is held. */
function useAltKey(listening: boolean) {
  const [alt, setAlt] = useState(false);
  useEffect(() => {
    if (!listening) return;
    // Key events catch Option pressed mid-drag; pointer moves catch it held from the start.
    const on = (event: KeyboardEvent | PointerEvent) => setAlt(event.altKey);
    window.addEventListener("keydown", on);
    window.addEventListener("keyup", on);
    window.addEventListener("pointermove", on);
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("keyup", on);
      window.removeEventListener("pointermove", on);
      setAlt(false);
    };
  }, [listening]);
  return [alt, setAlt] as const;
}

export function useRoutineDrag(data: ApiSectionRoutine, copyMode = false) {
  const queryClient = useQueryClient();
  const sectionKey = routineKeys.section(data.section.id);
  const [active, setActive] = useState<ApiRoutineEntry | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [alt, setAlt] = useAltKey(!!active);
  const copying = !!active && copyMode !== alt;
  const cells = useMemo(() => cellMap(data.entries), [data.entries]);
  const found = dropTarget(data, active, overKey, cells);
  // A copy never swaps: it joins the box, and the server says if it fits.
  const target = found && copying ? { ...found, swap: null } : found;

  // Hovering: ask the server, a moment after the pointer settles on a box.
  const probe = useDebounced(
    active && target && !target.same
      ? { id: active.id, key: target.key, swap: target.swap?.id ?? null, copying }
      : null,
    150
  );
  const settled =
    !!probe && probe.key === target?.key && probe.id === active?.id && probe.copying === copying;
  const preview = useQuery({
    queryKey: ["routine", "drop-preview", probe],
    queryFn: async (): Promise<Verdict> => {
      if (!probe!.copying) return { ...(await moveEntry(probe!.id, bodyOf(target!, true))), error: null };
      const out = await duplicateEntry(probe!.id, {
        targets: [{ weekday: target!.weekday, bell_period_id: target!.periodId }],
        dry_run: true,
      });
      return out.results[0];
    },
    enabled: settled,
    staleTime: 10_000,
    retry: false,
  });
  const verdict = settled ? preview : undefined;

  const commit = useMutation({
    mutationFn: async ({ entry, to, copy }: { entry: ApiRoutineEntry; to: DropTarget; copy: boolean }) => {
      if (!copy) return (await moveEntry(entry.id, bodyOf(to, false))).warnings;
      const out = await duplicateEntry(entry.id, {
        targets: [{ weekday: to.weekday, bell_period_id: to.periodId }],
      });
      return out.results.flatMap((r) => r.warnings);
    },
    onMutate: async ({ entry, to, copy }) => {
      await queryClient.cancelQueries({ queryKey: sectionKey });
      const before = queryClient.getQueryData<ApiSectionRoutine>(sectionKey);
      if (before)
        queryClient.setQueryData(sectionKey, copy ? applyCopy(before, entry, to) : applyMove(before, entry, to));
      return { before };
    },
    onError: (err, _vars, context) => {
      if (context?.before) queryClient.setQueryData(sectionKey, context.before);
      toast.error(errorMessage(err));
    },
    onSuccess: (warnings, { entry, to, copy }) => {
      const where = `${DAY_NAMES[to.weekday]}, ${to.periodLabel}`;
      toast.success(
        copy
          ? `Copied ${entryWhat(entry)} to ${where}`
          : to.swap
            ? `Swapped ${entryWhat(entry)} and ${entryWhat(to.swap)}`
            : `Moved ${entryWhat(entry)} to ${where}`
      );
      for (const warning of warnings) toast.warning(warning.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: routineKeys.all }),
  });

  const reset = () => {
    setActive(null);
    setOverKey(null);
  };

  // Someone else changed the sheet mid-drag and the class is gone: end the drag here too.
  const vanished = !!active && !data.entries.some((e) => e.id === active.id);
  useEffect(() => {
    if (vanished) reset();
  }, [vanished]);

  return {
    active,
    target,
    verdict,
    copying,
    copyMode,
    busy: commit.isPending,
    onDragStart: (event: DragStartEvent) => {
      // Option/Alt already held when the drag began.
      setAlt((event.activatorEvent as PointerEvent | KeyboardEvent | null)?.altKey ?? false);
      setActive((event.active.data.current?.entry as ApiRoutineEntry) ?? null);
    },
    onDragOver: (event: DragOverEvent) => setOverKey((event.over?.id as string) ?? null),
    onDragCancel: reset,
    onDragEnd: (event: DragEndEvent) => {
      const entry = active;
      const copy = copying;
      const landed = dropTarget(data, entry, (event.over?.id as string) ?? null, cells);
      const to = landed && copy ? { ...landed, swap: null } : landed;
      reset();
      if (!entry || !to || to.same) return;
      const known = verdict?.data;
      if (known && probe?.key === to.key && (known.error || known.clashes.length > 0)) {
        toast.error(known.error ?? known.clashes[0].message);
        return;
      }
      commit.mutate({ entry, to, copy });
    },
  };
}
