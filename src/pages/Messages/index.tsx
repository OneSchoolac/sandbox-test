import { useMessageOptions, useMessages } from "@/api/hooks/useMessages";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/pages/Academic/shared/utils";
import { IconMessage2, IconPlus } from "@tabler/icons-react";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { Composer, type ComposerPreset } from "./components/Composer";
import { MessageSheet } from "./components/MessageSheet";
import { audienceText, channelLabel, recipientsLabel } from "./utils";

const route = getRouteApi("/messages/");

/** Communication → Messages (owner decision 2026-12-12). */
export default function MessagesPage() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const [page, setPage] = useState(1);
  const [composer, setComposer] = useState<{ preset: ComposerPreset; session: number } | null>(
    search.template ? { preset: { template: search.template, examId: search.exam_id, classLevelIds: search.class_level_ids?.split(",") }, session: 0 } : null
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const list = useMessages(page);
  const options = useMessageOptions();
  const quota = options.data?.quota;
  const closeComposer = () => {
    setComposer(null);
    if (search.template) void navigate({ search: {}, replace: true });
  };
  return (
    <Page>
      <PageHeader
        title="Messages"
        description={options.data?.school_wide === false ? "Message the guardians and students of the sections you teach." : "SMS, WhatsApp and email to guardians and students."}
        actions={<Button size="lg" onClick={() => setComposer({ preset: {}, session: Date.now() })}><IconPlus />New message</Button>}
      />
      {quota?.per_year != null && (
        <p className="text-muted-foreground -mt-2 text-sm">SMS quota: <b className="text-foreground">{quota.left}</b> of {quota.per_year} parts left this year (shared with admission SMS).</p>
      )}
      <QueryState query={list} label="messages" loadingClassName="h-64">
        {list.data && list.data.items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">
            <span className="bg-muted mb-4 flex size-12 items-center justify-center rounded-xl"><IconMessage2 /></span>
            <h2 className="text-lg font-semibold">No messages yet</h2>
            <p className="text-muted-foreground mt-1 max-w-md text-sm">Tell guardians about an absence, a fee due, an upcoming exam or a result. Each message is filled in with the student's name and class.</p>
            <Button className="mt-5" onClick={() => setComposer({ preset: {}, session: Date.now() })}><IconPlus />New message</Button>
          </div>
        ) : (
          <section className="overflow-hidden rounded-xl border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
                  <tr>{["Sent", "Message", "To", "Channels", "Delivery", "By"].map((label) => <th key={label} className="px-5 py-3 font-semibold uppercase">{label}</th>)}</tr>
                </thead>
                <tbody>
                  {list.data?.items.map((m) => (
                    <tr key={m.id} className="hover:bg-muted/40 cursor-pointer border-t" onClick={() => setOpenId(m.id)}>
                      <td className="text-muted-foreground px-5 py-4 whitespace-nowrap">{formatDate(m.created_at, "d MMM, h:mm a")}</td>
                      <td className="max-w-80 px-5 py-4">
                        <button type="button" className="font-semibold hover:underline" onClick={(event) => { event.stopPropagation(); setOpenId(m.id); }}>{m.template_label}</button>
                        {m.origin === "result_publish" && <StatusBadge className="ml-2" tone="purple">Auto</StatusBadge>}
                        <p className="text-muted-foreground truncate text-xs">{m.preview}</p>
                      </td>
                      <td className="px-5 py-4"><p>{audienceText(m)}</p><p className="text-muted-foreground text-xs">{recipientsLabel[m.recipients]} · {m.student_count} students</p></td>
                      <td className="px-5 py-4">{m.channels.map((c) => channelLabel[c]).join(", ")}</td>
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1">
                          {m.stats.sent > 0 && <StatusBadge tone="success">{m.stats.sent} sent</StatusBadge>}
                          {m.stats.queued > 0 && <StatusBadge tone="brand">{m.stats.queued} queued</StatusBadge>}
                          {m.stats.failed > 0 && <StatusBadge tone="danger">{m.stats.failed} failed</StatusBadge>}
                          {m.stats.skipped > 0 && <StatusBadge tone="warning">{m.stats.skipped} skipped</StatusBadge>}
                        </div>
                      </td>
                      <td className="text-muted-foreground px-5 py-4">{m.sender_name ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(list.data?.total ?? 0) > 20 && (
              <div className="flex items-center justify-end gap-2 border-t px-5 py-3 text-sm">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="text-muted-foreground">Page {page}</span>
                <Button variant="outline" size="sm" disabled={page * 20 >= (list.data?.total ?? 0)} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </section>
        )}
      </QueryState>
      {composer && <Composer key={composer.session} preset={composer.preset} onClose={closeComposer} />}
      {openId && <MessageSheet key={openId} messageId={openId} onClose={() => setOpenId(null)} />}
    </Page>
  );
}
