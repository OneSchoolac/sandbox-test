import { reportError } from "@/api/errors";
import { uploadFile } from "@/api/services/platformService";
import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormMessage from "@/components/common/Form/FormMessage";
import FormItem from "@/components/common/Form/FormItem";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useInstitutesQuery } from "@/pages/Institutes/shared/store";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconUpload } from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect, useId, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { z } from "zod";
import { methodMeta } from "../meta";
import { useDueItems, useRecordPayment } from "../store";
import type { PaymentMethod } from "../type";

const MAX_RECEIPT_MB = 5;

const methods = Object.keys(methodMeta) as [PaymentMethod, ...PaymentMethod[]];

const recordSchema = z
  .object({
    institute: z.string().min(1, "Choose the institute"),
    invoice: z.enum(["latest", "advance"]),
    amount: z
      .string()
      .trim()
      .regex(/^\d[\d,]*(\.\d{1,2})?$/, "Enter the amount in taka"),
    date: z.string().min(1, "Enter the payment date"),
    method: z.enum(methods),
    transactionId: z.string().trim(),
    senderNumber: z.string().trim(),
    markPaid: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.method !== "cash" && !values.transactionId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["transactionId"],
        message: "Needed to verify the payment",
      });
    }
    if (
      (values.method === "bkash" || values.method === "nagad") &&
      !/^(\+?880)?0?1\d{3}-?\d{6}$/.test(values.senderNumber)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["senderNumber"],
        message: "Enter the mobile number it came from",
      });
    }
  });

type RecordValues = z.infer<typeof recordSchema>;

/** API field → form field (server-side field errors). */
const fieldMap = {
  institute_id: "institute",
  invoice: "invoice",
  transaction_id: "transactionId",
  sender_number: "senderNumber",
  receipt_file_id: "institute",
} as const;

const methodOptions: ChoiceOption<PaymentMethod>[] = methods.map((method) => ({
  value: method,
  title: methodMeta[method].label,
  description: methodMeta[method].hint,
}));

const invoiceOptions = [
  { value: "latest", label: "Unpaid invoices (oldest first)" },
  { value: "advance", label: "Advance for next renewal" },
];

type RecordPaymentDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Prefill from a "Paid?" row or an institute's Payments tab. */
  instituteId?: string;
};

