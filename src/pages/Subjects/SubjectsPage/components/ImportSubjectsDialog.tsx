import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { StatusBadge } from "@/components/StatusBadge";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconDownload, IconUpload } from "@tabler/icons-react";
import { useId, useState } from "react";
import { CSV_TEMPLATE, previewImport, type ImportRow } from "../csv";
import { levelLabels } from "../data";
import type { Subject, SubjectLevel } from "../type";

type ImportSubjectsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (subjects: Subject[]) => void;
};

const levelText = (level: string) =>
  levelLabels[level as SubjectLevel] ?? level;

function downloadTemplate() {
  const url = URL.createObjectURL(
    new Blob([CSV_TEMPLATE], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "subjects-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

// Figma 03.05 · "Import CSV" → choose file → preview → import new rows.
export function ImportSubjectsDialog({
  open,
  onOpenChange,
  onImport,
}: ImportSubjectsDialogProps) {
  const inputId = useId();
  const [fileName, setFileName] = useState<string>();
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [error, setError] = useState<string>();

  const fresh = rows.flatMap((row) =>
    row.status === "new" ? [row.subject] : []
  );
  const skipped = rows.length - fresh.length;

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    if (!/\.csv$/i.test(file.name)) {
      setError("Choose a .csv file");
      return;
    }
    const parsed = previewImport(await file.text());
    setFileName(file.name);
    setRows(parsed);
    if (parsed.length === 0) setError("No subject rows found in this file");
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Import subjects from CSV"
      description="Add many subjects at once. Rows with a code that already exists are skipped."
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
            disabled={fresh.length === 0}
            onClick={() => onImport(fresh)}
          >
            Import {fresh.length} subject{fresh.length === 1 ? "" : "s"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <label
          htmlFor={inputId}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void readFile(event.dataTransfer.files[0]);
          }}
          className={cn(
            "has-[:focus-visible]:ring-ring/50 flex cursor-pointer flex-col items-center gap-2 rounded-lg border border-dashed p-6 text-center has-[:focus-visible]:ring-[3px]",
            fileName && !error
              ? toneSurfaceClass.success
              : "border-ring/40 bg-ring/5"
          )}
        >
          <span className="bg-card text-ring flex size-10 items-center justify-center rounded-lg shadow-xs">
            <IconUpload className="size-5" />
          </span>
          <span className="font-semibold">
            {fileName ?? "Choose a CSV file"}
          </span>
          <span className="text-muted-foreground text-sm">
            {fileName && rows.length > 0
              ? `${rows.length} rows found · ${fresh.length} new, ${skipped} skipped · click to choose another file`
              : "Or drag it here. One subject per row."}
          </span>
          <input
            id={inputId}
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            onChange={(event) => void readFile(event.target.files?.[0])}
          />
        </label>
        {error && <p className="text-destructive text-sm">{error}</p>}

        {rows.length > 0 && (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b">
                <tr className="text-muted-foreground text-left text-xs font-semibold tracking-wide uppercase">
                  <th className="h-10 px-4">Code</th>
                  <th className="px-3">Name</th>
                  <th className="px-3">Level</th>
                  <th className="px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((row, index) => {
                  const data =
                    row.status === "new"
                      ? {
                          code: row.subject.code,
                          name: row.subject.name,
                          level: row.subject.level,
                        }
                      : row;
                  return (
                    <tr key={`${data.code}-${index}`}>
                      <td className="h-10 px-4 font-mono">
                        {data.code || "—"}
                      </td>
                      <td className="px-3">{data.name || "—"}</td>
                      <td className="text-muted-foreground px-3">
                        {levelText(data.level)}
                      </td>
                      <td className="px-4">
                        {row.status === "new" ? (
                          <StatusBadge tone="success">New</StatusBadge>
                        ) : (
                          <StatusBadge
                            tone={
                              row.status === "invalid" ? "danger" : "neutral"
                            }
                          >
                            {row.reason}
                          </StatusBadge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Button
          variant="link"
          className="text-ring h-auto justify-start p-0 font-semibold"
          onClick={downloadTemplate}
        >
          <IconDownload />
          Download the CSV template
        </Button>
      </div>
    </DialogShell>
  );
}
