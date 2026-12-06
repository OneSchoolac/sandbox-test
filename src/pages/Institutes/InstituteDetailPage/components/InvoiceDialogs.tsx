import { errorMessage, reportError } from "@/api/errors";
import { platformKeys, usePlatformMutation } from "@/api/hooks/usePlatform";
import * as api from "@/api/services/platformService";
import Button from "@/components/common/Button";
import RadioGroup from "@/components/common/RadioGroup";
import { DialogShell } from "@/components/DialogShell";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { RadioField } from "@/components/RadioField";
import { formatTaka } from "@/utils/currency";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconBan, IconCoin, IconFilePlus } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { addDays, format } from "date-fns";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { formatDate } from "../../shared/store";

type DialogProps = {
  instituteId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const billingKeys = (instituteId: string) => [
  platformKeys.billing(instituteId),
  platformKeys.institute(instituteId),
  platformKeys.institutes,
  platformKeys.payments,
];

const amount = z
  .string()
  .trim()
  .regex(/^\d[\d,]*(\.\d{1,2})?$/, "Enter the amount in taka");

const toNumber = (value: string) => Number(value.replace(/,/g, ""));

// ------------------------------------------------------------------ raise

const raiseSchema = z.object({
  kind: z.enum(["renewal", "adjustment"]),
  amount,
  dueOn: z.string().min(1, "Choose the due date"),
  description: z.string().trim().min(3, "Say what the invoice is for"),
});

type RaiseValues = z.infer<typeof raiseSchema>;

/**
 * Raise invoice (docs/adr/0004): renewals and adjustments are raised by hand,
 * one institute at a time. Prefills come from the renewal quote.
 */
export function RaiseInvoiceDialog({ instituteId, open, onOpenChange }: DialogProps) {
  const quote = useQuery({
    queryKey: [...platformKeys.billing(instituteId), "renewal-quote"],
    queryFn: () => api.getRenewalQuote(instituteId),
    retry: false,
  });
  // No paid period (trial, free, renewal already raised): adjustments only.
  const canRenew = quote.isSuccess;

  const form = useForm<RaiseValues>({
    resolver: zodResolver(raiseSchema),
    defaultValues: {
      kind: "adjustment",
      amount: "",
      dueOn: format(addDays(new Date(), 14), "yyyy-MM-dd"),
      description: "",
    },
  });
  const kind = form.watch("kind");

  // Switch to the renewal prefill once the quote arrives.
  useEffect(() => {
    if (!quote.data) return;
    form.reset({
      kind: "renewal",
      amount: String(quote.data.amount),
      dueOn: quote.data.due_on,
      description: quote.data.description,
    });
  }, [quote.data, form]);

  const changeKind = (next: RaiseValues["kind"]) => {
    if (next === "renewal" && quote.data) {
      form.reset({
        kind: "renewal",
        amount: String(quote.data.amount),
        dueOn: quote.data.due_on,
        description: quote.data.description,
      });
    } else {
      form.reset({
        kind: "adjustment",
        amount: "",
        dueOn: format(addDays(new Date(), 14), "yyyy-MM-dd"),
        description: "",
      });
    }
  };

  const raise = usePlatformMutation({
    mutationFn: (values: RaiseValues) =>
      api.raiseInvoice(instituteId, {
        kind: values.kind,
        amount: toNumber(values.amount),
        due_on: values.dueOn,
        description: values.description,
      }),
    invalidate: () => billingKeys(instituteId),
    success: (invoice) =>
      `Invoice ${invoice.number} for ${formatTaka(invoice.amount)} raised, due ${formatDate(invoice.due_on)}`,
    onError: (err) => {
      reportError(err, form, { due_on: "dueOn" });
      return true;
    },
    onSuccess: () => onOpenChange(false),
  });

  // Why a renewal can't be raised (trial, free plan, already raised).
  const blocked = quote.isError ? errorMessage(quote.error) : "";

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconFilePlus}
      title="Raise invoice"
      description="Adds an open invoice to this institute’s due amount."
      onSubmit={form.handleSubmit((values) => raise.mutate(values))}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={raise.isPending}>
            {raise.isPending ? "Raising…" : "Raise invoice"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <RadioGroup
            value={kind}
            onValueChange={(value) => changeKind(value as RaiseValues["kind"])}
            className="gap-3"
          >
            <RadioField
              value="renewal"
              disabled={!canRenew}
              label={
                quote.data
                  ? `Renewal · ${quote.data.plan_label}${quote.data.scheduled ? " (scheduled change)" : ""}`
                  : "Renewal"
              }
              description={
                quote.isPending
                  ? "Checking the billing period…"
                  : quote.data
                    ? `Next period ${formatDate(quote.data.period_start)} – ${formatDate(quote.data.period_end)}`
                    : blocked || "Not available for this institute right now."
              }
            />
            <RadioField
              value="adjustment"
              label="Adjustment"
              description="A one-off charge, e.g. an SMS top-up."
            />
          </RadioGroup>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<RaiseValues>
              name="amount"
              label="Amount"
              prefix="৳"
              inputMode="decimal"
            />
            <FormTextField<RaiseValues>
              name="dueOn"
              label="Due on"
              type="date"
              description="Shown as days late after this date."
            />
          </div>
          <FormTextField<RaiseValues> name="description" label="Description" />
        </div>
      </FormProvider>
    </DialogShell>
  );
}

