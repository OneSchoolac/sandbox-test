import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { apiClient } from "@/api/clients/apiClient";
import { call } from "@/api/services/identityService";
import { useSchoolMutation, schoolKeys } from "@/api/hooks/useSchool";
import { useAuth } from "@/hooks/useAuth";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import Button from "@/components/common/Button";
import { QueryState } from "@/components/QueryState";
import { DialogShell } from "@/components/DialogShell";
import { useContent } from "@/i18n/content";
import { formatCount, formatDateIn } from "@/i18n/format";

const AUDIENCES = [
  "all",
  "students",
  "guardians",
  "teachers",
  "staff",
] as const;
type Audience = (typeof AUDIENCES)[number];
type Status = "draft" | "scheduled" | "published" | "archived";

type Notice = {
  id: string;
  title: string;
  /** Bangla title when the school entered one; readers in Bangla see it. */
  title_bn: string | null;
  body: string;
  audience: Audience;
  status: Status;
  published_on: string | null;
  expires_on: string | null;
};

const date = (iso: string) => formatDateIn(iso, "d MMM yyyy");

export default function NoticesPage() {
  const { can } = useAuth();
  const { t } = useTranslation("notices");
  const pick = useContent();
  const manage = can("notices:publish");
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Notice | "new" | null>(null);
  const query = useQuery({
    queryKey: ["school", "notices", page],
    queryFn: () =>
      call<{ items: Notice[]; total: number }>(
        apiClient.get("/notices", { params: { page, page_size: 20 } })
      ),
  });
  const action = useSchoolMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "publish" | "archive";
    }) => call(apiClient.post(`/notices/${id}/${action}`, {})),
    invalidate: [["school", "notices"], schoolKeys.dashboard],
    success: (_, variables) =>
      variables.action === "publish" ? t("published") : t("archived"),
  });

  // Readers (teachers, students, guardians) only ever get current notices for
  // their audience from the API, so they see when it was posted and until
  // when, not audience/status.
  const readerMeta = (n: Notice) =>
    [
      n.published_on && t("posted", { date: date(n.published_on) }),
      n.expires_on && t("until", { date: date(n.expires_on) }),
    ]
      .filter(Boolean)
      .join(" · ");
  const managerMeta = (n: Notice) =>
    [
      t(`audiences.${n.audience}`),
      t(`statuses.${n.status}`),
      n.expires_on && t("expires", { date: date(n.expires_on) }),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <Page>
      <PageHeader
        title={t("title")}
        description={manage ? t("descManage") : t("descRead")}
        actions={
          manage && (
            <Button onClick={() => setEditor("new")}>{t("create")}</Button>
          )
        }
      />
      <QueryState query={query} label={t("loadLabel")}>
        <div className="grid gap-4">
          {query.data?.items.map((n) => (
            <article key={n.id} className="rounded-xl border p-6">
              <h2 className="text-lg font-semibold">
                {manage ? n.title : pick(n.title, n.title_bn)}
              </h2>
              {manage && n.title_bn && (
                <p lang="bn" className="text-muted-foreground text-sm">
                  {n.title_bn}
                </p>
              )}
              <p className="text-muted-foreground mb-3 text-sm">
                {manage ? managerMeta(n) : readerMeta(n)}
              </p>
              <p className="whitespace-pre-wrap">{n.body}</p>
              {manage && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {n.status === "draft" && (
                    <>
                      <Button variant="outline" onClick={() => setEditor(n)}>
                        {t("editDraft")}
                      </Button>
                      <Button
                        disabled={action.isPending}
                        onClick={() =>
                          action.mutate({ id: n.id, action: "publish" })
                        }
                      >
                        {t("publishNow")}
                      </Button>
                    </>
                  )}
                  {n.status !== "archived" && (
                    <Button
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() =>
                        action.mutate({ id: n.id, action: "archive" })
                      }
                    >
                      {t("archive")}
                    </Button>
                  )}
                </div>
              )}
            </article>
          ))}
          {!query.data?.items.length && (
            <p className="text-muted-foreground rounded-xl border p-8 text-center text-sm">
              {manage ? t("emptyManage") : t("emptyRead")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            {t("previous")}
          </Button>
          <span>{t("page", { page: formatCount(page) })}</span>
          <Button
            variant="outline"
            disabled={page * 20 >= (query.data?.total ?? 0)}
            onClick={() => setPage(page + 1)}
          >
            {t("next")}
          </Button>
        </div>
      </QueryState>
      {editor && (
        <Editor
          key={editor === "new" ? "new" : editor.id}
          notice={editor === "new" ? undefined : editor}
          close={() => setEditor(null)}
        />
      )}
    </Page>
  );
}

function Editor({ notice, close }: { notice?: Notice; close: () => void }) {
  const { t } = useTranslation("notices");
  const [title, setTitle] = useState(notice?.title ?? "");
  const [titleBn, setTitleBn] = useState(notice?.title_bn ?? "");
  const [body, setBody] = useState(notice?.body ?? "");
  const [audience, setAudience] = useState<Audience>(notice?.audience ?? "all");
  const [expires, setExpires] = useState(notice?.expires_on ?? "");
  const save = useSchoolMutation({
    mutationFn: () => {
      const data = {
        title: title.trim(),
        title_bn: titleBn.trim() || null,
        body: body.trim(),
        audience,
        expires_on: expires || null,
      };
      return call(
        notice
          ? apiClient.patch(`/notices/${notice.id}`, data)
          : apiClient.post("/notices", data)
      );
    },
    invalidate: [["school", "notices"]],
    success: () => t("draftSaved"),
    onSuccess: close,
  });
  const input = "bg-background w-full rounded border p-2";
  return (
    <DialogShell
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
      title={notice ? t("editDraft") : t("create")}
      footer={
        <Button
          disabled={save.isPending || !title.trim() || !body.trim()}
          onClick={() => save.mutate()}
        >
          {t("saveDraft")}
        </Button>
      }
    >
      <div className="grid gap-4">
        <label>
          {t("fields.title")}
          <input
            className={input}
            maxLength={200}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          {t("fields.titleBn")}
          <input
            lang="bn"
            className={input}
            maxLength={200}
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
          />
          <span className="text-muted-foreground text-xs">
            {t("fields.titleBnHint")}
          </span>
        </label>
        <label>
          {t("fields.message")}
          <textarea
            className={`${input} min-h-40`}
            maxLength={20000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <label>
          {t("fields.audience")}
          <select
            className={input}
            value={audience}
            onChange={(e) => setAudience(e.target.value as Audience)}
          >
            {AUDIENCES.map((a) => (
              <option key={a} value={a}>
                {t(`audiences.${a}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("fields.expiry")}
          <input
            type="date"
            className={input}
            value={expires}
            onChange={(e) => setExpires(e.target.value)}
          />
        </label>
      </div>
    </DialogShell>
  );
}
