import type { ApiTeacherRow } from "@/api/services/schoolService";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { initialsOf, toneFor } from "@/lib/identity";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { format, isToday, isYesterday, parseISO } from "date-fns";
import { EntryBar } from "../../shared/EntryBar";
import { TeacherActionsMenu } from "../../shared/teachers/TeacherActionsMenu";
import type { TeacherDialog } from "../../shared/teachers/TeacherDialogs";
import { designationTone } from "../../shared/utils";
import type { Designation } from "../../shared/utils";

const lastLogin = (iso: string | null | undefined) => {
  if (!iso) return "Never";
  const at = parseISO(iso);
  if (isToday(at)) return `Today, ${format(at, "HH:mm")}`;
  if (isYesterday(at)) return "Yesterday";
  return format(at, "d MMM");
};

type ColumnOptions = {
  openDialog: (dialog: TeacherDialog) => void;
  canManage: boolean;
  departmentName: (id: string) => string | undefined;
  /** "Class 9 A · Science" per teacher profile id. */
  classTeacherOf: Map<string, string>;
  /** Marks-entry column; off when the viewer can't read marks. */
  showEntry: boolean;
};

export const getTeacherColumns = ({
  openDialog,
  canManage,
  departmentName,
  classTeacherOf,
  showEntry,
}: ColumnOptions): ColumnDef<ApiTeacherRow>[] => [
  {
    accessorKey: "name",
    header: "Teacher",
    cell: ({ row }) => (
      <div className="flex min-w-52 items-center gap-3">
        <InitialsAvatar
          initials={initialsOf(row.original.name.replace(/^Dr\.\s*/, ""))}
          tone={toneFor(row.original.id)}
        />
        <div className="min-w-0">
          <Link
            to="/teachers/$teacherId"
            params={{ teacherId: row.original.id }}
            className="hover:text-ring focus-visible:ring-ring/50 block truncate rounded-sm font-semibold outline-none hover:underline focus-visible:ring-[3px]"
          >
            {row.original.name}
          </Link>
          <p className="text-muted-foreground text-xs">
            {row.original.employee_number}
          </p>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "designation",
    header: "Designation",
    cell: ({ row }) =>
      row.original.designation ? (
        <StatusBadge
          tone={
            designationTone[row.original.designation as Designation] ??
            "neutral"
          }
          className="whitespace-nowrap"
        >
          {row.original.designation}
        </StatusBadge>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    id: "department",
    header: "Department",
    cell: ({ row }) => {
      const [first, ...rest] = row.original.department_ids;
      return (
        <span className="whitespace-nowrap">
          {(first && departmentName(first)) ?? "—"}
          {rest.length > 0 && (
            <span className="text-muted-foreground"> +{rest.length}</span>
          )}
        </span>
      );
    },
  },
  {
    id: "classTeacher",
    header: "Class teacher of",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {classTeacherOf.get(row.original.id) ?? (
          <span className="text-muted-foreground">—</span>
        )}
      </span>
    ),
  },
  {
    id: "subjects",
    header: () => <div className="text-center">Subjects</div>,
    cell: ({ row }) => (
      <div
        className="text-center font-semibold tabular-nums"
        title={`${row.original.assignment_count} class-subject assignments this year`}
      >
        {row.original.subject_count}
      </div>
    ),
  },
  ...(showEntry
    ? [
        {
          id: "entry",
          header: "Marks entry",
          cell: ({ row }) => {
            const entry = row.original.marks_entry;
            return entry === null ? (
              <span className="text-muted-foreground">No open entry</span>
            ) : (
              <EntryBar
                value={entry.percent}
                label={`${row.original.name}: marks entry`}
                className="w-40"
              />
            );
          },
        } satisfies ColumnDef<ApiTeacherRow>,
      ]
    : []),
  {
    id: "lastLogin",
    header: "Last login",
    cell: ({ row }) => (
      <span className="text-muted-foreground whitespace-nowrap">
        {row.original.account
          ? lastLogin(row.original.account.last_login_at)
          : "No login"}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) =>
      canManage && (
        <div className="flex justify-end">
          <TeacherActionsMenu teacher={row.original} openDialog={openDialog} />
        </div>
      ),
  },
];
