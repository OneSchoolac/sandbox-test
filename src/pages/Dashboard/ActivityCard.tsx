import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { useDashboardSummary } from "@/api/hooks/useSchool";
export function ActivityCard() {
  const query = useDashboardSummary(true);
  return <Card><CardHeader><CardTitle>Recent recorded activity</CardTitle></CardHeader><CardContent><QueryState query={query} label="activity"><ul className="space-y-3">{query.data?.recent_activity.map((row, i) => <li className="flex justify-between gap-3 text-sm" key={i}><span>{row.action} {row.entity_type ? `· ${row.entity_type}` : ""}</span><time>{new Date(row.at).toLocaleString()}</time></li>)}</ul>{!query.data?.recent_activity.length && <p className="text-muted-foreground">No activity has been recorded yet.</p>}</QueryState></CardContent></Card>;
}
