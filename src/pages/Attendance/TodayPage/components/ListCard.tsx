import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { formatCount } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import type { Tone } from "@/lib/tones";

type ListCardProps = {
  title: string;
  description: string;
  count: number;
  /** Badge tone when the list isn't empty. */
  tone: Tone;
  empty: string;
  children: React.ReactNode;
};

/** One Today list: heading with a count, the rows, or a calm empty line. */
export function ListCard({
  title,
  description,
  count,
  tone,
  empty,
  children,
}: ListCardProps) {
  const locale = useAppLocale();
  return (
    <Card className="gap-4 py-5 shadow-xs">
      <CardHeader className="gap-1 px-4 sm:px-5">
        <CardTitle className="flex items-center gap-2 text-base">
          {title}
          <StatusBadge tone={count ? tone : "neutral"}>
            {formatCount(count, locale)}
          </StatusBadge>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        {count === 0 ? (
          <p className="text-muted-foreground border-t px-4 pt-4 text-sm sm:px-5">
            {empty}
          </p>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}
