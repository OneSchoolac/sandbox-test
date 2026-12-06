import { usePayment } from "@/api/hooks/usePlatform";
import type { ApiPaymentDetail } from "@/api/services/platformService";
import Button from "@/components/common/Button";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Textarea } from "@/components/common/Textarea";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { toneClass, toneDotClass, type Tone } from "@/lib/tones";
import { formatTaka } from "@/utils/currency";
import {
  IconCheck,
  IconExternalLink,
  IconInfoCircle,
  IconSend,
  IconX,
} from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { methodMeta, statusMeta } from "../meta";
import { useFailPayment, useVerifyPayment } from "../store";

type InvoiceDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paymentId: string;
  /** Failed payment → remind the institute (Send notice, 04.04). */
  onRemind: (instituteId: string) => void;
};

type TimelineStep = { label: string; detail: string; tone: Tone };

const when = (iso: string) => format(parseISO(iso), "dd MMM yyyy, h:mm a");

/** What actually happened to this payment, from the API. */
function timelineFor(payment: ApiPaymentDetail): TimelineStep[] {
  const method = methodMeta[payment.method].label;
  const steps: TimelineStep[] = [
    {
      label: `Received by ${method}`,
      detail: when(payment.received_at),
      tone: "brand",
    },
  ];
  for (const event of payment.timeline) {
    if (event.event === "recorded") {
      steps.push({
        label: "Recorded",
        detail: `${when(event.at)}${event.by ? ` · by ${event.by}` : ""}`,
        tone: "brand",
      });
    } else if (event.event === "paid") {
      steps.push({
        label: "Verified",
        detail: `${when(event.at)}${event.by ? ` · by ${event.by}` : ""}`,
        tone: "success",
      });
    } else if (event.event === "failed") {
      steps.push({
        label: "Marked failed",
        detail: `${when(event.at)}${event.reason ? ` · ${event.reason}` : ""}`,
        tone: "danger",
      });
    }
  }
  if (payment.status === "verifying") {
    steps.push({
      label: "Waiting for verification",
      detail: "Needs your check",
      tone: "warning",
    });
  }
  return steps;
}

// Figma 04.03 · Payment row → drawer. Actions depend on the status.
export function InvoiceDrawer({
  open,
  onOpenChange,
  paymentId,
  onRemind,
}: InvoiceDrawerProps) {
  const query = usePayment(paymentId);
  const verify = useVerifyPayment();
  const fail = useFailPayment();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const payment = query.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="font-mono text-xl font-bold">
            {payment?.invoice ?? (payment ? "Advance payment" : "Payment")}
          </SheetTitle>
          <SheetDescription>{payment?.institute ?? " "}</SheetDescription>
        </SheetHeader>

        <div className="grid flex-1 content-start gap-6 overflow-y-auto px-6 py-5">
          <QueryState query={query} label="this payment">
            {payment && <PaymentBody payment={payment} />}
          </QueryState>

          {payment?.status === "verifying" && rejecting && (
            <div className="grid gap-2">
              <label htmlFor="fail-reason" className="text-sm font-semibold">
                Why did it fail?
              </label>
              <Textarea
                id="fail-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Transaction not found in the bKash merchant account"
              />
            </div>
          )}
        </div>

        {payment && (
          <SheetFooter className="mt-0 flex-row justify-end border-t px-6 py-4">
            {payment.status === "verifying" && !rejecting && (
              <>
                <Button variant="outline" onClick={() => setRejecting(true)}>
                  Reject
                </Button>
                <Button
                  disabled={verify.isPending}
                  onClick={() => verify.mutate(payment.id)}
                >
                  <IconCheck />
                  {verify.isPending ? "Verifying…" : "Mark as verified"}
                </Button>
              </>
            )}
            {payment.status === "verifying" && rejecting && (
              <>
                <Button variant="outline" onClick={() => setRejecting(false)}>
                  Back
                </Button>
                <Button
                  variant="destructive"
                  disabled={reason.trim().length < 3 || fail.isPending}
                  onClick={() =>
                    fail.mutate(
                      { id: payment.id, reason: reason.trim() },
                      { onSuccess: () => setRejecting(false) }
                    )
                  }
                >
                  <IconX />
                  {fail.isPending ? "Saving…" : "Mark as failed"}
                </Button>
              </>
            )}
            {payment.receipt && (
              <Button asChild variant="outline">
                <a href={payment.receipt.url} target="_blank" rel="noreferrer">
                  <IconExternalLink />
                  Open receipt
                </a>
              </Button>
            )}
            {payment.status === "failed" && (
              <Button onClick={() => onRemind(payment.institute_id)}>
                <IconSend />
                Remind the institute
              </Button>
            )}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PaymentBody({ payment }: { payment: ApiPaymentDetail }) {
  const status = statusMeta[payment.status];
  const method = methodMeta[payment.method].label;
  const facts = [
    { label: "For", value: payment.description },
    { label: "Method", value: method },
    { label: "Transaction ID", value: payment.transaction_id },
    { label: "Sender number", value: payment.sender_number },
    { label: "Receipt", value: payment.receipt_name },
    { label: "Note", value: payment.note },
    ...payment.allocations.map((item) => ({
      label: `Applied to ${item.invoice}`,
      value: formatTaka(item.amount),
    })),
    ...(payment.credit_left
      ? [{ label: "Kept as credit", value: formatTaka(payment.credit_left) }]
      : []),
  ].filter((fact) => fact.value);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="text-3xl font-bold tracking-tight tabular-nums">
          {formatTaka(payment.amount)}
        </p>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>

      <dl className="divide-y rounded-lg border text-sm">
        {facts.map((fact) => (
          <div key={fact.label} className="flex justify-between gap-4 px-3.5 py-2.5">
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd className="text-right font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-3">
        <h3 className="text-sm font-semibold">Timeline</h3>
        <ol className="grid">
          {timelineFor(payment).map((step, index, all) => (
            <li key={`${step.label}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
              {index < all.length - 1 && (
                <span
                  aria-hidden
                  className="bg-border absolute top-3 left-1 h-full w-0.5"
                />
              )}
              <span
                className={cn(
                  "relative mt-1 size-2.5 shrink-0 rounded-full",
                  toneDotClass[step.tone]
                )}
              />
              <span className="grid">
                <span className="text-sm font-medium">{step.label}</span>
                <span className="text-muted-foreground text-xs">{step.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {payment.status === "verifying" && (
        <p className={cn("flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm", toneClass.warning)}>
          <IconInfoCircle className="mt-0.5 size-4 shrink-0" />
          {payment.method === "cash"
            ? "Check the cash book entry before you verify it."
            : `Check that transaction ${payment.transaction_id ?? ""} shows in the ${method} ${payment.method === "bank" ? "statement" : "merchant account"} before you verify it.`}
        </p>
      )}
      {payment.status === "failed" && (
        <p className={cn("flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm", toneClass.danger)}>
          <IconInfoCircle className="mt-0.5 size-4 shrink-0" />
          {payment.failure_reason
            ? `Marked failed: ${payment.failure_reason}`
            : "The payment didn’t go through."}{" "}
          Remind the institute to pay again.
        </p>
      )}
    </>
  );
}
