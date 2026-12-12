import type {
  AdmissionStatus,
  Application,
} from "@/api/services/admissionsService";
import Checkbox from "@/components/common/Checkbox";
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

export const getApplicationColumns = (
  statuses: AdmissionStatus[],
  selectable: boolean
): ColumnDef<Application>[] => {
  const label = (code: string) =>
    statuses.find((status) => status.code === code)?.label ?? code;
  return [
    ...(selectable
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
        <div className="flex min-w-32 flex-col">
          <Link
            to="/applications/applications/$id"
            params={{ id: row.original.id }}
            className="hover:text-ring font-mono font-semibold hover:underline"
          >
            {row.original.application_number}
          </Link>
          <span className="text-muted-foreground text-xs">
            {formatDhaka(row.original.submitted_at, false)}
          </span>
        </div>
      ),
    },
    {
      id: "applicant",
      header: "Applicant",
      cell: ({ row }) => {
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
          <a href={`tel:${mobile}`} className="tabular-nums hover:underline">
            {mobile}
          </a>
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
        ) : (
          <span className="text-muted-foreground text-sm">Unpaid</span>
        ),
    },
  ];
};
