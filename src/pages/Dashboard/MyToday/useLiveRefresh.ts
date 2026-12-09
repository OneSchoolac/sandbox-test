import { useCallback, useEffect, useRef, useState } from "react";

const INPUT_EVENTS = ["pointerdown", "pointermove", "keydown", "touchstart", "wheel", "scroll"] as const;

const isVisible = () => document.visibilityState === "visible";

/**
 * A clock plus a polite poller for a live panel.
 *
 * - Every `intervalSeconds` while the tab is visible, `now` advances (local,
 *   no request) so current/next highlights move on time.
 * - `onRefresh` runs on the same tick only while the tab is visible **and**
 *   the window is focused, and polling isn't paused.
 * - After `idleMs` with no pointer/key/touch/scroll input, polling pauses and
 *   `askIdle` turns on ("Still here?"). `resume()` restarts and refreshes at
 *   once; `dismiss()` closes the question but stays paused.
 * - Coming back to the tab or window refreshes at once (unless paused).
 */
export function useLiveRefresh({
  intervalSeconds,
  idleMs,
  onRefresh,
}: {
  intervalSeconds: number;
  idleMs: number;
  onRefresh: () => void;
}) {
  const [now, setNow] = useState(() => new Date());
  const [paused, setPaused] = useState(false);
  const [askIdle, setAskIdle] = useState(false);
  const lastInput = useRef(Date.now());
  const refresh = useRef(onRefresh);

  useEffect(() => {
    refresh.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const mark = () => {
      lastInput.current = Date.now();
    };
    for (const name of INPUT_EVENTS) window.addEventListener(name, mark, { passive: true });
    return () => {
      for (const name of INPUT_EVENTS) window.removeEventListener(name, mark);
    };
  }, []);

  useEffect(() => {
    const tick = () => {
      if (!isVisible()) return;
      setNow(new Date());
      if (paused || !document.hasFocus()) return;
      if (Date.now() - lastInput.current >= idleMs) {
        setPaused(true);
        setAskIdle(true);
        return;
      }
      refresh.current();
    };
    const timer = window.setInterval(tick, Math.max(5, intervalSeconds) * 1000);

    // Returning to the page counts as activity and catches up immediately.
    const comeBack = () => {
      if (!isVisible()) return;
      lastInput.current = Date.now();
      setNow(new Date());
      if (!paused) refresh.current();
    };
    document.addEventListener("visibilitychange", comeBack);
    window.addEventListener("focus", comeBack);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", comeBack);
      window.removeEventListener("focus", comeBack);
    };
  }, [intervalSeconds, idleMs, paused]);

  const resume = useCallback(() => {
    lastInput.current = Date.now();
    setPaused(false);
    setAskIdle(false);
    setNow(new Date());
    refresh.current();
  }, []);

  const dismiss = useCallback(() => setAskIdle(false), []);

  return { now, paused, askIdle, resume, dismiss };
}
