import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import type { ApiDashboardSummary } from "@/api/services/schoolService";

export function AttentionCard({ summary }: { summary?: ApiDashboardSummary }) {
  const items = summary ? [
    summary.admission_applications.waiting_review > 0
      ? `${summary.admission_applications.waiting_review} applications waiting for review`
      : null,
    summary.marks_entry?.pending_subjects
      ? `${summary.marks_entry.pending_subjects} subjects need marks entry for ${summary.marks_entry.exam_name}`
      : null,
    summary.notices_expiring > 0
      ? `${summary.notices_expiring} notices expire today`
      : null,
  ].filter((item): item is string => item !== null) : [];
  return <Card className="shadow-xs">
    <CardHeader><CardTitle>Needs your attention</CardTitle><CardDescription>{summary ? `${items.length} current items` : "Loading current items"}</CardDescription></CardHeader>
    <CardContent>{items.length ? <ul className="space-y-2 text-sm">{items.map(item => <li key={item}>{item}</li>)}</ul> : <p className="text-muted-foreground text-sm">{summary ? "Nothing needs your attention right now." : "Loading…"}</p>}</CardContent>
  </Card>;
}
