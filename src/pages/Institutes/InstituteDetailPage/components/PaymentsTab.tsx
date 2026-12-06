import { useInstituteBilling } from "@/api/hooks/usePlatform";
import type { ApiInvoiceRow } from "@/api/services/platformService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import DataTable from "@/components/DataTable";
import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import { QueryState } from "@/components/QueryState";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass, type Tone } from "@/lib/tones";
import { RecordPaymentDialog } from "@/pages/Payments/PaymentsPage/components/RecordPaymentDialog";
import { formatTaka } from "@/utils/currency";
import {
  IconBan,
  IconCoin,
  IconDots,
  IconFilePlus,
  IconPlus,
  IconSend,
} from "@tabler/icons-react";
import {
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import type { Institute } from "../../InstitutesPage/type";
import { useInstituteDialogs } from "../../shared/dialogs/context";
import { planMeta } from "../../shared/plans";
import { formatDate } from "../../shared/store";
import {
  ApplyCreditDialog,
  RaiseInvoiceDialog,
  VoidInvoiceDialog,
} from "./InvoiceDialogs";

const methodMeta: Record<
  NonNullable<ApiInvoiceRow["method"]>,
  { label: string; tone: Tone }
> = {
  bank: { label: "Bank", tone: "brand" },
  bkash: { label: "bKash", tone: "pink" },
  nagad: { label: "Nagad", tone: "warning" },
  cash: { label: "Cash", tone: "neutral" },
};

const statusMeta: Record<ApiInvoiceRow["status"], { label: string; tone: Tone }> = {
  upcoming: { label: "Upcoming", tone: "neutral" },
  overdue: { label: "Overdue", tone: "danger" },
  paid: { label: "Paid", tone: "success" },
  void: { label: "Void", tone: "neutral" },
};

type Overlay =
  | { kind: "raise" }
  | { kind: "record" }
  | { kind: "void" | "credit"; invoice: ApiInvoiceRow };

// Figma 01.1.03 · Payments tab (+ Raise invoice, docs/adr/0004).
export function PaymentsTab({ institute }: { institute: Institute }) {
  const { openDialog } = useInstituteDialogs();
  const query = useInstituteBilling(institute.id);
  const billing = query.data;
  const invoices = useMemo(() => billing?.invoices ?? [], [billing]);
  const credit = billing?.credit_balance ?? 0;
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const close = (open: boolean) => !open && setOverlay(null);
  const plan = planMeta[institute.plan];
  const due = institute.due ?? 0;
  const nextDue = invoices
    .filter((item) => item.owed > 0)
    .sort((a, b) => a.due_on.localeCompare(b.due_on))[0];

  const columns = useMemo<ColumnDef<ApiInvoiceRow>[]>(
    () => [
      {
        accessorKey: "invoice",
        header: "Invoice",
        cell: ({ row }) => (
          <span className="text-foreground/80 font-mono text-sm">
            {row.original.invoice}
          </span>
        ),
      },
      {
        accessorKey: "description",
        header: "For",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">{row.original.description}</span>
        ),
      },
      {
        accessorKey: "date",
        header: "Date",
        cell: ({ row }) => (
          <span className="whitespace-nowrap">
            {row.original.status === "paid"
              ? formatDate(row.original.date)
              : `Due ${formatDate(row.original.due_on)}`}
          </span>
        ),
      },
      {
        accessorKey: "method",
        header: "Method",
        cell: ({ row }) => {
          const method = row.original.method;
          return method ? (
            <StatusBadge tone={methodMeta[method].tone}>
              {methodMeta[method].label}
            </StatusBadge>
          ) : (
            <span className="text-muted-foreground">—</span>
          );
        },
      },
      {
        accessorKey: "amount",
        header: () => <div className="text-right">Amount</div>,
        cell: ({ row }) => (
          <div className="text-right tabular-nums">
            <div className="font-semibold">{formatTaka(row.original.amount)}</div>
            {row.original.owed > 0 && row.original.paid > 0 && (
              <div className="text-muted-foreground text-xs">
                {formatTaka(row.original.owed)} still due
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const status = statusMeta[row.original.status];
          return (
            <StatusBadge
              tone={status.tone}
              title={row.original.void_reason ?? undefined}
            >
              {status.label}
            </StatusBadge>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const invoice = row.original;
          if (invoice.owed <= 0) return null;
          return (
            <div className="flex justify-end">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-8">
                    <IconDots />
                    <span className="sr-only">Actions for {invoice.invoice}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    disabled={credit <= 0}
                    onSelect={() => setOverlay({ kind: "credit", invoice })}
                  >
                    <IconCoin />
                    Apply credit{credit > 0 ? ` (${formatTaka(credit)})` : ""}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => setOverlay({ kind: "void", invoice })}
                  >
                    <IconBan />
                    Void invoice…
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [credit]
  );

  const table = useReactTable({
    data: invoices,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const subscription = billing?.subscription;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-6">
        <StatCard
          label="Plan"
          value={plan.label}
          hint={
            subscription?.scheduled_plan_label
              ? `Moves to ${subscription.scheduled_plan_label} at renewal`
              : plan.price
                ? `${formatTaka(plan.price)} a year`
                : plan.summary
          }
        />
        <StatCard
          label="Current due"
          value={
            <span
              className={due > 0 ? toneTextClass.danger : toneTextClass.success}
            >
              {formatTaka(due)}
            </span>
          }
          hint={
            nextDue
              ? `Next due ${formatDate(nextDue.due_on)}`
              : credit > 0
                ? `Paid up · ${formatTaka(credit)} credit`
                : "Paid up"
          }
        />
        <StatCard
          label="Next renewal"
          value={institute.renewalDate}
          hint={institute.renewalNote}
        />
        <StatCard
          label="Paid since joining"
          value={formatTaka(billing?.paid_since_joining ?? 0)}
          hint={`${billing?.payments_count ?? 0} payments`}
        />
      </div>

      <QueryState query={query} label="invoices" loadingClassName="h-64">
        <DataTable
          table={table}
          emptyMessage="No invoices yet."
          toolbar={
            <>
              <DataTableHeading
                title="Invoices & payments"
                description="Everything this institute has been billed"
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4"
                  onClick={() =>
                    openDialog({
                      kind: "notice",
                      instituteId: institute.id,
                      noticeType: "reminder",
                    })
                  }
                >
                  <IconSend />
                  Send payment reminder
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4"
                  onClick={() => setOverlay({ kind: "raise" })}
                >
                  <IconFilePlus />
                  Raise invoice
                </Button>
                <Button
                  size="lg"
                  className="px-4"
                  onClick={() => setOverlay({ kind: "record" })}
                >
                  <IconPlus />
                  Record payment
                </Button>
              </div>
            </>
          }
        />
      </QueryState>

      {overlay?.kind === "raise" && (
        <RaiseInvoiceDialog instituteId={institute.id} open onOpenChange={close} />
      )}
      {overlay?.kind === "record" && (
        <RecordPaymentDialog instituteId={institute.id} open onOpenChange={close} />
      )}
      {overlay?.kind === "void" && (
        <VoidInvoiceDialog
          instituteId={institute.id}
          invoice={overlay.invoice}
          open
          onOpenChange={close}
        />
      )}
      {overlay?.kind === "credit" && (
        <ApplyCreditDialog
          instituteId={institute.id}
          invoice={overlay.invoice}
          balance={credit}
          open
          onOpenChange={close}
        />
      )}
    </div>
  );
}
