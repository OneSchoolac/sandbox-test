import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";

/** Error not tied to one field, shown above the primary button. */
export function FormAlert({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "text-destructive bg-destructive/10 rounded-md p-3 text-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

/** Muted or success note above a form ("Your session ended…"). */
export function FormNote({
  tone = "muted",
  children,
}: {
  tone?: "muted" | "success";
  children: React.ReactNode;
}) {
  return (
    <p
      role="status"
      className={cn(
        "mb-6 rounded-md p-3 text-sm",
        tone === "success"
          ? toneClass.success
          : "bg-muted text-muted-foreground"
      )}
    >
      {children}
    </p>
  );
}
