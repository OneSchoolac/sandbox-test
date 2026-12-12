import type { AdmissionStatus } from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { useState } from "react";
import { SCHEDULE_STATUSES, scheduleIso } from "./utils";

export type StatusChange = {
  status: string;
  scheduled_at: string | null;
  venue: string | null;
};

type StatusChangeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "3 applications" or an application number. */
  target: string;
  statuses: AdmissionStatus[];
  initialStatus?: string;
  pending?: boolean;
  onConfirm: (change: StatusChange) => void;
};

/**
 * Change the status of one or many applications (pilot D12/D13). Called for
 * test / parent meeting take an optional date, time and venue; the guardian
 * gets an SMS for test, meeting, accepted and rejected.
 */
export function StatusChangeDialog({
  open,
  onOpenChange,
  target,
  statuses,
  initialStatus = "",
  pending = false,
  onConfirm,
}: StatusChangeDialogProps) {
  const [status, setStatus] = useState(initialStatus);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const scheduled = SCHEDULE_STATUSES.includes(status);

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Change status"
      description={`For ${target}. The guardian gets an SMS when called for a test or meeting, accepted or rejected.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!status) return;
        onConfirm({
          status,
          scheduled_at: scheduled ? scheduleIso(date, time) : null,
          venue: scheduled ? venue.trim() || null : null,
        });
      }}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={!status || pending}>
            {pending ? "Saving…" : "Change status"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="status-change-status">New status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="status-change-status" className="w-full">
              <SelectValue placeholder="Choose a status" />
            </SelectTrigger>
            <SelectContent>
              {statuses
                .filter((item) => item.code !== "converted")
                .map((item) => (
                  <SelectItem key={item.code} value={item.code}>
                    {item.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>
        {scheduled && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="status-change-date">Date (optional)</Label>
              <Input
                id="status-change-date"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status-change-time">Time</Label>
              <Input
                id="status-change-time"
                type="time"
                value={time}
                disabled={!date}
                onChange={(event) => setTime(event.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="status-change-venue">Venue (optional)</Label>
              <Input
                id="status-change-venue"
                value={venue}
                maxLength={200}
                placeholder="e.g. Hall 2, main building"
                onChange={(event) => setVenue(event.target.value)}
              />
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
