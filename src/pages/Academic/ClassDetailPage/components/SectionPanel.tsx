import { useSectionRoutine } from "@/api/hooks/useRoutine";
import { useStudents, useTeachingOverview } from "@/api/hooks/useSchool";
import type { ApiSection } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { SortHeader } from "@/components/DataTable/SortHeader";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { useRollSort } from "@/hooks/useRollSort";
import { compareRoll } from "@/lib/rollSort";
import { initialsOf } from "@/lib/identity";
import { IconCalendarWeek, IconChevronRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { BulkSubjectsDialog } from "./BulkSubjectsDialog";
import { SubjectTeacherDialog } from "../../shared/teachers/SubjectTeacherDialog";
import {
  sectionTitle,
  fullName,
  type ClassRow,
  type ClassStructure,
} from "../../shared/school";

/** Enough for one section; the API caps a page at 100. */
const ROSTER_SIZE = 100;
const genderLabel = { male: "Male", female: "Female", other: "Other" } as const;

type SectionPanelProps = {
  row: ClassRow;
  section: ApiSection;
  structure: ClassStructure;
};

/** Students, class teacher, subjects with their teachers, and routine of one section. */
export function SectionPanel({ row, section, structure }: SectionPanelProps) {
  const { me, can } = useAuth();
  const isTeacher = me?.role === "teacher";
  const routine = useSectionRoutine(section.id);
  const roster = useStudents({
    class_section_id: section.id,
    status: "enrolled",
    page_size: ROSTER_SIZE,
  });
  const teaching = useTeachingOverview(isTeacher);
  const [bulkOpen, setBulkOpen] = useState(false);
  const canAssign = can("teachers:manage");
  const [editing, setEditing] = useState<{
    subject: { id: string; name: string };
    current: { id: string; name: string } | null;
  } | null>(null);
  const label = sectionTitle(row.name, section.name, row.usesSections);
  // Subjects the signed-in teacher teaches here; empty for everyone else.
  const mine = isTeacher
    ? teaching.data?.classes.find((item) => item.section_id === section.id)
    : undefined;
  const mySubjects = new Set(mine?.subjects.map((subject) => subject.id));

  // Roll order (unrolled students last, by name); the list header flips it.
  const byName = [...(roster.data?.items ?? [])].sort((a, b) =>
    compareRoll(
      a.enrollment?.roll_number,
      b.enrollment?.roll_number,
      "asc",
      fullName(a.student).localeCompare(fullName(b.student))
    )
  );
  const rollSort = useRollSort(byName, (s) => s.enrollment?.roll_number);
  const students = rollSort.sorted;
  const missingChoices = students.filter((s) => s.subjects_incomplete).length;
  const classTeacher =
    routine.data?.section.class_teacher?.name ??
    structure.teacherName(section.class_teacher_profile_id);
  const status = routine.data?.routine?.status;
  const periods = routine.data?.entries.length ?? 0;

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card className="min-w-0 gap-0 py-0 shadow-xs">
        <CardHeader className="border-b py-4 [.border-b]:pb-4">
          <CardTitle>Students</CardTitle>
          <CardDescription>
            {section.student_count} enrolled
            {row.seatsPerSection ? ` · ${row.seatsPerSection} seats` : ""}
            {missingChoices > 0 && (
              <span className="text-destructive font-medium">
                {` · ${missingChoices} missing subject choices`}
              </span>
            )}
          </CardDescription>
          {can("students:manage") && students.length > 0 && (
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setBulkOpen(true)}
              >
                Set subjects
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <QueryState
          query={roster}
          label="students"
          loadingClassName="h-64 rounded-none"
        >
          {students.length ? (
            <ul className="divide-y">
              <li className="text-muted-foreground bg-muted/40 flex items-center gap-3 px-6 py-2 text-xs font-medium">
                <SortHeader
                  label="Roll"
                  direction={rollSort.direction}
                  onToggle={rollSort.toggle}
                />
                <span>Student</span>
              </li>
              {students.map(({ student, enrollment }) => {
                const name = fullName(student);
                const body = (
                  <>
                    <span className="text-muted-foreground w-8 shrink-0 text-right text-sm tabular-nums">
                      {enrollment?.roll_number ?? "—"}
                    </span>
                    <InitialsAvatar
                      initials={initialsOf(name)}
                      className="size-8"
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {name}
                    </span>
                    {student.gender && (
                      <span className="text-muted-foreground hidden text-sm sm:inline">
                        {genderLabel[student.gender]}
                      </span>
                    )}
                  </>
                );
                return (
                  <li key={student.id}>
                    {can("students:read") ? (
                      <Link
                        to="/students/$studentId"
                        params={{ studentId: student.id }}
                        search={{ tab: undefined }}
                        className="hover:bg-muted/50 focus-visible:ring-ring/50 flex items-center gap-3 px-6 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset"
                      >
                        {body}
                        <IconChevronRight className="text-muted-foreground size-4 shrink-0" />
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 px-6 py-2.5">
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground px-6 py-10 text-center text-sm">
              {isTeacher && section.student_count > 0
                ? "You see the students of sections where you teach a subject."
                : "No students are enrolled yet."}
            </p>
          )}
        </QueryState>
      </Card>

      <BulkSubjectsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        classLevelId={row.id}
        students={students}
      />
      {editing && (
        <SubjectTeacherDialog
          key={`${section.id}:${editing.subject.id}`}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          sectionLabel={label}
          sectionId={section.id}
          subject={editing.subject}
          current={editing.current}
        />
      )}

      <div className="flex min-w-0 flex-col gap-6">
        <QueryState
          query={routine}
          label="subjects and routine"
          loadingClassName="h-72"
        >
          {routine.data && (
            <>
              <Card className="gap-3 py-4 shadow-xs">
                <CardHeader className="px-5">
                  <CardDescription>Class teacher</CardDescription>
                  <CardTitle className="text-base">
                    {classTeacher ?? "Not set"}
                  </CardTitle>
                  {mine?.is_class_teacher && (
                    <CardAction>
                      <StatusBadge tone="brand">You</StatusBadge>
                    </CardAction>
                  )}
                </CardHeader>
              </Card>

              <Card className="gap-0 py-0 shadow-xs">
                <CardHeader className="border-b px-5 py-4 [.border-b]:pb-4">
                  <CardTitle>Subjects</CardTitle>
                  <CardDescription>
                    {routine.data.subjects.length} subjects and who teaches them
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  {routine.data.subjects.length ? (
                    <ul className="divide-y">
                      {routine.data.subjects.map((subject) => (
                        <li
                          key={subject.id}
                          className="flex items-center gap-3 px-5 py-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {subject.name}
                            </p>
                            <p className="text-muted-foreground truncate text-sm">
                              {subject.teacher && can("teachers:read") ? (
                                <Link
                                  to="/teachers/$teacherId"
                                  params={{ teacherId: subject.teacher.id }}
                                  className="hover:text-foreground underline-offset-4 hover:underline"
                                >
                                  {subject.teacher.name}
                                </Link>
                              ) : (
                                (subject.teacher?.name ?? "No teacher assigned")
                              )}
                            </p>
                          </div>
                          {mySubjects.has(subject.id) && (
                            <StatusBadge tone="brand">You teach</StatusBadge>
                          )}
                          {canAssign && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setEditing({
                                  subject: { id: subject.id, name: subject.name },
                                  current: subject.teacher,
                                })
                              }
                            >
                              {subject.teacher ? "Change" : "Assign"}
                              <span className="sr-only">
                                {" "}teacher for {subject.name}
                              </span>
                            </Button>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted-foreground px-5 py-6 text-sm">
                      No subjects picked for this class yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="gap-3 py-4 shadow-xs">
                <CardHeader className="px-5">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <IconCalendarWeek className="text-muted-foreground size-5 shrink-0" />
                    Class routine
                  </CardTitle>
                  <CardDescription>
                    {!status
                      ? "Not made yet"
                      : status === "published"
                        ? `Published · ${periods} periods a week`
                        : `Draft · ${periods} periods a week`}
                  </CardDescription>
                </CardHeader>
                {(status || can("classes_subjects:manage")) && (
                  <CardContent className="px-5">
                    <Button asChild variant="outline" className="w-full">
                      <Link
                        to="/routines"
                        search={{ view: "class", id: section.id }}
                      >
                        {status ? "Open routine" : "Make routine"}
                      </Link>
                    </Button>
                  </CardContent>
                )}
              </Card>
            </>
          )}
        </QueryState>
      </div>
    </div>
  );
}
