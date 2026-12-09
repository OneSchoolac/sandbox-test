import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import {
  dashboardSettingsKeys,
  getPlatformDashboardSettings,
  isRefreshSeconds,
  putPlatformDashboardSettings,
  REFRESH_MAX,
  REFRESH_MIN,
} from "@/api/services/dashboardSettingsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";

/** Owner: the platform-wide live-dashboard refresh default (schools may override it). */
export function PlatformDashboardButton() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className="px-4"
        onClick={() => {
          setSession((n) => n + 1);
          setOpen(true);
        }}
      >
        <IconRefresh />
        Live dashboards
      </Button>
      {open && <PlatformDashboardDialog key={session} close={() => setOpen(false)} />}
    </>
  );
}

function PlatformDashboardDialog({ close }: { close: () => void }) {
  const queryClient = useQueryClient();
  const settings = useQuery({
    queryKey: dashboardSettingsKeys.platform,
    queryFn: getPlatformDashboardSettings,
  });
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? String(settings.data?.refresh_seconds ?? "");
  const number = Number(value);
  const valid = isRefreshSeconds(number);

  const save = useMutation({
    mutationFn: () => putPlatformDashboardSettings({ refresh_seconds: number }),
    onSuccess: (out) => {
      queryClient.setQueryData(dashboardSettingsKeys.platform, out);
      // Schools without an override follow the new default.
      void queryClient.invalidateQueries({ queryKey: ["platform", "institute"] });
      toast.success(`Live dashboards now refresh every ${out.refresh_seconds} seconds by default`);
      close();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <DialogShell
      open
      onOpenChange={(next) => {
        if (!next && !save.isPending) close();
      }}
      icon={IconRefresh}
      size="sm"
      title="Live dashboards"
      description="Default refresh for every school. A school can have its own value on its Features tab."
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && draft !== null) save.mutate();
      }}
      footer={
        <>
          <Button type="button" variant="outline" onClick={close} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid || draft === null || save.isPending}>
            {save.isPending ? "Saving…" : "Save default"}
          </Button>
        </>
      }
    >
      <QueryState query={settings} label="platform settings" loadingClassName="h-16">
        <div className="grid gap-1.5">
          <Label htmlFor="platform-refresh-seconds">Refresh every (seconds)</Label>
          <Input
            id="platform-refresh-seconds"
            type="number"
            min={REFRESH_MIN}
            max={REFRESH_MAX}
            className="w-28"
            aria-invalid={!valid}
            value={value}
            onChange={(e) => setDraft(e.target.value)}
          />
          <p className={valid ? "text-muted-foreground text-xs" : "text-destructive text-xs"}>
            A whole number from {REFRESH_MIN} to {REFRESH_MAX}. Updates also pause when a page is
            hidden or nobody uses it for 5 minutes.
          </p>
        </div>
      </QueryState>
    </DialogShell>
  );
}
