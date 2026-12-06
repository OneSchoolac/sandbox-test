import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { ProgressBar } from "@/components/ProgressBar";
import { useFeatureUsage } from "@/api/hooks/usePlatform";
import { QueryState } from "@/components/QueryState";

export function FeatureUsageCard() {
  const usage = useFeatureUsage();
  return (
    <Card className="gap-5 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Feature usage</CardTitle>
        <CardDescription>
          Share of active institutes with each feature switched on
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <QueryState query={usage} label="feature usage" loadingClassName="h-64">
        {(usage.data ?? []).map((item) => (
          <div key={item.feature} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{item.feature}</span>
              <span className="text-muted-foreground whitespace-nowrap">
                <span className="text-foreground font-semibold">
                  {item.percent}%
                </span>{" "}
                · {item.institutes} institutes
              </span>
            </div>
            <ProgressBar value={item.percent} label={item.feature} />
          </div>
        ))}
        </QueryState>
      </CardContent>
    </Card>
  );
}
