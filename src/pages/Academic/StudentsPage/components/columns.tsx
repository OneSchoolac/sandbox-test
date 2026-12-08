import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { initialsOf, toneFor } from "@/lib/identity";
import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { fullName } from "../../shared/school";
import { StudentActionsMenu } from "../../shared/students/StudentActionsMenu";
import type { StudentDialog } from "../../shared/students/StudentDialogs";
import type { RosterRow } from "../useStudentRoster";
import { sectionLabel } from "@/utils/sections";

type ColumnOptions = {
  openDialog: (dialog: StudentDialog) => void;
  canManage: boolean;
  canAddNote: boolean;
  /** Show the Class column (the list spans several classes). */
  showClass: boolean;
  /** Show when the student left (alumni and transferred tabs). */
  showLeft: boolean;
};

// Guardian and Half-Yearly GPA columns (A02.00) wait for the API: lists leave
// guardian contacts out by design, and GPA is not modelled yet (ARD 0004 §3, §5).
export const getStudentColumns = ({
  openDialog,
  canManage,
  canAddNote,
  showClass,
  showLeft,
}: ColumnOptions): ColumnDef<RosterRow>[] => [
  {
    id: "name",
    header: "Student",
    cell: ({ row }) => {
      const { student, photo_url } = row.original;
      const name = fullName(student);
      return (
        <div className="flex min-w-52 items-center gap-3">
          {photo_url ? (
            <img
              src={photo_url}
              alt=""
              className="size-9 shrink-0 rounded-full object-cover"
            />
          ) : (
            <InitialsAvatar
              initials={initialsOf(name)}
              tone={toneFor(student.id)}
            />
          )}
          <div className="min-w-0">
            <Link
              to="/students/$studentId"
              params={{ studentId: student.id }}
              search={{ tab: undefined }}
              className="hover:text-ring focus-visible:ring-ring/50 block truncate rounded-sm font-semibold outline-none hover:underline focus-visible:ring-[3px]"
            >
              {name}
            </Link>
            <p className="text-muted-foreground text-xs">
              {student.admission_number ?? "No ID yet"}
            </p>
          </div>
        </div>
      );
    },
  },
  ...(showClass
    ? [
        {
          id: "class",
          header: "Class",
          cell: ({ row }) => (
            <span className="whitespace-nowrap">
              {row.original.className ?? "—"}
            </span>
          ),
        } satisfies ColumnDef<RosterRow>,
      ]
    : []),
  {
    id: "roll",
    header: "Roll",
    cell: ({ row }) => (
      <span className="font-medium tabular-nums">
        {row.original.enrollment?.roll_number ?? "—"}
      </span>
    ),
  },
  {
    id: "section",
    header: "Section",
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {sectionLabel(row.original.sectionName) ?? "—"}
      </span>
    ),
  },
  {
    id: "group",
    header: "Group",
    cell: ({ row }) => row.original.enrollment?.group_name || "—",
  },
  ...(showLeft
    ? [
        {
          id: "left",
          header: "Left on",
          cell: ({ row }) => {
            const ended = row.original.enrollment?.ended_on;
            return (
              <span className="whitespace-nowrap tabular-nums">
                {ended ? format(parseISO(ended), "d MMM yyyy") : "—"}
              </span>
            );
          },
        } satisfies ColumnDef<RosterRow>,
      ]
    : []),
  {
    id: "account",
    header: "Account",
    cell: ({ row }) =>
      row.original.student.account_membership_id ? (
        <StatusBadge tone="success">Created</StatusBadge>
      ) : (
        <StatusBadge>Not created</StatusBadge>
      ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) =>
      canManage && (
        <div className="flex justify-end">
          <StudentActionsMenu row={row.original} openDialog={openDialog} canAddNote={canAddNote} />
        </div>
      ),
  },
];
