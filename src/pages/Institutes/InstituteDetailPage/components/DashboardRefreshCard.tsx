import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import {
  dashboardSettingsKeys,
  getInstituteDashboardSettings,
  isRefreshSeconds,
  putInstituteDashboardSettings,
  REFRESH_MAX,
  REFRESH_MIN,
} from "@/api/services/dashboardSettingsService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import type { Institute } from "../../InstitutesPage/type";

/** Owner: how often this school's live dashboards (teacher's My Today) refresh. */
export function DashboardRefreshCard({ institute }: { institute: Institute }) {
  const queryClient = useQueryClient();
  const key = dashboardSettingsKeys.institute(institute.id);
  const settings = useQuery({ queryKey: key, queryFn: () => getInstituteDashboardSettings(institute.id) });
  const [draft, setDraft] = useState<string | null>(null);
  const data = settings.data;
  const value = draft ?? String(data?.effective_seconds ?? "");
  const number = Number(value);
  const valid = isRefreshSeconds(number);

  const save = useMutation({
    mutationFn: (seconds: number | null) =>
      putInstituteDashboardSettings(institute.id, { refresh_seconds: seconds }),
    onSuccess: (out) => {
      queryClient.setQueryData(key, out);
      setDraft(null);
      toast.success(
        out.source === "institute"
          ? `${institute.name}: dashboards refresh every ${out.effective_seconds} seconds`
          : `${institute.name} now follows the platform default (${out.effective_seconds} seconds)`
      );
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">Live dashboards</CardTitle>
        <CardDescription>
          How often a teacher's “Today” panel checks for changes while it is open. Longer saves
          mobile data; updates pause anyway when nobody is using the page.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <QueryState query={settings} label="dashboard settings" loadingClassName="h-16">
          {data && (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (valid) save.mutate(number);
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="owner-refresh-seconds">Refresh every (seconds)</Label>
                <Input
                  id="owner-refresh-seconds"
                  type="number"
                  min={REFRESH_MIN}
                  max={REFRESH_MAX}
                  className="w-28"
                  aria-invalid={!valid}
                  value={value}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </div>
              <Button type="submit" variant="outline" disabled={!valid || draft === null || save.isPending}>
                {save.isPending ? "Saving…" : "Save"}
              </Button>
              {data.source === "institute" && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={save.isPending}
                  onClick={() => save.mutate(null)}
                >
                  Use platform default ({data.platform_default}s)
                </Button>
              )}
              <StatusBadge tone={data.source === "institute" ? "purple" : "neutral"} className="mb-2">
                {data.source === "institute" ? "School override" : "Platform default"}
              </StatusBadge>
              {!valid && (
                <p className="text-destructive w-full text-xs">
                  Use a whole number from {REFRESH_MIN} to {REFRESH_MAX}.
                </p>
              )}
            </form>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
