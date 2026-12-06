import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { IconArrowUpRight, IconUpload, IconUserPlus } from "@tabler/icons-react";
import { useClassStructure } from "../shared/school";
import { useState } from "react";
import { PromotionDialog } from "./PromotionDialog";
import { StudentDialogs, type StudentDialog } from "../shared/students/StudentDialogs";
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
  const [promotionOpen, setPromotionOpen] = useState(false);
  const active = roster.schoolClass ? undefined : roster.counts.active;
  const classCount = structure.classes.filter((item) => item.sections.length).length;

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
              <Button variant="outline" size="lg" className="px-4" disabled title="Coming soon">
                <IconUpload />
                Import
              </Button>
              <Button variant="outline" size="lg" className="px-4" disabled={!structure.year || !roster.rows.length} title={!structure.year ? "Set up the academic year first" : undefined} onClick={() => setPromotionOpen(true)}>
                <IconArrowUpRight />
                Promote students
              </Button>
              <Button
                size="lg"
                className="px-4"
                disabled={!structure.hasYear}
                title={structure.hasYear ? undefined : "Set up the academic year in Classes & Subjects first"}
                onClick={() =>
                  dialogs.openDialog({ kind: "add", classId: roster.schoolClass?.id })
                }
              >
                <IconUserPlus />
                Add student
              </Button>
            </>
          )
        }
      />

      <StudentsTable
        roster={roster}
        structure={structure}
        openDialog={dialogs.openDialog}
        canManage={canManage}
        canAddNote={canAddNote}
      />

      <StudentDialogs state={dialogs} structure={structure} />
      <PromotionDialog open={promotionOpen} onOpenChange={setPromotionOpen} sourceYearId={structure.year?.id ?? ""} students={roster.rows} />
    </Page>
  );
}
