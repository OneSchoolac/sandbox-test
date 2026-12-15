import { cn } from "@/lib/utils";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { useFormField } from "./utils";

function FormMessage({ className, ...props }: React.ComponentProps<"p">) {
  const { error, formMessageId } = useFormField();
  const { t, i18n } = useTranslation();
  const raw = error ? String(error?.message ?? "") : "";
  // Module-level schemas carry i18n keys (e.g. "password.mismatch"); other
  // messages are already display text.
  const body = error
    ? i18n.exists(raw)
      ? (t as (key: string) => string)(raw)
      : raw
    : props.children;

  if (!body) {
    return null;
  }

  return (
    <p
      data-slot="form-message"
      id={formMessageId}
      className={cn("text-destructive text-sm", className)}
      {...props}
    >
      {body}
    </p>
  );
}

export default FormMessage;
