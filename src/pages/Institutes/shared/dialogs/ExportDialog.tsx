import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import RadioGroup from "@/components/common/RadioGroup";
import { DialogShell } from "@/components/DialogShell";
import { RadioField } from "@/components/RadioField";
import { IconDownload } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import { exportInstitutes } from "@/api/services/platformService";
import type { DialogStateProps, ExportFilters } from "./context";

// CSV only for now: Excel opens it, and Excel/PDF output would need new
// backend libraries (docs/adr/0001 §7).
type Format = "csv";

const formats: (ChoiceOption<Format> & { label: string; ext: string })[] = [
  {
    value: "csv",
    title: "CSV",
    label: "CSV",
    ext: "csv",
    description: "Opens in Excel, Google Sheets and other software",
  },
];

const columns = [
  { key: "name", label: "Institute name & EIIN", on: true },
  { key: "plan", label: "Plan", on: true },
  { key: "students", label: "Students", on: true },
  { key: "teachers", label: "Teachers & staff", on: true },
  { key: "renewal", label: "Renewal date", on: true },
  { key: "due", label: "Due amount", on: true },
  { key: "principal", label: "Principal & contact", on: false },
  { key: "online", label: "Online users", on: false },
];

// Figma 01.03 · Export institutes (CSV from GET /platform/institutes/export).
export function ExportDialog({
  visibleCount,
  totalCount,
  filters,
  open,
  onOpenChange,
}: DialogStateProps & {
  visibleCount: number;
  totalCount: number;
  filters: ExportFilters;
}) {
  const [format, setFormat] = useState<Format>("csv");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<"all" | "visible">("all");
  const [selected, setSelected] = useState(
    () =>
      new Set(columns.filter((column) => column.on).map((column) => column.key))
  );
  const current = formats.find((item) => item.value === format) ?? formats[0];

  const toggle = (key: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Export institutes"
      description="Download the institute list to share with your team or open in Excel."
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
            disabled={selected.size === 0 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await exportInstitutes({
                  ...(rows === "visible" ? filters : {}),
                  columns: [...selected],
                });
                toast.success(`institutes.${current.ext} downloaded`);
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
            value={format}
            onValueChange={setFormat}
            options={formats}
            className="grid-cols-1"
          />
        </div>
        <div className="grid gap-3">
          <span className="text-sm font-semibold">Rows</span>
          <RadioGroup
            value={rows}
            onValueChange={(value) => setRows(value as "all" | "visible")}
            className="gap-3"
          >
            <RadioField
              value="all"
              label={`All ${totalCount} institutes`}
            />
            <RadioField
              value="visible"
              label={`Only what’s on screen now (${visibleCount} institutes)`}
            />
          </RadioGroup>
        </div>
        <div className="grid gap-3">
          <span className="text-sm font-semibold">Columns</span>
          <div className="grid gap-3 sm:grid-cols-2">
            {columns.map((column) => (
              <CheckboxField
                key={column.key}
                checked={selected.has(column.key)}
                onCheckedChange={(on) => toggle(column.key, on)}
                label={column.label}
              />
            ))}
          </div>
        </div>
      </div>
    </DialogShell>
  );
}
