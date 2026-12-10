import { IconBrandGoogle, IconCalendarShare, IconCopy, IconLink, IconLinkOff, IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { useCalendarFeed, useCreateCalendarFeed, useDeleteCalendarFeed } from "@/api/hooks/useCalendar";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { formatDay } from "@/lib/dates";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";

type CalendarFeedDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const webcal = (url: string) => url.replace(/^https?:\/\//, "webcal://");
const google = (url: string) => `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal(url))}`;

/**
 * Subscribe to the School calendar from Google Calendar, an iPhone or Outlook
 * (ICS, phase 3). The private link shows what this person sees in OneSchool and
 * updates by itself. It is shown once; a new link replaces the old one.
 */
export function CalendarFeedDialog({ open, onOpenChange }: CalendarFeedDialogProps) {
  const status = useCalendarFeed(open);
  const [url, setUrl] = useState<string>();
  const create = useCreateCalendarFeed({ onSuccess: (out) => setUrl(out.url) });
  const remove = useDeleteCalendarFeed({ onSuccess: () => setUrl(undefined) });
  const active = status.data?.active;

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Select the link and copy it yourself.");
    }
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconCalendarShare}
      title="Add to your calendar app"
      description="School holidays, closures and exams appear in Google Calendar, your phone or Outlook, and update by themselves."
      footer={
        <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      }
    >
      <QueryState query={status} label="your calendar link" loadingClassName="h-32">
        <div className="grid gap-5 text-sm">
          {url ? (
            <>
              <div className="grid gap-2">
                <label htmlFor="feed-url" className="font-semibold">
                  Your private link
                </label>
                <div className="flex gap-2">
                  <Input id="feed-url" readOnly value={url} className="h-11 font-mono text-xs" onFocus={(e) => e.target.select()} />
                  <Button variant="outline" size="lg" onClick={copy}>
                    <IconCopy />
                    Copy
                  </Button>
                </div>
                <p className={cn("rounded-md px-3 py-2 text-xs", toneSurfaceClass.warning)}>
                  Keep it to yourself: anyone with the link sees your school calendar. It's shown only now; if you lose
                  it, get a new one.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={google(url)} target="_blank" rel="noreferrer">
                    <IconBrandGoogle />
                    Add to Google Calendar
                  </a>
                </Button>
                <Button asChild variant="outline">
                  <a href={webcal(url)}>
                    <IconLink />
                    Open in calendar app
                  </a>
                </Button>
              </div>
              <ul className="text-muted-foreground list-disc space-y-1 pl-5">
                <li>
                  <span className="text-foreground font-medium">iPhone:</span> Settings › Calendar › Accounts › Add
                  Account › Other › Add Subscribed Calendar, then paste the link.
                </li>
                <li>
                  <span className="text-foreground font-medium">Outlook:</span> Add calendar › Subscribe from web, then
                  paste the link.
                </li>
                <li>Calendar apps check for changes every few hours.</li>
              </ul>
            </>
          ) : active ? (
            <p>
              Your calendar link is on
              {status.data?.created_at && ` since ${formatDay(status.data.created_at.slice(0, 10))}`}
              {status.data?.last_used_at
                ? `; a calendar app last checked it on ${formatDay(status.data.last_used_at.slice(0, 10))}.`
                : "; no calendar app has used it yet."}{" "}
              For a fresh copy of the link, get a new one: the old link stops working.
            </p>
          ) : (
            <p>
              Create a private link and add it to your calendar app once. It shows the same dates you see here, for
              the next eleven months.
            </p>
          )}

          <div className="flex flex-wrap gap-2 border-t pt-4">
            <Button disabled={create.isPending} onClick={() => create.mutate()}>
              {active ? <IconRefresh /> : <IconLink />}
              {create.isPending ? "Creating…" : active ? "Get a new link" : "Create my link"}
            </Button>
            {active && (
              <Button variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate()}>
                <IconLinkOff />
                Turn off
              </Button>
            )}
          </div>
        </div>
      </QueryState>
    </DialogShell>
  );
}
