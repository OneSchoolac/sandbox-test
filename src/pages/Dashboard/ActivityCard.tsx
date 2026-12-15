import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { useDashboardSummary } from "@/api/hooks/useSchool";
import { describeActivity } from "./activity";

export function ActivityCard() {
  const query = useDashboardSummary(true);
  const rows = query.data?.recent_activity ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        <QueryState query={query} label="activity">
          {rows.length ? (
            <ul className="divide-border divide-y">
              {rows.map((row, i) => {
                const item = describeActivity(row);
                return (
                  <li
                    key={`${row.at}-${i}`}
                    className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="font-medium">{item.title}</p>
                      {item.detail && (
                        <p className="text-muted-foreground truncate">
                          {item.detail}
                        </p>
                      )}
                    </div>
                    <time
                      dateTime={row.at}
                      title={item.exact}
                      className="text-muted-foreground shrink-0 text-xs"
                    >
                      {item.relative}
                    </time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground">
              No activity has been recorded yet.
            </p>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
