import type { AccountRole } from "@/components/UserAccounts/type";
import type { Seats } from "@/types/auth";

/** Seats left for a role; `null` = unlimited, `undefined` = unknown. */
export function seatsLeft(seats: Seats | undefined, role: AccountRole) {
  const seat = seats?.[role];
  if (!seat) return undefined;
  return seat.limit === null ? null : Math.max(0, seat.limit - seat.used);
}

/** "2 left of 5" / "Unlimited" (Create user role cards, PRD identity/06). */
export function seatLine(seats: Seats | undefined, role: AccountRole) {
  const seat = seats?.[role];
  if (!seat) return undefined;
  if (seat.limit === null) return role === "staff" ? "No limit" : "Unlimited";
  return `${Math.max(0, seat.limit - seat.used)} left of ${seat.limit}`;
}
