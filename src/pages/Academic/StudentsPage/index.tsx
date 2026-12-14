import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import {
  IconArrowUpRight,
  IconUpload,
  IconUserPlus,
} from "@tabler/icons-react";
import { useClassStructure } from "../shared/school";
import { Link } from "@tanstack/react-router";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  StudentDialogs,
  type StudentDialog,
} from "../shared/students/StudentDialogs";
import { useDialogState } from "../shared/useDialogState";
import { StudentsTable } from "./components/StudentsTable";
import { useStudentRoster } from "./useStudentRoster";

const formatNumber = new Intl.NumberFormat("en-US").format;

// Figma A02.00 · Students list (+ A02.01 row actions, A02.02 add student).
export default function StudentsPage() {
  const { can } = useAuth();
  const canManage = can("students:manage");
  const canAddNote = can("student_notes:write");
  const structure = useClassStructure();
  const roster = useStudentRoster(structure);
  const dialogs = useDialogState<StudentDialog>();
  const active = roster.schoolClass ? undefined : roster.counts.students;
  const classCount = structure.classes.filter(
    (item) => item.sections.length
  ).length;

  return (
    <Page>
      <PageHeader
        title="Students"
        description={
          active === undefined
            ? "Click a student to see their profile, results and class history."
            : `${formatNumber(active)} students across ${classCount} classes${structure.year ? ` in ${structure.year.name}` : ""}. Click a student to see their profile.`
        }
        actions={
          canManage && (
            <>
              {/* CSV import (A02.03) waits for its backend contract. */}
              <Button
                variant="outline"
                size="lg"
                className="px-4"
                disabled
                title="Coming soon"
              >
                <IconUpload />
                Import
              </Button>
              <Button variant="outline" size="lg" className="px-4" asChild>
                <Link to="/students/year-end">
                  <IconArrowUpRight />
                  Year end
                </Link>
              </Button>
              <Button
                size="lg"
                className="px-4"
                disabled={!structure.hasYear}
                title={
                  structure.hasYear
                    ? undefined
                    : "Set up the academic year in Classes & Subjects first"
                }
                onClick={() =>
                  dialogs.openDialog({
                    kind: "add",
                    classId: roster.schoolClass?.id,
                  })
                }
              >
                <IconUserPlus />
                Add student
              </Button>
            </>
          )
        }
      />

      {canManage && structure.year?.is_current && roster.earlierUndecided > 0 && (
        <p className={cn("rounded-lg p-3 text-sm", toneClass.warning)}>
          {formatNumber(roster.earlierUndecided)} student
          {roster.earlierUndecided === 1 ? "" : "s"} from an earlier session{" "}
          {roster.earlierUndecided === 1 ? "has" : "have"} no year-end decision
          yet, so they aren&apos;t in this session.{" "}
          <Link to="/students/year-end" className="font-semibold underline">
            Decide them on the year-end screen
          </Link>
          .
        </p>
      )}

      <StudentsTable
        roster={roster}
        structure={structure}
        openDialog={dialogs.openDialog}
        canManage={canManage}
        canAddNote={canAddNote}
      />

      <StudentDialogs state={dialogs} structure={structure} />
    </Page>
  );
}
