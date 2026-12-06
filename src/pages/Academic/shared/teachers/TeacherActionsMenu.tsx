import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import { updateTeacher, type ApiTeacher } from "@/api/services/schoolService";
import { sendResetLink } from "@/api/services/usersService";
import Button from "@/components/common/Button";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import DropdownMenuSeparator from "@/components/common/DropdownMenu/DropdownMenuSeparator";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import {
  IconBook2,
  IconChalkboard,
  IconDots,
  IconKey,
  IconLogin,
  IconPlaneDeparture,
  IconUser,
  IconUserCheck,
  IconUserMinus,
} from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import type { TeacherDialog } from "./TeacherDialogs";

type TeacherActionsMenuProps = {
  teacher: ApiTeacher;
  openDialog: (dialog: TeacherDialog) => void;
  /** On the profile the header already has Assign / Make class teacher. */
  onProfile?: boolean;
  triggerClassName?: string;
};

// Figma A03.01 · Row "⋯" → teacher actions.
export function TeacherActionsMenu({
  teacher,
  openDialog,
  onProfile = false,
  triggerClassName,
}: TeacherActionsMenuProps) {
  const navigate = useNavigate();
  const status = teacher.employment_status;
  const isActive = status === "active";
  const account = teacher.account;

  const reset = useSchoolMutation({
    mutationFn: (membershipId: string) => sendResetLink("/users", membershipId),
    invalidate: [],
    success: (result) => `A password reset link was sent to ${result.sent_to.join(", ")}`,
  });
  const back = useSchoolMutation({
    mutationFn: () => updateTeacher(teacher.id, { employment_status: "active" }),
    invalidate: [schoolKeys.teachers],
    success: (saved) => `${saved.name} is back from leave`,
  });

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={triggerClassName ?? "size-8"}>
          <IconDots />
          <span className="sr-only">More actions for {teacher.name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1.5">
        {!onProfile && (
          <>
            <DropdownMenuItem
              className="py-2"
              onSelect={() => navigate({ to: "/teachers/$teacherId", params: { teacherId: teacher.id } })}
            >
              <IconUser />
              View profile
            </DropdownMenuItem>
            <DropdownMenuItem
              className="py-2"
              disabled={!isActive}
              onSelect={() => openDialog({ kind: "assign", teacher })}
            >
              <IconBook2 />
              Assign subjects
            </DropdownMenuItem>
            <DropdownMenuItem
              className="py-2"
              disabled={!isActive}
              onSelect={() => openDialog({ kind: "classTeacher", teacher })}
            >
              <IconChalkboard />
              Make class teacher
            </DropdownMenuItem>
          </>
        )}
        {account ? (
          <DropdownMenuItem
            className="py-2"
            disabled={status === "former" || account.status === "disabled"}
            onSelect={() => reset.mutate(account.membership_id)}
          >
            <IconKey />
            Reset password
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="py-2"
            disabled={!isActive}
            onSelect={() => openDialog({ kind: "login", teacher })}
          >
            <IconLogin />
            Create login
          </DropdownMenuItem>
        )}
        {isActive && (
          <DropdownMenuItem
            className="py-2"
            onSelect={() => openDialog({ kind: "status", teacher, status: "leave" })}
          >
            <IconPlaneDeparture />
            Mark on leave
          </DropdownMenuItem>
        )}
        {status === "leave" && (
          <DropdownMenuItem className="py-2" onSelect={() => back.mutate()}>
            <IconUserCheck />
            Back from leave
          </DropdownMenuItem>
        )}
        {status !== "former" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              className="py-2"
              onSelect={() => openDialog({ kind: "status", teacher, status: "former" })}
            >
              <IconUserMinus />
              Mark as left
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
