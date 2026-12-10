import {
  IconCalendarCheck,
  IconCalendarEvent,
  IconDots,
  IconCalendarRepeat,
  IconLock,
  IconPencil,
  IconStar,
} from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import { useMemo } from "react";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import DataTable from "@/components/DataTable";
import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import { StatusBadge } from "@/components/StatusBadge";
import { formatRange, yearStatusMeta } from "@/pages/Academic/shared/calendar/utils";

export type YearAction = "edit" | "publish" | "current" | "close" | "rollover";

type YearsTableProps = {
  years: ApiAcademicYear[];
  canManage: boolean;
  onAction: (action: YearAction, year: ApiAcademicYear) => void;
};

/** Every session with its calendar status (docs/prd/dashboard/10-academic-calendar.md §Screens 1). */
export function YearsTable({ years, canManage, onAction }: YearsTableProps) {
  const navigate = useNavigate();

  const columns = useMemo<ColumnDef<ApiAcademicYear>[]>(() => {
    const open = (year: ApiAcademicYear) =>
      navigate({ to: "/calendar/$yearId", params: { yearId: year.id } });
    return [
      {
        header: "Session",
        cell: ({ row: { original: year } }) => (
          <div className="flex items-center gap-2">
            <Button variant="link" className="text-foreground h-auto p-0 font-semibold" onClick={() => open(year)}>
              {year.name}
            </Button>
            {year.is_current && (
              <StatusBadge tone="brand" dot>
                Current
              </StatusBadge>
            )}
          </div>
        ),
      },
      {
        header: "Dates",
        cell: ({ row: { original: year } }) => (
          <span className="tabular-nums">{formatRange(year.starts_on, year.ends_on)}</span>
        ),
      },
      {
        header: "Status",
        cell: ({ row: { original: year } }) => (
          <StatusBadge tone={yearStatusMeta[year.status].tone}>
            {yearStatusMeta[year.status].label}
          </StatusBadge>
        ),
      },
      {
        id: "school_days",
        header: () => <div className="text-right">School days</div>,
        cell: ({ row: { original: year } }) => (
          <div className="text-right tabular-nums">
            {year.school_days}
            {year.status === "draft" && <span className="text-muted-foreground"> (est.)</span>}
          </div>
        ),
      },
      {
        header: "Revision",
        cell: ({ row: { original: year } }) =>
          year.revision === null ? (
            <span className="text-muted-foreground">–</span>
          ) : (
            <span className="tabular-nums">r{year.revision}</span>
          ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row: { original: year } }) => (
          <div className="text-right">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <IconDots />
                  <span className="sr-only">Actions for {year.name}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 p-1.5">
                <DropdownMenuItem className="py-2" onSelect={() => open(year)}>
                  <IconCalendarEvent />
                  Open calendar
                </DropdownMenuItem>
                {canManage && year.status !== "closed" && (
                  <DropdownMenuItem className="py-2" onSelect={() => onAction("edit", year)}>
                    <IconPencil />
                    Edit dates
                  </DropdownMenuItem>
                )}
                {canManage && year.status === "draft" && (
                  <DropdownMenuItem className="py-2" onSelect={() => onAction("publish", year)}>
                    <IconCalendarCheck />
                    Publish
                  </DropdownMenuItem>
                )}
                {canManage && year.status === "published" && !year.is_current && (
                  <DropdownMenuItem className="py-2" onSelect={() => onAction("current", year)}>
                    <IconStar />
                    Make current
                  </DropdownMenuItem>
                )}
                {canManage && year.status === "published" && !year.is_current && (
                  <DropdownMenuItem className="py-2" onSelect={() => onAction("close", year)}>
                    <IconLock />
                    Close year
                  </DropdownMenuItem>
                )}
                {canManage && year.status !== "draft" && (
                  <DropdownMenuItem className="py-2" onSelect={() => onAction("rollover", year)}>
                    <IconCalendarRepeat />
                    Roll over to next year
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ];
  }, [canManage, onAction, navigate]);

  const table = useReactTable({
    data: years,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <DataTable
      table={table}
      emptyMessage="No academic years yet. Create the first one."
      toolbar={
        <DataTableHeading
          title="Academic years"
          description="Families and teachers see published calendars only."
        />
      }
    />
  );
}
