import { useMemo } from "react";
import {
  platformKeys,
  useDue,
  usePaymentList,
  usePlatformMutation,
} from "@/api/hooks/usePlatform";
import * as api from "@/api/services/platformService";
import { formatTaka } from "@/utils/currency";
import type { DueItem, NoticeChannel, NoticeType, Payment } from "./type";

// Billing API behind the names the mock store had (docs/adr/0001–0004).

export function toDueItem(item: api.ApiDueItem): DueItem {
  return {
    id: item.institute_id,
    institute: item.institute,
    plan: item.plan,
    district: item.district ?? "",
    amount: item.amount,
    dueDate: item.due_date,
    daysLate: item.days_late,
    lastReminder: item.last_reminder,
    invoice: item.invoice,
    invoices: item.invoices,
  };
}

export function toPayment(item: api.ApiPayment): Payment {
  return {
    id: item.id,
    invoice: item.invoice,
    institute: item.institute,
    instituteId: item.institute_id,
    date: item.date,
    time: item.time,
    method: item.method,
    amount: item.amount,
    status: item.status,
    description: item.description,
    transactionId: item.transaction_id ?? undefined,
    senderNumber: item.sender_number ?? undefined,
  };
}

/** Institutes with money owed, one row each. */
export function useDueItems() {
  const query = useDue();
  const due = useMemo(() => (query.data?.items ?? []).map(toDueItem), [query.data]);
  return { query, due };
}

/** Payment history with server-side method/date filters. */
export function usePaymentHistory(params: api.PaymentListParams) {
  const query = usePaymentList({ page_size: 100, ...params });
  const payments = useMemo(
    () => (query.data?.items ?? []).map(toPayment),
    [query.data]
  );
  return { query, payments, total: query.data?.total ?? 0 };
}

const billingKeys = [platformKeys.payments, platformKeys.institutes];

export const useRecordPayment = () =>
  usePlatformMutation({
    mutationFn: api.recordPayment,
    invalidate: (paid) => [...billingKeys, platformKeys.billing(paid.institute_id)],
    success: (paid) => {
      const where = paid.invoice ? ` against ${paid.invoice}` : " as an advance";
      const status = paid.status === "verifying" ? " · waiting for verification" : "";
      const credit = paid.credit_left ? ` · ${formatTaka(paid.credit_left)} kept as credit` : "";
      return `${formatTaka(paid.amount)} from ${paid.institute} recorded${where}${status}${credit}`;
    },
  });

export const useVerifyPayment = () =>
  usePlatformMutation({
    mutationFn: (id: string) => api.verifyPayment(id),
    invalidate: (paid) => [
      ...billingKeys,
      platformKeys.payment(paid.id),
      platformKeys.billing(paid.institute_id),
    ],
    success: (paid) =>
      paid.credit_left
        ? `${formatTaka(paid.amount)} verified · ${formatTaka(paid.credit_left)} kept as credit`
        : `${formatTaka(paid.amount)} from ${paid.institute} verified`,
  });

export const useFailPayment = () =>
  usePlatformMutation({
    mutationFn: (vars: { id: string; reason: string }) =>
      api.failPayment(vars.id, vars.reason),
    invalidate: (paid) => [...billingKeys, platformKeys.payment(paid.id)],
    success: (paid) => `Payment from ${paid.institute} marked as failed`,
  });

/** Payment reminders (04.04) are platform notices of kind reminder/urgent. */
export const useSendReminders = () =>
  usePlatformMutation({
    mutationFn: (vars: {
      instituteIds: string[];
      type: NoticeType;
      channels: NoticeChannel[];
      message: string;
    }) =>
      api.sendNotice({
        institute_ids: vars.instituteIds,
        kind: vars.type,
        channels: vars.channels,
        recipients: ["principal", "admin"],
        subject:
          vars.type === "urgent"
            ? "Urgent: OneSchool payment overdue"
            : "OneSchool payment reminder",
        body: vars.message,
      }),
    invalidate: () => [platformKeys.payments],
    success: (result) =>
      result.unreachable.length
        ? `Sent to ${result.institutes} institute${result.institutes === 1 ? "" : "s"}. No contact for ${result.unreachable.join(", ")}.`
        : `Sent to ${result.institutes} institute${result.institutes === 1 ? "" : "s"}`,
  });

