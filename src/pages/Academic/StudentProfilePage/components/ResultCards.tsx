import type { ApiResultRow } from "@/api/services/schoolService";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { formatDate } from "../../shared/utils";
import { sectionLabel } from "@/utils/sections";

type Exam = {
  id: string;
  name: string;
  publishedAt: string | null;
  section: string | null;
  rows: ApiResultRow[];
};

/** Result rows (newest exam first) grouped by exam. */
function byExam(rows: ApiResultRow[]): Exam[] {
  const exams: Exam[] = [];
  for (const row of rows) {
    let exam = exams.find((item) => item.id === row.exam_id);
    if (!exam) {
      exam = {
        id: row.exam_id,
        name: row.exam_name,
        publishedAt: row.published_at,
        section: sectionLabel(row.class_section_name),
        rows: [],
      };
      exams.push(exam);
    }
    exam.rows.push(row);
  }
  return exams;
}

type ResultsQuery = {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  refetch: () => unknown;
  data?: { items: ApiResultRow[] };
};

// Figma A02.04 "Results over time" + "Subject-wise", from published marks
// (GET /students/{id}/results). GPA, grade bands and class averages are not
// modelled in the API yet (ARD 0004 §5), so this shows raw marks and grades.
export function ResultsCard({ results }: { results: ResultsQuery }) {
  const exams = byExam(results.data?.items ?? []);
  const [latest, ...earlier] = exams;

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">
          {latest ? `Subject-wise · ${latest.name}` : "Results"}
        </CardTitle>
        <CardDescription>
          {latest
            ? `Published ${latest.publishedAt ? formatDate(latest.publishedAt.slice(0, 10)) : ""} ${latest.section ? ` · ${latest.section}` : ""}`
            : "Published exam marks show here."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={results} label="results" loadingClassName="h-48">
          {latest ? (
            <div className="grid gap-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground border-b text-left text-xs font-semibold tracking-wide uppercase">
                    <th className="pb-2 font-semibold">Subject</th>
                    <th className="pb-2 text-right font-semibold">Marks</th>
                    <th className="pb-2 text-right font-semibold">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {latest.rows.map((row) => (
                    <tr key={row.subject_id}>
                      <td className="py-2.5">
                        <span className="text-muted-foreground mr-2 font-mono text-xs">{row.subject_code}</span>
                        {row.subject_name}
                      </td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        {row.marks_obtained ?? "—"}
                      </td>
                      <td className="py-2.5 text-right">{row.grade ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {earlier.length > 0 && (
                <div className="grid gap-2">
                  <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                    Earlier exams
                  </p>
                  <ul className="divide-y rounded-lg border text-sm">
                    {earlier.map((exam) => (
                      <li key={exam.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                        <span className="font-medium">{exam.name}</span>
                        <span className="text-muted-foreground">
                          {exam.rows.length} subjects
                          {exam.section && ` · ${exam.section}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground bg-muted/40 rounded-lg px-4 py-10 text-center text-sm">
              No published results yet. They show here once an exam is published.
            </p>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
