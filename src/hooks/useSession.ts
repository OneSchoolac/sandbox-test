import { useAcademicYears } from "@/api/hooks/useSchool";
import { useMe } from "@/api/hooks/useMe";
import { useEffect, useState, useSyncExternalStore } from "react";

/**
 * The session (academic year) the academic pages show: Classes, class detail,
 * Students, Teachers, Exams and Year end. Picked once in the top bar and kept per
 * institute in localStorage; the current session when nothing (or a deleted
 * year) is picked.
 */
const KEY = "oneschool.session.";
const listeners = new Set<() => void>();

function read(instituteId: string | undefined): string | null {
  if (!instituteId) return null;
  try {
    return localStorage.getItem(KEY + instituteId);
  } catch {
    return null;
  }
}

function write(instituteId: string, yearId: string | null) {
  try {
    if (yearId) localStorage.setItem(KEY + instituteId, yearId);
    else localStorage.removeItem(KEY + instituteId);
  } catch {
    // Private mode: the pick lasts until reload.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useSession() {
  const { data: me } = useMe();
  const instituteId = me?.institute?.id;
  const picked = useSyncExternalStore(subscribe, () => read(instituteId));
  const query = useAcademicYears();
  const years = [...(query.data?.items ?? [])].sort((a, b) =>
    b.starts_on.localeCompare(a.starts_on)
  );
  const current = years.find((year) => year.is_current);
  const year = years.find((item) => item.id === picked) ?? current;
  return {
    query,
    /** Newest first. */
    years,
    /** The session shown; undefined until years load (or none exists). */
    year,
    current,
    isCurrent: !!year && year.id === current?.id,
    setYearId: (yearId: string) => {
      if (!instituteId) return;
      write(instituteId, yearId === current?.id ? null : yearId);
    },
  };
}

/**
 * A page opened with `?year=<id>` (an old link, or a link from another page)
 * switches the session to that year, so the picker and the page agree.
 */
export function useSessionFromUrl(yearId: string | undefined) {
  const session = useSession();
  const known = session.years.some((year) => year.id === yearId);
  const shown = session.year?.id;
  const { setYearId } = session;
  useEffect(() => {
    if (yearId && known && yearId !== shown) setYearId(yearId);
    // setYearId is recreated each render; the ids decide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearId, known]);
  return session;
}

const HIGHLIGHT = "oneschool:session-picker-highlight";

/** Draws attention to the top-bar session picker (e.g. from an empty state). */
export function highlightSessionPicker() {
  window.dispatchEvent(new Event(HIGHLIGHT));
}

/** True for a moment after `highlightSessionPicker()`; the picker glows. */
export function useSessionPickerHighlight() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let timer: number | undefined;
    const show = () => {
      setOn(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setOn(false), 2400);
    };
    window.addEventListener(HIGHLIGHT, show);
    return () => {
      window.removeEventListener(HIGHLIGHT, show);
      window.clearTimeout(timer);
    };
  }, []);
  return on;
}
