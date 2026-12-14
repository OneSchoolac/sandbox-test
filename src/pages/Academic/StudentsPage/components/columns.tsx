import { SortHeader } from "@/components/DataTable/SortHeader";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import type { SortDirection } from "@/lib/rollSort";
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
  /**
   * Extra column for the tab: when the student left (alumni, transferred, withdrawn),
   * the placement's session (next session, year-end pending) or the year-end
   * decision (awaiting class).
   */
  extra: StudentColumnExtra;
  /** Roll header sort state (the list is sorted on the server). */
  rollSort: { direction: SortDirection | false; onToggle: () => void };
};

export type StudentColumnExtra = "left" | "session" | "decision" | null;

const decisionLabel: Record<string, string> = {
  promoted: "Promoted",
  promoted_conditional: "Promoted on condition",
  repeated: "Kept back",
  graduated: "Graduated",
};

// Guardian and Half-Yearly GPA columns (A02.00) wait for the API: lists leave
// guardian contacts out by design, and GPA is not modelled yet (ARD 0004 §3, §5).
export const getStudentColumns = ({
  openDialog,
  canManage,
  canAddNote,
  showClass,
  extra,
  rollSort,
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
              {row.original.subjects_incomplete && (
                <>
                  {" · "}
                  <Link
                    to="/students/$studentId"
                    params={{ studentId: student.id }}
                    search={{ tab: "Subjects" }}
                    className="text-destructive font-medium hover:underline"
                  >
                    Subjects incomplete
                  </Link>
                </>
              )}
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
    header: () => (
      <SortHeader
        label="Roll"
        direction={rollSort.direction}
        onToggle={rollSort.onToggle}
      />
    ),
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
  ...(extra === "session"
    ? [
        {
          id: "session",
          header: "Session",
          cell: ({ row }) => (
            <span className="whitespace-nowrap tabular-nums">
              {row.original.yearName ?? "—"}
            </span>
          ),
        } satisfies ColumnDef<RosterRow>,
      ]
    : []),
  ...(extra === "decision"
    ? [
        {
          id: "decision",
          header: "Year end",
          cell: ({ row }) => {
            const outcome = row.original.enrollment?.outcome;
            return outcome ? (
              <StatusBadge
                tone={
                  outcome === "repeated"
                    ? "warning"
                    : outcome === "graduated"
                      ? "purple"
                      : "success"
                }
              >
                {decisionLabel[outcome] ?? outcome}
              </StatusBadge>
            ) : (
              <span className="text-muted-foreground whitespace-nowrap">
                Not decided
              </span>
            );
          },
        } satisfies ColumnDef<RosterRow>,
      ]
    : []),
  ...(extra === "left"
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
          <StudentActionsMenu
            row={row.original}
            openDialog={openDialog}
            canAddNote={canAddNote}
          />
        </div>
      ),
  },
];
