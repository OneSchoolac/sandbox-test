import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import ChartContainer from "@/components/common/Chart/ChartContainer";
import type { ChartConfig } from "@/components/common/Chart/type";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from "recharts";
import { usePaymentsSummary } from "@/api/hooks/usePlatform";
import type { MonthlyCollection } from "../type";

const chartConfig = {
  lakh: { label: "Collected (lakh ৳)", color: "var(--color-ring)" },
} satisfies ChartConfig;

export function CollectionsCard() {
  const monthly = usePaymentsSummary().data?.monthly;
  const collections = useMemo<MonthlyCollection[]>(
    () =>
      (monthly ?? []).map((item) => ({
        month: item.month,
        label: item.label,
        lakh: Math.round(item.amount / 10_000) / 10,
        payments: item.payments,
      })),
    [monthly]
  );
  // -1 = the latest month, whatever the data length turns out to be.
  const [picked, setPicked] = useState(-1);
  const selected = picked < 0 ? collections.length - 1 : picked;
  const setSelected = setPicked;
  const month = collections[selected] ?? {
    month: "",
    label: "No data yet",
    lakh: 0,
    payments: 0,
  };
  const summary = `${month.label}: ৳${month.lakh} lakh from ${month.payments} payments`;

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Collections</CardTitle>
        <CardDescription>
          Last 12 months, in lakh taka · click a bar for details
        </CardDescription>
        {/* Beside the title on wider cards; its own line on phones. */}
        <CardAction className="text-muted-foreground hidden text-right text-xs sm:block">
          {summary}
        </CardAction>
        <p className="text-muted-foreground text-xs sm:hidden">{summary}</p>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-72">
          <BarChart
            data={collections}
            margin={{ top: 20, left: 0, right: 0 }}
            accessibilityLayer
          >
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} />
            <YAxis
              domain={[0, 25]}
              ticks={[0, 5, 10, 15, 20, 25]}
              tickLine={false}
              axisLine={false}
              width={24}
            />
            <Bar
              dataKey="lakh"
              radius={[4, 4, 0, 0]}
              className="cursor-pointer"
              onClick={(_, index) => setSelected(index)}
            >
              {collections.map((item, index) => (
                <Cell
                  key={item.month}
                  fill="var(--color-lakh)"
                  fillOpacity={index === selected ? 1 : 0.3}
                />
              ))}
              <LabelList
                dataKey="lakh"
                position="top"
                className="fill-muted-foreground"
                fontSize={11}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
