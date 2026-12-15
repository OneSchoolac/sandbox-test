// Turning API failures into UI feedback (docs/adr/0006 §Toasts).
//
// - Field problems (`fields`) go onto the form, next to the input.
// - Everything else is a toast with the API's display-ready `message`.
// - No connection gets one fixed line.
import i18n from "@/i18n";
import { toast } from "react-toastify";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { isApiError, toApiError } from "./services/identityService";

// The API words its own `message` in the person's language (i18n spec); these
// two are the client's own lines.
export const networkMessage = () => i18n.t("states.network");
const fallbackMessage = () => i18n.t("states.generic");

/** The sentence to show for any thrown error. */
export function errorMessage(err: unknown): string {
  const apiError = toApiError(err);
  if (apiError.error === "network") return networkMessage();
  const message = apiError.details.message;
  const base = typeof message === "string" && message ? message : fallbackMessage();
  const requestId = apiError.details.request_id;
  // Support can find a 500 in the logs by its request id.
  return apiError.status >= 500 && typeof requestId === "string"
    ? `${base} (ref ${requestId.slice(0, 8)})`
    : base;
}

/**
 * Put `err.fields` on the form. `map` renames API field names to form field
 * names (`principal_name` → `principal`). Returns true when at least one
 * field was set, i.e. the form already shows what to fix.
 */
export function applyFieldErrors<T extends FieldValues>(
  form: UseFormReturn<T>,
  err: unknown,
  map: Record<string, Path<T>> = {}
): boolean {
  if (!isApiError(err) || !err.fields) return false;
  const known = new Set(Object.keys(form.getValues()));
  let first: Path<T> | undefined;
  for (const [apiField, message] of Object.entries(err.fields)) {
    const name = map[apiField] ?? (apiField as Path<T>);
    if (!known.has(String(name).split(".")[0])) continue;
    form.setError(name, { type: "server", message });
    first ??= name;
  }
  if (first) form.setFocus(first);
  return first !== undefined;
}

/** Toast the failure unless the form already shows it field by field. */
export function reportError<T extends FieldValues>(
  err: unknown,
  form?: UseFormReturn<T>,
  map?: Record<string, Path<T>>
) {
  if (form && applyFieldErrors(form, err, map)) return;
  toast.error(errorMessage(err));
}