// Figma 04.02 · "Record payment" / "Paid?" → record a payment made outside
// OneSchool. Allocation and credit rules: docs/adr/0002.
export function RecordPaymentDialog({
  open,
  onOpenChange,
  instituteId,
}: RecordPaymentDialogProps) {
  const receiptId = useId();
  const { institutes } = useInstitutesQuery();
  const { due } = useDueItems();
  const record = useRecordPayment();
  const [receipt, setReceipt] = useState<File>();
  const [receiptError, setReceiptError] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const dueItem = due.find((item) => item.id === instituteId);

  // Institutes with dues first, then everyone else.
  const instituteOptions = [
    ...due.map((item) => ({ value: item.id, label: item.institute })),
    ...institutes.map((item) => ({ value: item.id, label: item.name })),
  ].filter(
    (option, index, all) =>
      all.findIndex((other) => other.value === option.value) === index
  );

  const form = useForm<RecordValues>({
    resolver: zodResolver(recordSchema),
    defaultValues: {
      institute: instituteId ?? "",
      invoice: !instituteId || dueItem ? "latest" : "advance",
      amount: dueItem ? dueItem.amount.toLocaleString("en-IN") : "",
      date: format(new Date(), "yyyy-MM-dd"),
      method: "bkash",
      transactionId: "",
      senderNumber: "",
      markPaid: true,
    },
  });
  const method = form.watch("method");

  // Choosing an institute fills in what it owes, or switches to an advance.
  useEffect(() => {
    const subscription = form.watch((values, { name }) => {
      if (name !== "institute") return;
      const match = due.find((item) => item.id === values.institute);
      form.setValue("invoice", match ? "latest" : "advance");
      if (match && !form.getFieldState("amount").isDirty) {
        form.setValue("amount", match.amount.toLocaleString("en-IN"));
      }
    });
    return () => subscription.unsubscribe();
  }, [form, due]);

  const pickReceipt = (file: File | undefined) => {
    setReceiptError(undefined);
    if (!file) return;
    if (!/^(application\/pdf|image\/)/.test(file.type)) {
      setReceiptError("Attach a PDF or a photo");
      return;
    }
    if (file.size > MAX_RECEIPT_MB * 1024 * 1024) {
      setReceiptError(`Must be ${MAX_RECEIPT_MB} MB or smaller`);
      return;
    }
    setReceipt(file);
  };

  const submit = async (values: RecordValues) => {
    let receiptFileId: string | undefined;
    if (receipt) {
      setUploading(true);
      try {
        receiptFileId = (await uploadFile(receipt, "payment_receipt", values.institute)).id;
      } catch (err) {
        setUploading(false);
        setReceiptError("The receipt didn’t upload. Try again or remove it.");
        reportError(err);
        return;
      }
      setUploading(false);
    }
    record.mutate(
      {
        institute_id: values.institute,
        target: values.invoice,
        amount: Number(values.amount.replace(/,/g, "")),
        date: values.date,
        method: values.method,
        transaction_id: values.transactionId || undefined,
        sender_number: values.senderNumber || undefined,
        receipt_file_id: receiptFileId,
        mark_paid: values.markPaid,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => reportError(err, form, fieldMap),
      }
    );
  };

  const busy = uploading || record.isPending;

  const mobile = method === "bkash" || method === "nagad";

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Record a payment"
      description="For payments that came in outside OneSchool, like a bank deposit or cash at the office."
      onSubmit={form.handleSubmit(submit)}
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
          <Button type="submit" size="lg" disabled={busy}>
            {uploading ? "Uploading receipt…" : record.isPending ? "Saving…" : "Save payment"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormSelectField<RecordValues>
              name="institute"
              label="Institute"
              placeholder="Choose institute"
              options={instituteOptions}
            />
            <FormSelectField<RecordValues>
              name="invoice"
              label="Invoice"
              options={invoiceOptions}
            />
            <FormTextField<RecordValues>
              name="amount"
              label="Amount"
              prefix="৳"
            />
            <FormTextField<RecordValues>
              name="date"
              label="Payment date"
              type="date"
            />
          </div>

          <FormField
            control={form.control}
            name="method"
            render={({ field }) => (
              <FormItem className="content-start gap-2">
                <span className="text-sm font-semibold">Method</span>
                <ChoiceCards
                  aria-label="Method"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={methodOptions}
                  className="grid-cols-2 sm:grid-cols-4"
                />
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          {method !== "cash" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <FormTextField<RecordValues>
                name="transactionId"
                label={method === "bank" ? "Bank reference" : "Transaction ID"}
                placeholder={
                  method === "bank"
                    ? "e.g. deposit slip no."
                    : "e.g. 9KQ2H71XLM"
                }
              />
              {mobile && (
                <FormTextField<RecordValues>
                  name="senderNumber"
                  label="Sender number"
                  type="tel"
                  placeholder="01XXX-XXXXXX"
                />
              )}
            </div>
          )}

          <div className="grid gap-1.5">
            <label
              htmlFor={receiptId}
              className={cn(
                "has-[:focus-visible]:ring-ring/50 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed p-4 has-[:focus-visible]:ring-[3px]",
                receipt ? toneSurfaceClass.success : "border-ring/40 bg-ring/5"
              )}
            >
              <span className="bg-card text-ring flex size-9 shrink-0 items-center justify-center rounded-lg shadow-xs">
                <IconUpload className="size-4.5" />
              </span>
              <span className="grid">
                <span className="text-sm font-semibold">
                  {receipt ? receipt.name : "Attach receipt or bank slip"}
                </span>
                <span className="text-muted-foreground text-xs">
                  Optional · PDF or photo, up to {MAX_RECEIPT_MB} MB
                </span>
              </span>
              <input
                id={receiptId}
                type="file"
                accept="application/pdf,image/*"
                className="sr-only"
                onChange={(event) => pickReceipt(event.target.files?.[0])}
              />
            </label>
            {receiptError && (
              <p className="text-destructive text-xs">{receiptError}</p>
            )}
          </div>

          <FormField
            control={form.control}
            name="markPaid"
            render={({ field }) => (
              <CheckboxField
                checked={field.value}
                onCheckedChange={field.onChange}
                label="I’ve checked it: count it as paid now"
                description={
                  field.value
                    ? "The money is applied to unpaid invoices, oldest first; anything left becomes credit."
                    : "It stays “Verifying” until you check it in Payment history."
                }
              />
            )}
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
