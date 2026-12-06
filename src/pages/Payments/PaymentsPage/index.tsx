import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { StatCard } from "@/components/StatCard";
import { toneTextClass } from "@/lib/tones";
import { formatTaka } from "@/utils/currency";
import { IconDownload, IconPlus } from "@tabler/icons-react";
import type { RowSelectionState } from "@tanstack/react-table";
import { usePaymentsSummary } from "@/api/hooks/usePlatform";
import { useCallback, useRef, useState } from "react";
import { CollectionsCard } from "./components/CollectionsCard";
import { DueTable } from "./components/DueTable";
import { ExportPaymentsDialog } from "./components/ExportPaymentsDialog";
import { InvoiceDrawer } from "./components/InvoiceDrawer";
import { PaymentHistoryTable } from "./components/PaymentHistoryTable";
import { RecordPaymentDialog } from "./components/RecordPaymentDialog";
import { SendConfirmDialog } from "./components/SendConfirmDialog";
import { SendNoticeCard } from "./components/SendNoticeCard";
import { useDueItems, useSendReminders } from "./store";
import type { DueFilter, DueItem, PaymentsDialog } from "./type";

const linkClassName = "text-ring font-semibold hover:underline";

// Figma "04 · Payments" (04.00 – 04.06).
export default function PaymentsPage() {
  const { due } = useDueItems();
  const totals = usePaymentsSummary().data;
  const sendReminders = useSendReminders();
  const dueRef = useRef<HTMLDivElement>(null);
  const [dueFilter, setDueFilter] = useState<DueFilter>("all");
  const [selection, setSelection] = useState<RowSelectionState>({});
  const selected = due.filter((item) => selection[item.id]);

  // One overlay at a time; the last one stays mounted while it animates out.
  const [dialog, setDialog] = useState<PaymentsDialog | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const openDialog = useCallback((next: PaymentsDialog) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  }, []);
  const close = () => setOpen(false);
  const shared = { open, onOpenChange: setOpen };

  const openInvoice = useCallback(
    (paymentId: string) => openDialog({ kind: "invoice", paymentId }),
    [openDialog]
  );
  const recordFor = useCallback(
    (item: DueItem) => openDialog({ kind: "record", dueId: item.id }),
    [openDialog]
  );

  /** KPI "See list" / "Show" → Due & overdue with the matching tab. */
  const showDue = (filter: DueFilter) => {
    setDueFilter(filter);
    dueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };


  return (
    <Page>
      <PageHeader
        title="Payments"
        description="Subscription payments, dues and reminders for every institute."
        actions={
          <>
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              onClick={() => openDialog({ kind: "export" })}
            >
              <IconDownload />
              Export
            </Button>
            <Button
              size="lg"
              className="px-4"
              onClick={() => openDialog({ kind: "record" })}
            >
              <IconPlus />
              Record payment
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
        <StatCard
          label={`Collected in ${totals?.month_label ?? "this month"}`}
          value={totals ? formatTaka(totals.collected_this_month) : "—"}
          hint={
            totals?.collected_change_percent == null ? (
              `Nothing collected in ${totals?.previous_month_label ?? "the month before"}`
            ) : (
              <>
                <span
                  className={
                    totals.collected_change_percent >= 0
                      ? toneTextClass.success
                      : toneTextClass.danger
                  }
                >
                  {totals.collected_change_percent >= 0 ? "+" : ""}
                  {totals.collected_change_percent}%
                </span>{" "}
                vs {totals.previous_month_label}
              </>
            )
          }
        />
        <StatCard
          label="Outstanding"
          value={totals ? formatTaka(totals.outstanding) : "—"}
          hint={
            <>
              Due within 30 days · {totals?.outstanding_institutes ?? 0}{" "}
              institutes ·{" "}
              <button
                type="button"
                className={linkClassName}
                onClick={() => showDue("all")}
              >
                See list
              </button>
            </>
          }
        />
        <StatCard
          label="Overdue"
          value={
            <>
              <span className="text-destructive">
                {totals?.overdue_institutes ?? "—"}
              </span>{" "}
              <span className="text-muted-foreground text-base font-medium tracking-normal">
                institutes
              </span>
            </>
          }
          hint={
            <>
              {totals?.overdue_institutes
                ? `Oldest is ${totals.oldest_overdue_days} days late · `
                : "Nobody is late · "}
              <button
                type="button"
                className={linkClassName}
                onClick={() => showDue("overdue")}
              >
                Show
              </button>
            </>
          }
        />
        <StatCard
          label="Renewing in 30 days"
          value={totals?.renewing_in_30_days ?? "—"}
          hint={`${formatTaka(totals?.renewing_expected ?? 0)} expected`}
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <CollectionsCard />
        <SendNoticeCard
          recipients={selected.length}
          onSend={(notice) => openDialog({ kind: "send", ...notice })}
        />
      </div>

      <div ref={dueRef} className="scroll-mt-24">
        <DueTable
          filter={dueFilter}
          onFilterChange={setDueFilter}
          selection={selection}
          onSelectionChange={setSelection}
          onRecordPayment={recordFor}
        />
      </div>

      <PaymentHistoryTable onOpen={openInvoice} />

      {dialog?.kind === "export" && (
        <ExportPaymentsDialog key={session} {...shared} />
      )}

      {dialog?.kind === "record" && (
        <RecordPaymentDialog
          key={session}
          {...shared}
          instituteId={dialog.dueId}
        />
      )}

      {dialog?.kind === "invoice" && (
        <InvoiceDrawer
          key={session}
          {...shared}
          paymentId={dialog.paymentId}
          onRemind={(instituteId) => {
            setSelection({ [instituteId]: true });
            close();
            dueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
          }}
        />
      )}

      {dialog?.kind === "send" && (
        <SendConfirmDialog
          key={session}
          {...shared}
          institutes={selected.map((item) => item.institute)}
          type={dialog.type}
          channels={dialog.channels}
          message={dialog.message}
          sending={sendReminders.isPending}
          onSend={() =>
            sendReminders.mutate(
              {
                instituteIds: selected.map((item) => item.id),
                type: dialog.type,
                channels: dialog.channels,
                message: dialog.message,
              },
              {
                onSuccess: () => {
                  setSelection({});
                  close();
                },
              }
            )
          }
        />
      )}
    </Page>
  );
}
