import { useResultViews } from "@/api/hooks/useAssessments";
import Button from "@/components/common/Button";
import { FilterTabs } from "@/components/FilterTabs";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDate } from "@/pages/Academic/shared/utils";
import { useState } from "react";

type Filter = "all" | "failed";
const PAGE_SIZE = 20;

/** Who opened this class's results (PRD 08 R-S3): public page or portal, with which contact. */
export function CheckLog({
  examId,
  classLevelId,
  published,
}: {
  examId: string;
  classLevelId: string;
  published: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  // Failed tries name no student, so they can't be tied to a class: that tab shows the whole exam's.
  const query = useResultViews(
    examId,
    filter === "failed"
      ? { matched: false, page, page_size: PAGE_SIZE }
      : { class_level_id: classLevelId, page, page_size: PAGE_SIZE }
  );
  const data = query.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  return (
    <div className="grid gap-4 p-6">
      <div className="flex flex-wrap items-center gap-3">
        <FilterTabs
          value={filter}
          onValueChange={(next) => {
            setFilter(next);
            setPage(1);
          }}
          items={[
            { value: "all", label: "Checks" },
            { value: "failed", label: "Failed tries (whole exam)" },
          ]}
        />
        {data && filter === "all" && (
          <p className="text-muted-foreground text-sm md:ml-auto">
            <b className="text-foreground">{data.summary.checks}</b> checks ·{" "}
            <b className="text-foreground">{data.summary.students_checked}</b>{" "}
            students checked
          </p>
        )}
      </div>
      <QueryState query={query} label="check log" loadingClassName="h-48">
        {data && data.items.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border p-8 text-center text-sm">
            {!published
              ? "Nobody can check this class's result until it's published."
              : filter === "failed"
                ? "No failed tries."
                : "Nobody has checked this class's result yet."}
          </p>
        ) : (
          data && (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left text-xs">
                  <tr>
                    {[
                      "When",
                      "Student",
                      "Checked by",
                      "Where",
                      "Copy sent",
                      "IP",
                    ].map((label) => (
                      <th key={label} className="px-4 py-2.5 font-semibold">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((view) => (
                    <tr key={view.id} className="border-t">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {formatDate(view.created_at, "d MMM yyyy, h:mm a")}
                      </td>
                      <td className="px-4 py-2.5">
                        {view.student_name ?? (
                          <span className="text-muted-foreground">
                            No match
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {view.matched ? (
                          <>
                            {view.matched_as === "guardian"
                              ? (view.matched_name ?? "Guardian")
                              : "Student"}
                            <span className="text-muted-foreground block text-xs">
                              {view.credential_type === "login"
                                ? "Signed in"
                                : view.credential}
                            </span>
                          </>
                        ) : (
                          <StatusBadge tone="danger">
                            {view.credential ?? view.credential_type}
                          </StatusBadge>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {view.via === "portal" ? "Portal" : "Public page"}
                      </td>
                      <td className="px-4 py-2.5">
                        {view.sent_channels?.length ? (
                          view.sent_channels.join(", ")
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="text-muted-foreground px-4 py-2.5 tabular-nums">
                        {view.ip ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </QueryState>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <span className="text-muted-foreground">
            Page {page} of {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
