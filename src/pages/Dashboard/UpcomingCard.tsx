import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { useInsights } from "./useInsights";
export function UpcomingCard() {
  const query = useInsights();
  return <Card><CardHeader><CardTitle>Exams in the next 30 days</CardTitle></CardHeader><CardContent><QueryState query={query} label="upcoming exams"><ul className="space-y-4">{query.data?.upcoming.map(x => <li key={x.id}><p className="font-medium">{x.name}</p><time className="text-muted-foreground text-sm">{x.starts_on}</time></li>)}</ul>{!query.data?.upcoming.length && <p className="text-muted-foreground">No exams are scheduled in this period.</p>}</QueryState></CardContent></Card>;
}
