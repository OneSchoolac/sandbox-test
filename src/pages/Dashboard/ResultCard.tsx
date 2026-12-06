import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { useInsights } from "./useInsights";
export function ResultCard() {
  const query = useInsights();
  const result = query.data?.result;
  return <Card><CardHeader><CardTitle>{result?.name ?? "Latest published results"}</CardTitle></CardHeader><CardContent><QueryState query={query} label="results">
    {!result ? <p className="text-muted-foreground">No results have been published.</p> : <><p className="mb-4 text-sm text-muted-foreground">Subject outcomes among entered marks. Absent and exempt entries are excluded from pass rates.</p>{result.subjects.map(s => <div key={s.name} className="mb-3 flex justify-between gap-3 text-sm"><span>{s.name}</span><span>{s.entered ? `${Math.round(s.passed * 100 / s.entered)}% passed` : "No entered marks"} · {s.absent} absent</span></div>)}{!result.subjects.length && <p>No recorded marks.</p>}</>}
  </QueryState></CardContent></Card>;
}
