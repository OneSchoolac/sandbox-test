import type {
  ApiStudentDetail,
  EnrollmentStatus,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { initialsOf, toneFor } from "@/lib/identity";
import type { Tone } from "@/lib/tones";
import { DropdownMenu } from "@/components/common/DropdownMenu";
import { DropdownMenuContent } from "@/components/common/DropdownMenu/DropdownMenuContent";
import DropdownMenuItem from "@/components/common/DropdownMenu/DropdownMenuItem";
import { DropdownMenuTrigger } from "@/components/common/DropdownMenu/DropdownMenuTrigger";
import {
  IconArrowBackUp,
  IconDots,
  IconMessage,
  IconPencil,
  IconPrinter,
  IconSchool,
  IconTransfer,
} from "@tabler/icons-react";
import type { EnrollmentAction } from "../../shared/students/EnrollmentStatusDialog";
import { ProfileTabs } from "../../shared/ProfileTabs";
import { fullName, maskPhone } from "../../shared/school";
import { formatDate } from "../../shared/utils";

const statusMeta: Record<
  EnrollmentStatus | "none",
  { label: string; tone: Tone }
> = {
  enrolled: { label: "Active", tone: "success" },
  transferred: { label: "Transferred", tone: "warning" },
  completed: { label: "Alumni", tone: "neutral" },
  withdrawn: { label: "Withdrawn", tone: "danger" },
  none: { label: "Not placed", tone: "neutral" },
};

type StudentHeaderProps = {
  detail: ApiStudentDetail;
  photoUrl: string | null | undefined;
  /** "Class 9 · Section A · Science" for the current placement. */
  placement: string | null;
  canManage: boolean;
  activeTab: string;
  enabledTabs: string[];
  canWriteNotes: boolean;
  onTabChange: (tab: string) => void;
  onEdit: () => void;
  /** Transfer out, graduate, or re-enroll the latest placement. */
  onEnrollment?: (action: EnrollmentAction) => void;
};

// Figma A02.04 · profile header + tab bar.
export function StudentHeader({
  detail,
  photoUrl,
  placement,
  canManage,
  activeTab,
  enabledTabs,
  canWriteNotes,
  onTabChange,
  onEdit,
  onEnrollment,
}: StudentHeaderProps) {
  const { student, enrollments, guardians } = detail;
  const name = fullName(student);
  const current =
    enrollments.find((item) => item.status === "enrolled") ?? enrollments[0];
  const status = statusMeta[current?.status ?? "none"];
  const guardian = guardians.find((item) => item.name);

  const facts = [
    current?.roll_number && `Roll ${current.roll_number}`,
    student.admission_number && `ID ${student.admission_number}`,
    student.date_of_birth && `Born ${formatDate(student.date_of_birth)}`,
    student.blood_group && `Blood group ${student.blood_group}`,
    guardian &&
      `Guardian: ${guardian.name} · ${canManage ? (guardian.phone ?? "—") : maskPhone(guardian.phone)}`,
    student.admitted_on &&
      `Admitted ${formatDate(student.admitted_on, "MMM yyyy")}`,
  ].filter(Boolean) as string[];

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <div className="flex flex-col gap-5 px-6 py-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-5">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt=""
              className="size-16 shrink-0 rounded-full object-cover"
            />
          ) : (
            <InitialsAvatar
              initials={initialsOf(name)}
              tone={toneFor(student.id)}
              className="size-16"
              fallbackClassName="text-xl font-bold"
            />
          )}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">{name}</h1>
              <StatusBadge tone={status.tone} dot>
                {status.label}
              </StatusBadge>
              {placement && <StatusBadge tone="brand">{placement}</StatusBadge>}
            </div>
            <ul className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 print:hidden">
          <Button
            variant="outline"
            size="lg"
            className="px-4"
            onClick={() => window.print()}
          >
            <IconPrinter />
            Print
          </Button>
          {canManage && (
            <>
              <Button
                variant="outline"
                size="lg"
                className="px-4"
                onClick={onEdit}
              >
                <IconPencil />
                Edit
              </Button>
              {canWriteNotes ? <Button size="lg" className="px-4" onClick={() => onTabChange("Notes")}>
                <IconMessage />
                Add note
              </Button> : null}
              {onEnrollment && current && (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" className="size-10">
                      <IconDots />
                      <span className="sr-only">More actions for {name}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 p-1.5">
                    {current.status === "enrolled" ? (
                      <>
                        <DropdownMenuItem
                          className="py-2"
                          onSelect={() => onEnrollment("transferred")}
                        >
                          <IconTransfer />
                          Mark as transferred
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          onSelect={() => onEnrollment("completed")}
                        >
                          <IconSchool />
                          Mark as graduated
                        </DropdownMenuItem>
                      </>
                    ) : (
                      <DropdownMenuItem
                        className="py-2"
                        onSelect={() => onEnrollment("enrolled")}
                      >
                        <IconArrowBackUp />
                        Re-enroll
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </>
          )}
        </div>
      </div>
      <ProfileTabs
        label="Student profile sections"
        tabs={["Overview", "Subjects", "Results", "Attendance", "Documents", "Notes"]}
        activeTab={activeTab}
        enabledTabs={enabledTabs}
        onSelect={onTabChange}
      />
    </Card>
  );
}
