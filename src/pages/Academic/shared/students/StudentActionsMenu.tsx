import type { ApiStudentRow } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import {
  IconArrowBackUp,
  IconDots,
  IconMessage,
  IconPencil,
  IconSchool,
  IconTransfer,
  IconUser,
} from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { fullName } from "../school";
import type { StudentDialog } from "./StudentDialogs";

type StudentActionsMenuProps = {
  row: ApiStudentRow;
  openDialog: (dialog: StudentDialog) => void;
  canAddNote: boolean;
};

// Figma A02.01 · Row "⋯" → student actions. Account actions (reset password,
// disable) need the login's status, so they live on the profile's Accounts card.
export function StudentActionsMenu({
  row,
  openDialog,
  canAddNote,
}: StudentActionsMenuProps) {
  const navigate = useNavigate();
  const { student, enrollment } = row;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <IconDots />
          <span className="sr-only">More actions for {fullName(student)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-58 p-1.5">
        <DropdownMenuItem
          className="py-2"
          onSelect={() =>
            navigate({
              to: "/students/$studentId",
              params: { studentId: student.id },
              search: { tab: "Notes" },
            })
          }
        >
          <IconUser />
          View profile
        </DropdownMenuItem>
        <DropdownMenuItem
          className="py-2"
          onSelect={() =>
            openDialog({ kind: "edit", student, photoUrl: row.photo_url })
          }
        >
          <IconPencil />
          Edit details
        </DropdownMenuItem>
        {canAddNote ? <DropdownMenuItem className="py-2" onSelect={() => navigate({ to: "/students/$studentId", params: { studentId: student.id }, search: { tab: "Notes" } })}>
          <IconMessage />
          Add a note
        </DropdownMenuItem> : null}
        {enrollment && <DropdownMenuSeparator />}
        {enrollment?.status === "enrolled" && (
          <>
            <DropdownMenuItem className="py-2" onSelect={() => openDialog({ kind: "roll", student, enrollment })}>
              <IconPencil />
              {enrollment.roll_number === null ? "Assign roll number" : "Edit roll number"}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="py-2"
              onSelect={() =>
                openDialog({
                  kind: "enrollment",
                  student,
                  enrollment,
                  action: "transferred",
                })
              }
            >
              <IconTransfer />
              Mark as transferred
            </DropdownMenuItem>
            <DropdownMenuItem
              className="py-2"
              onSelect={() =>
                openDialog({
                  kind: "enrollment",
                  student,
                  enrollment,
                  action: "completed",
                })
              }
            >
              <IconSchool />
              Mark as graduated
            </DropdownMenuItem>
          </>
        )}
        {enrollment && enrollment.status !== "enrolled" && (
          <DropdownMenuItem
            className="py-2"
            onSelect={() =>
              openDialog({
                kind: "enrollment",
                student,
                enrollment,
                action: "enrolled",
              })
            }
          >
            <IconArrowBackUp />
            Re-enroll
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
