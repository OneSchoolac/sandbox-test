import { useMessage } from "@/api/hooks/useMessages";
import type { DeliveryStatus } from "@/api/services/messagesService";
import Button from "@/components/common/Button";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FilterSelect } from "@/components/FilterSelect";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/pages/Academic/shared/utils";
import { useState } from "react";
import { audienceText, channelLabel, recipientsLabel, skipReason, statusTone } from "../utils";

export function MessageSheet({ messageId, onClose }: { messageId: string; onClose: () => void }) {
  const [status, setStatus] = useState<DeliveryStatus | "all">("all");
  const [page, setPage] = useState(1);
  const query = useMessage(messageId, { page, status: status === "all" ? undefined : status });
  const m = query.data;
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">{m ? m.template_label : "Message"}</SheetTitle>
          <SheetDescription>{m ? `${formatDate(m.created_at, "d MMM yyyy, h:mm a")} · ${m.sender_name ?? "School"} · ${audienceText(m)} · ${recipientsLabel[m.recipients]}` : ""}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <QueryState query={query} label="message" loadingClassName="m-6 h-64">
            {m && (
              <div className="grid gap-5 px-6 py-5">
                <div className="bg-muted/40 rounded-lg border p-4 text-sm whitespace-pre-wrap">{m.body}</div>
                <div className="flex flex-wrap gap-2 text-sm">
                  {(["sent", "queued", "failed", "skipped"] as const).map((s) => <StatusBadge key={s} tone={statusTone[s]}>{m.stats[s]} {s}</StatusBadge>)}
                  {m.unreachable_count > 0 && <StatusBadge tone="neutral">{m.unreachable_count} without phone/email</StatusBadge>}
                  {m.stats.sms_parts > 0 && <span className="text-muted-foreground">{m.stats.sms_parts} SMS parts used</span>}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold">Recipients</h3>
                  <FilterSelect label="Status" value={status} onValueChange={(value) => { setStatus(value as DeliveryStatus | "all"); setPage(1); }}
                    options={[{ value: "all", label: "All statuses", short: "All" }, ...(["sent", "queued", "failed", "skipped"] as const).map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))]} />
                </div>
                <ul className="divide-y rounded-lg border text-sm">
                  {m.deliveries.items.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 px-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{d.recipient_name ?? "—"} <span className="text-muted-foreground font-normal">· {d.recipient_role}</span></p>
                        <p className="text-muted-foreground truncate text-xs">{channelLabel[d.channel]} · {d.recipient ?? "—"}{d.sms_parts ? ` · ${d.sms_parts} part${d.sms_parts === 1 ? "" : "s"}` : ""}</p>
                      </div>
                      <StatusBadge tone={statusTone[d.status]}>{d.status === "skipped" && d.error ? skipReason[d.error] ?? d.error : d.status}</StatusBadge>
                    </li>
                  ))}
                  {m.deliveries.items.length === 0 && <li className="text-muted-foreground px-3 py-6 text-center">No recipients with this status.</li>}
                </ul>
                {m.deliveries.total > m.deliveries.page_size && (
                  <div className="flex items-center justify-end gap-2 text-sm">
                    <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                    <span className="text-muted-foreground">Page {page} of {Math.ceil(m.deliveries.total / m.deliveries.page_size)}</span>
                    <Button variant="outline" size="sm" disabled={page * m.deliveries.page_size >= m.deliveries.total} onClick={() => setPage(page + 1)}>Next</Button>
                  </div>
                )}
              </div>
            )}
          </QueryState>
        </div>
      </SheetContent>
    </Sheet>
  );
}
