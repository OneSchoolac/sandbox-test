import { IconPlus } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useTemplates } from "@/api/hooks/useHolidayTemplates";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useDialogState } from "@/pages/Academic/shared/useDialogState";
import { levelLabel } from "../shared";
import { TemplateDialog } from "./components/TemplateDialog";

/**
 * Owner · Holiday lists (docs/prd/dashboard/10-academic-calendar.md, D1): the
 * national holiday list per year and level that schools import into their calendar.
 */
export default function HolidayTemplatesPage() {
  const templates = useTemplates();
  const items = templates.data?.items ?? [];
  const dialogs = useDialogState<{ kind: "new" }>();

  return (
    <Page>
      <PageHeader
        title="Holiday lists"
        description="Government holidays per year and school level. Schools import a published list and adjust it."
        actions={
          <Button size="lg" onClick={() => dialogs.openDialog({ kind: "new" })}>
            <IconPlus />
            New list
          </Button>
        }
      />
      <QueryState query={templates} label="holiday lists" loadingClassName="h-48">
        <Card className="p-0">
          {items.length === 0 ? (
            <p className="text-muted-foreground p-10 text-center text-sm">
              No lists yet. Add the ministry's list when it is announced (usually late December, with a
              draft in November).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-muted-foreground border-b text-left text-xs uppercase">
                  <tr>
                    <th className="px-6 py-3 font-medium">List</th>
                    <th className="px-3 py-3 font-medium">Year</th>
                    <th className="px-3 py-3 font-medium">Level</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 text-right font-medium">Dates</th>
                    <th className="px-6 py-3 text-right font-medium">Schools using it</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((t) => (
                    <tr key={t.id}>
                      <td className="px-6 py-3">
                        <Link
                          to="/holiday-templates/$templateId"
                          params={{ templateId: t.id }}
                          className="font-semibold hover:underline"
                        >
                          {t.name}
                        </Link>
                        {t.reference && <p className="text-muted-foreground">Ref {t.reference}</p>}
                      </td>
                      <td className="px-3 py-3 tabular-nums">{t.year}</td>
                      <td className="px-3 py-3">{levelLabel(t.level)}</td>
                      <td className="px-3 py-3">
                        <StatusBadge tone={t.status === "published" ? "success" : "neutral"}>
                          {t.status === "published" ? "Published" : "Draft"}
                        </StatusBadge>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{t.item_count}</td>
                      <td className="px-6 py-3 text-right tabular-nums">{t.schools ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </QueryState>
      {dialogs.dialog?.kind === "new" && <TemplateDialog key={dialogs.session} {...dialogs.shared} />}
    </Page>
  );
}
