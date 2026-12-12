/** "9 Jan 2027, 10:00 am" in Dhaka time, whatever the browser's zone. */
export const formatDhaka = (iso: string, withTime = true) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  }).format(new Date(iso));

/** Date and time inputs (Dhaka) → ISO with +06:00; null without a date. */
export const dhakaIso = (date: string, time = "") =>
  date ? `${date}T${time || "00:00"}:00+06:00` : null;

/** ISO → { date: "2027-01-09", time: "10:00" } in Dhaka, for inputs. */
export function dhakaInputs(iso: string | null | undefined) {
  if (!iso) return { date: "", time: "" };
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dhaka",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value])
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}
