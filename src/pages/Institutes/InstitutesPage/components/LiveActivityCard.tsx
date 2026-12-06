import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { IconArrowRight } from "@tabler/icons-react";
import { useActivity, useInstituteKpis } from "@/api/hooks/usePlatform";
import { QueryState } from "@/components/QueryState";

const numberFormatter = new Intl.NumberFormat("en-US");

export function LiveActivityCard() {
  const activity = useActivity();
  const kpis = useInstituteKpis();
  const items = activity.data ?? [];
  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Live activity</CardTitle>
        <CardDescription>
          Logins and actions across all institutes
        </CardDescription>
        <CardAction>
          <StatusBadge tone="success" dot>
            {numberFormatter.format(kpis.data?.online_now ?? 0)} online now
          </StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <QueryState query={activity} label="activity" loadingClassName="h-72">
        {items.length === 0 && (
          <p className="text-muted-foreground border-t py-6 text-center text-sm">
            No activity yet. Actions by Owners, Admins and teachers show up here.
          </p>
        )}
        <ul>
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 border-t py-4">
              <InitialsAvatar initials={item.initials} />
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="font-semibold">{item.name}</span>{" "}
                  <span className="text-muted-foreground">({item.role})</span>{" "}
                  {item.action}
                </p>
                <p className="text-muted-foreground truncate text-xs">
                  {[item.institute, item.device].filter(Boolean).join(" · ") ||
                    "OneSchool"}
                </p>
              </div>
              <p className="text-muted-foreground shrink-0 text-xs">
                {item.time}
              </p>
            </li>
          ))}
        </ul>
        </QueryState>
        {/* Login history screen not designed yet. */}
        <Button variant="link" className="h-auto px-0 font-semibold">
          Open full login history
          <IconArrowRight />
        </Button>
      </CardContent>
    </Card>
  );
}
