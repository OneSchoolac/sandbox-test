import { zodResolver } from "@hookform/resolvers/zod";
import { IconAlertTriangle, IconCalendarRepeat } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import { useRollover, useRolloverPreview } from "@/api/hooks/useCalendar";
import type { RolloverBody } from "@/api/services/calendarService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormDateField } from "@/components/FormFields/FormDateField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatRange, kindMeta } from "@/pages/Academic/shared/calendar/utils";

const schema = z
  .object({
    name: z.string().trim().min(1, "Enter a name, e.g. 2028"),
    starts_on: z.string().min(1, "Choose the first day"),
    ends_on: z.string().min(1, "Choose the last day"),
  })
  .refine((v) => v.starts_on < v.ends_on, { path: ["ends_on"], message: "The year must end after it starts" });

type RolloverDialogProps = {
  year: ApiAcademicYear;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Draft next year from this one (docs/prd/dashboard/10-academic-calendar.md §Rollover):
 * school-made entries move one year on; government and board dates, one-off closures
 * and make-up days are left for the new list. The preview shows each decision.
 */
export function RolloverDialog({ year, open, onOpenChange }: RolloverDialogProps) {
  const navigate = useNavigate();
  const [suggestion] = useState(() => followingYear(year));
  const form = useForm<RolloverBody>({ resolver: zodResolver(schema), defaultValues: suggestion });
  const preview = useRolloverPreview(year.id);
  const { mutate: runPreview, reset: resetPreview } = preview;
  const roll = useRollover(year.id, {
    onSuccess: (out) => {
      onOpenChange(false);
      navigate({ to: "/calendar/$yearId", params: { yearId: out.year.id } });
    },
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });

  // Preview the suggestion once; any edit clears it until previewed again.
  useEffect(() => {
    runPreview(suggestion, { onError: (err) => reportError(err, form) });
  }, [runPreview, suggestion, form]);
  useEffect(() => {
    // Only a user edit: form-state updates (submit, setError) also reach watch, and
    // resetting mid-request would drop the preview's result and its errors.
    const sub = form.watch((_, { type }) => {
      if (type === "change") resetPreview();
    });
    return () => sub.unsubscribe();
  }, [form, resetPreview]);

  const check = form.handleSubmit((values) =>
    runPreview(values, { onError: (err) => reportError(err, form) })
  );
  const create = form.handleSubmit((values) => roll.mutate(values));
  const plan = preview.data;
  const copied = plan?.items.filter((i) => i.copy) ?? [];
  const skipped = plan?.items.filter((i) => !i.copy) ?? [];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconCalendarRepeat}
      title={`Roll over ${year.name}`}
      description="Creates next year as a draft. Add the new government list, check tentative dates, then publish."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          {plan ? (
            <Button size="lg" disabled={roll.isPending} onClick={create}>
              {roll.isPending ? "Creating…" : `Create draft with ${plan.copied} entries`}
            </Button>
          ) : (
            <Button size="lg" disabled={preview.isPending} onClick={check}>
              {preview.isPending ? "Checking…" : "Preview"}
            </Button>
          )}
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormTextField<RolloverBody> name="name" label="Name" required />
            <FormDateField<RolloverBody> name="starts_on" label="Starts" required />
            <FormDateField<RolloverBody> name="ends_on" label="Ends" required />
          </div>

          {plan && (
            <>
              <section aria-label="Copied">
                <h3 className="mb-2 text-sm font-semibold">Copied ({copied.length})</h3>
                {copied.length ? (
                  <ul className="divide-y rounded-lg border text-sm">
                    {copied.map((i) => (
                      <li key={i.entry_id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                        <span className="font-medium">{i.title}</span>
                        <StatusBadge tone={kindMeta[i.kind].tone}>{kindMeta[i.kind].label}</StatusBadge>
                        {i.tentative && <StatusBadge tone="neutral">Tentative</StatusBadge>}
                        <span className="text-muted-foreground ml-auto tabular-nums">
                          {formatRange(i.new_starts_on, i.new_ends_on)}
                        </span>
                        {i.warning && (
                          <p className={cn("flex w-full items-center gap-1.5", toneTextClass.warning)}>
                            <IconAlertTriangle className="size-4 shrink-0" aria-hidden />
                            {i.warning}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">Nothing to copy: the new year starts empty.</p>
                )}
              </section>
              {plan.terms.length > 0 && (
                <section aria-label="Terms">
                  <h3 className="mb-2 text-sm font-semibold">Terms ({plan.terms.length})</h3>
                  <ul className="divide-y rounded-lg border text-sm">
                    {plan.terms.map((t) => (
                      <li key={t.name} className="flex flex-wrap items-center gap-2 px-3 py-2">
                        <span className="font-medium">{t.name}</span>
                        <span className="text-muted-foreground ml-auto tabular-nums">
                          {formatRange(t.starts_on, t.ends_on)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {skipped.length > 0 && (
                <section aria-label="Left out">
                  <h3 className="mb-2 text-sm font-semibold">Left out ({skipped.length})</h3>
                  <ul className="divide-y rounded-lg border text-sm">
                    {skipped.map((i) => (
                      <li key={i.entry_id} className="px-3 py-2">
                        <span className="font-medium">{i.title}</span>{" "}
                        <span className="text-muted-foreground tabular-nums">
                          ({formatRange(i.starts_on, i.ends_on)})
                        </span>
                        <p className="text-muted-foreground">{i.skip_reason}</p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}

/** The same dates one year later; "2026" becomes "2027". */
function followingYear(year: ApiAcademicYear): RolloverBody {
  const shift = (iso: string) => `${Number(iso.slice(0, 4)) + 1}${iso.slice(4) === "-02-29" ? "-02-28" : iso.slice(4)}`;
  const name = /^\d{4}$/.test(year.name) ? String(Number(year.name) + 1) : `${year.name} (next)`;
  return { name, starts_on: shift(year.starts_on), ends_on: shift(year.ends_on) };
}
