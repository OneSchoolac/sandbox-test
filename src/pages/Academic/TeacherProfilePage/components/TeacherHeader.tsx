import type { ApiTeacher } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { initialsOf, toneFor } from "@/lib/identity";
import { cn } from "@/lib/utils";
import { IconBook2, IconChalkboard } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { maskPhone } from "../../shared/school";
import { TeacherActionsMenu } from "../../shared/teachers/TeacherActionsMenu";
import type { TeacherDialog } from "../../shared/teachers/TeacherDialogs";
import { formatDate, teacherStatusMeta, tenure } from "../../shared/utils";
import type { TeacherTab } from "../type";

const tabs: { key: TeacherTab | "entries"; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "service", label: "Service record" },
  // Result entries (A03.05): the results-entry API has counts only; the frame
  // also shows answer-script photos and reminders.
  { key: "entries", label: "Result entries" },
  { key: "logins", label: "Login history" },
];

type TeacherHeaderProps = {
  teacher: ApiTeacher;
  tab: TeacherTab;
  mainSubject: string | undefined;
  /** "Class 10 A · Science". */
  classTeacherOf: string | undefined;
  departmentNames: string;
  canManage: boolean;
  openDialog: (dialog: TeacherDialog) => void;
  /** Off on the teacher's own profile (/my-profile): the other tabs are admin pages. */
  showTabs?: boolean;
};

// Figma A03.03 · profile header + tab bar.
export function TeacherHeader({
  teacher,
  tab,
  mainSubject,
  classTeacherOf,
  departmentNames,
  canManage,
  openDialog,
  showTabs = true,
}: TeacherHeaderProps) {
  const status = teacherStatusMeta[teacher.employment_status];
  const email = teacher.account?.email ?? teacher.email;
  const facts = [
    `ID ${teacher.employee_number}`,
    teacher.joined_on &&
      `Joined ${formatDate(teacher.joined_on)} · ${tenure(teacher.joined_on)}`,
    email,
    teacher.phone && maskPhone(teacher.phone),
    departmentNames,
  ].filter(Boolean) as string[];

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <div className="flex flex-col gap-5 px-6 py-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-5">
          <InitialsAvatar
            initials={initialsOf(teacher.name.replace(/^Dr\.\s*/, ""))}
            tone={toneFor(teacher.id)}
            className="size-16"
            fallbackClassName="text-xl font-bold"
          />
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">
                {teacher.name}
              </h1>
              <StatusBadge tone={status.tone} dot>
                {status.label}
              </StatusBadge>
              {(teacher.designation || mainSubject) && (
                <StatusBadge tone="brand">
                  {[teacher.designation, mainSubject]
                    .filter(Boolean)
                    .join(" · ")}
                </StatusBadge>
              )}
              {classTeacherOf && (
                <StatusBadge tone="purple">
                  Class teacher · {classTeacherOf}
                </StatusBadge>
              )}
              {!teacher.account && <StatusBadge>No login</StatusBadge>}
            </div>
            <ul className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
        </div>
        {canManage && teacher.employment_status !== "former" && (
          <div className="flex flex-wrap gap-3">
            {teacher.employment_status === "active" && (
              <>
                <Button
                  variant="outline"
                  size="lg"
                  className="px-4"
                  onClick={() => openDialog({ kind: "classTeacher", teacher })}
                >
                  <IconChalkboard />
                  Make class teacher
                </Button>
                <Button
                  size="lg"
                  className="px-4"
                  onClick={() => openDialog({ kind: "assign", teacher })}
                >
                  <IconBook2 />
                  Assign subjects
                </Button>
              </>
            )}
            <TeacherActionsMenu
              teacher={teacher}
              openDialog={openDialog}
              onProfile
              triggerClassName="size-10 border"
            />
          </div>
        )}
      </div>
      {showTabs && <nav
        aria-label="Teacher profile sections"
        className="flex gap-7 overflow-x-auto border-t px-6"
      >
        {tabs.map((item) =>
          item.key === "entries" ? (
            <span
              key={item.key}
              aria-disabled
              title="Coming soon"
              className="text-muted-foreground/60 -mb-px shrink-0 cursor-not-allowed border-b-2 border-transparent py-3.5 text-sm font-semibold whitespace-nowrap"
            >
              {item.label}
            </span>
          ) : (
            <Link
              key={item.key}
              to="/teachers/$teacherId"
              params={{ teacherId: teacher.id }}
              search={item.key === "overview" ? {} : { tab: item.key }}
              aria-current={item.key === tab ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:text-foreground -mb-px shrink-0 border-b-2 border-transparent py-3.5 text-sm font-semibold whitespace-nowrap outline-none focus-visible:underline",
                item.key === tab && "border-ring text-ring hover:text-ring"
              )}
            >
              {item.label}
            </Link>
          )
        )}
      </nav>}
    </Card>
  );
}