// ------------------------------------------------------------------ void

const voidSchema = z.object({
  reason: z.string().trim().min(3, "Say why the invoice is voided"),
});

type VoidValues = z.infer<typeof voidSchema>;

export function VoidInvoiceDialog({
  instituteId,
  invoice,
  open,
  onOpenChange,
}: DialogProps & { invoice: api.ApiInvoiceRow }) {
  const form = useForm<VoidValues>({
    resolver: zodResolver(voidSchema),
    defaultValues: { reason: "" },
  });
  const voidIt = usePlatformMutation({
    mutationFn: (values: VoidValues) => api.voidInvoice(invoice.id, values.reason),
    invalidate: () => billingKeys(instituteId),
    success: () =>
      invoice.paid > 0
        ? `Invoice ${invoice.invoice} voided · ${formatTaka(invoice.paid)} returned to credit`
        : `Invoice ${invoice.invoice} voided`,
    onError: (err) => {
      reportError(err, form);
      return true;
    },
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconBan}
      iconTone="danger"
      title={`Void invoice ${invoice.invoice}?`}
      description={
        invoice.paid > 0
          ? `${formatTaka(invoice.paid)} already applied to it goes back to the institute’s credit.`
          : "It no longer counts toward the due amount. The number stays in the records."
      }
      onSubmit={form.handleSubmit((values) => voidIt.mutate(values))}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            size="lg"
            disabled={voidIt.isPending}
          >
            {voidIt.isPending ? "Voiding…" : "Void invoice"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextareaField<VoidValues> name="reason" label="Reason" />
      </FormProvider>
    </DialogShell>
  );
}

// ------------------------------------------------------------------ apply credit

const creditSchema = z.object({ amount });

type CreditValues = z.infer<typeof creditSchema>;

/** Credit is applied by hand (docs/adr/0002). */
export function ApplyCreditDialog({
  instituteId,
  invoice,
  balance,
  open,
  onOpenChange,
}: DialogProps & { invoice: api.ApiInvoiceRow; balance: number }) {
  const max = Math.min(balance, invoice.owed);
  const form = useForm<CreditValues>({
    resolver: zodResolver(
      creditSchema.refine((values) => toNumber(values.amount) <= max, {
        path: ["amount"],
        message: `At most ${formatTaka(max)}`,
      })
    ),
    defaultValues: { amount: String(max) },
  });
  const apply = usePlatformMutation({
    mutationFn: (values: CreditValues) =>
      api.applyCredit(invoice.id, toNumber(values.amount)),
    invalidate: () => billingKeys(instituteId),
    success: (result) =>
      result.owed > 0
        ? `${formatTaka(result.applied)} applied to ${result.number} · ${formatTaka(result.owed)} still due`
        : `${formatTaka(result.applied)} applied · ${result.number} is paid`,
    onError: (err) => {
      reportError(err, form);
      return true;
    },
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconCoin}
      title={`Apply credit to ${invoice.invoice}`}
      description={`${formatTaka(balance)} credit available · ${formatTaka(invoice.owed)} owed on this invoice.`}
      onSubmit={form.handleSubmit((values) => apply.mutate(values))}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={apply.isPending}>
            {apply.isPending ? "Applying…" : "Apply credit"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <FormTextField<CreditValues>
          name="amount"
          label="Amount"
          prefix="৳"
          inputMode="decimal"
        />
      </FormProvider>
    </DialogShell>
  );
}

