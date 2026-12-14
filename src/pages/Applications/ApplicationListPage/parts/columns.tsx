import type {
  AdmissionStatus,
  Application,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { CopyButton } from "@/components/CopyButton";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDhaka } from "@/utils/dhakaTime";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import {
  applicantName,
  applicantNameBn,
  guardianMobile,
  statusTone,
} from "../../shared/utils";

type ColumnOptions = {
  statuses: AdmissionStatus[];
  /** Checkbox column + "Mark paid" on unpaid rows (admissions:update). */
  writable: boolean;
  onMarkPaid: (application: Application) => void;
};

const dateCell = (value: string) => (
  <span className="whitespace-nowrap tabular-nums">{formatDhaka(value)}</span>
);

export const getApplicationColumns = ({
  statuses,
  writable,
  onMarkPaid,
}: ColumnOptions): ColumnDef<Application>[] => {
  const label = (code: string) =>
    statuses.find((status) => status.code === code)?.label ?? code;
  return [
    ...(writable
      ? [
          {
            id: "select",
            header: ({ table }) => (
              <Checkbox
                checked={
                  table.getIsAllPageRowsSelected() ||
                  (table.getIsSomePageRowsSelected() && "indeterminate")
                }
                onCheckedChange={(checked) =>
                  table.toggleAllPageRowsSelected(checked === true)
                }
                aria-label="Select all on this page"
              />
            ),
            cell: ({ row }) => (
              <Checkbox
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onCheckedChange={(checked) =>
                  row.toggleSelected(checked === true)
                }
                aria-label={`Select ${row.original.application_number}`}
              />
            ),
          } satisfies ColumnDef<Application>,
        ]
      : []),
    {
      id: "application",
      header: "Application",
      cell: ({ row }) => (
        <div className="flex min-w-32 items-center gap-0.5">
          <Link
            to="/applications/applications/$id"
            params={{ id: row.original.id }}
            className="hover:text-ring font-mono font-semibold hover:underline"
          >
            {row.original.application_number}
          </Link>
          <CopyButton
            value={row.original.application_number}
            label="Application no."
          />
        </div>
      ),
    },
    {
      id: "applicant",
      header: "Applicant",
      cell: ({ row }) => {
        const student = row.original.student;
        if (student)
          return (
            <div className="flex min-w-44 flex-col">
              <span className="font-semibold">{student.name}</span>
              <span className="text-muted-foreground text-xs">
                {[
                  student.admission_number,
                  `${student.from} → ${row.original.class_name ?? "?"}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </div>
          );
        const bn = applicantNameBn(row.original.responses);
        return (
          <div className="flex min-w-44 flex-col">
            <span className="font-semibold">
              {applicantName(row.original.responses)}
            </span>
            <span className="text-muted-foreground text-xs">
              {[bn, row.original.class_name].filter(Boolean).join(" · ") ||
                row.original.form_title}
            </span>
          </div>
        );
      },
    },
    {
      id: "guardian",
      header: "Guardian mobile",
      cell: ({ row }) => {
        const mobile = guardianMobile(row.original.responses);
        return mobile ? (
          <div className="flex items-center gap-0.5">
            <a
              href={`tel:${mobile}`}
              className="whitespace-nowrap tabular-nums hover:underline"
            >
              {mobile}
            </a>
            <CopyButton value={mobile} label="Mobile no." />
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        );
      },
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <div className="flex min-w-40 flex-col items-start gap-1">
          <StatusBadge tone={statusTone(row.original.status)} dot>
            {label(row.original.status)}
          </StatusBadge>
          {(row.original.scheduled_at || row.original.venue) && (
            <span className="text-muted-foreground text-xs">
              {[
                row.original.scheduled_at &&
                  formatDhaka(row.original.scheduled_at),
                row.original.venue,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </div>
      ),
    },
    {
      id: "fee",
      header: "Fee",
      cell: ({ row }) =>
        row.original.fee_paid ? (
          <StatusBadge tone="success">Paid</StatusBadge>
        ) : writable && row.original.status !== "converted" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onMarkPaid(row.original)}
          >
            Mark paid
          </Button>
        ) : (
          <span className="text-muted-foreground text-sm">Unpaid</span>
        ),
    },
    {
      id: "submitted_at",
      accessorKey: "submitted_at",
      header: "Submitted",
      enableSorting: true,
      sortDescFirst: true,
      cell: ({ row }) => dateCell(row.original.submitted_at),
    },
    {
      id: "updated_at",
      accessorKey: "updated_at",
      header: "Last update",
      enableSorting: true,
      sortDescFirst: true,
      cell: ({ row }) => dateCell(row.original.updated_at),
    },
  ];
};
