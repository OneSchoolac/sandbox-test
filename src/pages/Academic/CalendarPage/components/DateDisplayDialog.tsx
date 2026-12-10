import { IconCalendarCog } from "@tabler/icons-react";
import { useState } from "react";
import { useSaveDateSettings } from "@/api/hooks/useCalendar";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import RadioGroup from "@/components/common/RadioGroup";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { RadioField } from "@/components/RadioField";
import {
  altDates,
  DATE_FORMAT_OPTIONS,
  formatDay,
  type DateFormatKey,
  type DateSettings,
} from "@/lib/dates";

type DateDisplayDialogProps = {
  settings: DateSettings;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const OFFSETS = [-2, -1, 0, 1, 2];
const SAMPLES = [
  { iso: "2026-12-16", label: "Victory Day" },
  { iso: "2027-02-21", label: "Shaheed Day" },
];

/**
 * How the whole school sees dates (D12): the format, and the Bangabda and Hijri
 * dates beside it. Saved for every member; date fields follow the format too.
 */
export function DateDisplayDialog({ settings, open, onOpenChange }: DateDisplayDialogProps) {
  const [values, setValues] = useState<DateSettings>(settings);
  const save = useSaveDateSettings({ onSuccess: () => onOpenChange(false) });
  const set = <K extends keyof DateSettings>(key: K, value: DateSettings[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconCalendarCog}
      title="Date display"
      description="How dates appear across OneSchool for everyone in your school, and in calendar notices."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="lg" disabled={save.isPending} onClick={() => save.mutate(values)}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-semibold">Date format</legend>
          <RadioGroup
            value={values.date_format}
            onValueChange={(v) => set("date_format", v as DateFormatKey)}
            className="grid gap-2 sm:grid-cols-3"
            aria-label="Date format"
          >
            {DATE_FORMAT_OPTIONS.map((o) => (
              <RadioField key={o.value} value={o.value} label={o.label} description={o.example} />
            ))}
          </RadioGroup>
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="mb-1 text-sm font-semibold">Show beside the English date</legend>
          <CheckboxField
            checked={values.show_bangla}
            onCheckedChange={(v) => set("show_bangla", v)}
            label="Bangla date (বঙ্গাব্দ)"
            description="Bangladesh's revised calendar: 1 Boishakh is 14 April."
          />
          <CheckboxField
            checked={values.show_hijri}
            onCheckedChange={(v) => set("show_hijri", v)}
            label="Hijri date (হিজরি)"
            description="Calculated dates can differ from local moon sighting by a day. Adjust below to match the Islamic Foundation."
          />
          {values.show_hijri && (
            <div className="grid max-w-xs gap-2 pl-7.5">
              <Label htmlFor="hijri-offset">Hijri adjustment</Label>
              <Select value={String(values.hijri_offset)} onValueChange={(v) => set("hijri_offset", Number(v))}>
                <SelectTrigger id="hijri-offset" className="h-11 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OFFSETS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n === 0 ? "As calculated" : `${n > 0 ? "+" : "−"}${Math.abs(n)} day${Math.abs(n) > 1 ? "s" : ""}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </fieldset>

        <div className="bg-muted/40 rounded-lg border p-4 text-sm">
          <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">Preview</p>
          <ul className="grid gap-1.5">
            {SAMPLES.map((s) => (
              <li key={s.iso}>
                <span className="font-medium">{s.label}:</span> {formatDay(s.iso, values.date_format)}
                {altDates(s.iso, values).map((alt) => (
                  <span key={alt} className="text-muted-foreground">
                    {" "}
                    · {alt}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DialogShell>
  );
}
