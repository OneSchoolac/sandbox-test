import { useTeacherPassRates } from "@/api/hooks/useSchool";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import ChartContainer from "@/components/common/Chart/ChartContainer";
import type { ChartConfig } from "@/components/common/Chart/type";
import { QueryState } from "@/components/QueryState";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";

const chartConfig = {
  rate: { label: "Pass rate", color: "var(--color-chart-2)" },
} satisfies ChartConfig;

// Figma A03.03 · "Results in their subjects": pass rate per published exam
// (marks at or above each paper's pass mark), GET /teachers/{id}/pass-rates.
export function PassRatesCard({ teacherId }: { teacherId: string }) {
  const passRates = useTeacherPassRates(teacherId, true);
  const data = useMemo(
    () =>
      (passRates.data?.items ?? [])
        .filter((exam) => exam.pass_rate !== null)
        .map((exam) => ({
          exam: exam.exam_name,
          rate: exam.pass_rate,
          entered: exam.entered,
        })),
    [passRates.data]
  );
  const latest = data.at(-1);

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Results in their subjects</CardTitle>
        <CardDescription>
          {latest
            ? `${latest.rate}% passed in ${latest.exam} (${latest.entered} papers)`
            : "Pass rate in each published exam"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={passRates} label="results" loadingClassName="h-56">
          {data.length ? (
            <ChartContainer config={chartConfig} className="aspect-auto h-56">
              <BarChart
                data={data}
                margin={{ top: 20, left: 0, right: 8 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} />
                <XAxis dataKey="exam" tickLine={false} axisLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                  unit="%"
                />
                <Bar
                  dataKey="rate"
                  fill="var(--color-rate)"
                  radius={[6, 6, 0, 0]}
                >
                  <LabelList
                    dataKey="rate"
                    position="top"
                    formatter={(value: number) => `${value}%`}
                    className="fill-muted-foreground"
                    fontSize={11}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          ) : (
            <p className="text-muted-foreground text-sm">
              No published results in their subjects yet.
            </p>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
