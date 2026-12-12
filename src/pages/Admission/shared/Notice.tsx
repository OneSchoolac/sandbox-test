import { IconAlertTriangle } from "@tabler/icons-react";

type NoticeProps = {
  title: string;
  detail?: string;
  tone?: "info" | "error";
};

/** Inline message box on the public admission pages. */
export function Notice({ title, detail, tone = "info" }: NoticeProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "border-destructive/40 bg-destructive/5 flex gap-3 rounded-xl border p-4"
          : "bg-card flex gap-3 rounded-xl border p-5"
      }
    >
      <IconAlertTriangle
        className={
          tone === "error"
            ? "text-destructive mt-0.5 size-5 shrink-0"
            : "text-muted-foreground mt-0.5 size-5 shrink-0"
        }
      />
      <div className="grid gap-1">
        <p className="font-semibold">{title}</p>
        {detail && <p className="text-muted-foreground text-sm">{detail}</p>}
      </div>
    </div>
  );
}
