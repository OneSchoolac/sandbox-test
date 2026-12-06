import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { IconDownload } from "@tabler/icons-react";
import { useId, useState } from "react";
import { toast } from "react-toastify";
import { format } from "date-fns";
import { errorMessage } from "@/api/errors";
import {
  exportPayments,
  type PaymentStatus,
} from "@/api/services/platformService";

// CSV only for now (docs/adr/0001 §7); Excel opens it.
type Format = "csv";

const formats: (ChoiceOption<Format> & { label: string; ext: string })[] = [
  {
    value: "csv",
    title: "CSV",
    label: "CSV",
    ext: "csv",
    description: "Opens in Excel, Google Sheets and accounting software",
  },
];

const includeOptions = [
  { key: "paid", label: "Paid", on: true },
  { key: "verifying", label: "Waiting for verification", on: true },
  { key: "failed", label: "Failed", on: false },
] as const;

type ExportPaymentsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Figma 04.01 · Export payments (GET /platform/payments/export).
export function ExportPaymentsDialog({
  open,
  onOpenChange,
}: ExportPaymentsDialogProps) {
  const fromId = useId();
  const toId = useId();
  const today = format(new Date(), "yyyy-MM-dd");
  const [fileFormat, setFileFormat] = useState<Format>("csv");
  const [from, setFrom] = useState(`${today.slice(0, 4)}-01-01`);
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState(false);
  const [include, setInclude] = useState(
    () =>
      new Set<PaymentStatus>(
        includeOptions.filter((item) => item.on).map((item) => item.key)
      )
  );
  const current = formats.find((item) => item.value === fileFormat) ?? formats[0];
  const invalidRange = !from || !to || from > to;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Export payments"
      description="For your accountant or for audit."
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={include.size === 0 || invalidRange || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await exportPayments({
                  from,
                  to,
                  statuses: [...include] as PaymentStatus[],
                });
                toast.success(`payments-${from}-to-${to}.${current.ext} downloaded`);
                onOpenChange(false);
              } catch (err) {
                toast.error(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            <IconDownload />
            {busy ? "Preparing…" : `Export ${current.label}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <div className="grid gap-3">
          <span className="text-sm font-semibold">Format</span>
          <ChoiceCards
            aria-label="Format"
            value={fileFormat}
            onValueChange={setFileFormat}
            options={formats}
            className="grid-cols-1"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={fromId} className="font-semibold">
              From
            </Label>
            <Input
              id={fromId}
              type="date"
              value={from}
              max={to}
              onChange={(event) => setFrom(event.target.value)}
              className="h-11"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={toId} className="font-semibold">
              To
            </Label>
            <Input
              id={toId}
              type="date"
              value={to}
              min={from}
              onChange={(event) => setTo(event.target.value)}
              className="h-11"
            />
          </div>
          {invalidRange && (
            <p className="text-destructive text-xs sm:col-span-2">
              The start date must be on or before the end date.
            </p>
          )}
        </div>
        <div className="grid gap-3">
          <span className="text-sm font-semibold">Include</span>
          {includeOptions.map((item) => (
            <CheckboxField
              key={item.key}
              checked={include.has(item.key)}
              onCheckedChange={(on) =>
                setInclude((prev) => {
                  const next = new Set(prev);
                  if (on) next.add(item.key);
                  else next.delete(item.key);
                  return next;
                })
              }
              label={item.label}
            />
          ))}
        </div>
      </div>
    </DialogShell>
  );
}
