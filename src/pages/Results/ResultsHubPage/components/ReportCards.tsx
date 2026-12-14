import type {
  Tabulation,
  TabulationRow,
} from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { Marksheet } from "@/components/Marksheet";
import { marksheetFromTabulation } from "@/components/Marksheet/utils";
import { IconPrinter } from "@tabler/icons-react";

type Context = { exam: string; className: string; school?: string };

/**
 * Report cards on paper, one A4 portrait page per student (PRD 08 decision
 * 6), in the sheet's section-then-roll order. Hidden on screen; browser print until real PDFs replace it (v1 backlog).
 */
export function ReportCardsPrint({
  sheet,
  rows,
  context,
}: {
  sheet: Tabulation;
  rows: TabulationRow[];
  context: Context;
}) {
  return (
    <div data-print-root data-print-portrait className="hidden print:block">
      {rows.map((row) => (
        <Marksheet
          key={row.student_id}
          data={marksheetFromTabulation(row, sheet, context)}
          signatures
          className="break-after-page p-2"
        />
      ))}
    </div>
  );
}

/** One student's report card on screen, with Print. */
export function ReportCardDialog({
  sheet,
  row,
  context,
  onClose,
}: {
  sheet: Tabulation;
  row: TabulationRow;
  context: Context;
  onClose: () => void;
}) {
  const data = marksheetFromTabulation(row, sheet, context);
  return (
    <DialogShell
      open
      onOpenChange={(next) => !next && onClose()}
      size="xl"
      title={row.name}
      description={`${context.exam} · ${context.className} ${row.class_section_name}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => window.print()}>
            <IconPrinter />
            Print
          </Button>
        </>
      }
    >
      <Marksheet data={data} />
      <div data-print-root data-print-portrait className="hidden print:block">
        <Marksheet data={data} signatures className="p-2" />
      </div>
    </DialogShell>
  );
}
