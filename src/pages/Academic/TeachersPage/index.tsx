import { useTeachers } from "@/api/hooks/useSchool";
import { errorMessage } from "@/api/errors";
import { exportTeachers } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { IconDownload, IconUserPlus } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { useClassStructure } from "../shared/school";
import {
  TeacherDialogs,
  type TeacherDialog,
} from "../shared/teachers/TeacherDialogs";
import { useDialogState } from "../shared/useDialogState";
import { TeacherKpis } from "./components/TeacherKpis";
import { TeachersTable } from "./components/TeachersTable";
import { useTeacherList } from "./useTeacherList";

// Figma A03.00 · Teachers list (+ A03.01 row actions, A03.02 add, A03.07–08).
export default function TeachersPage() {
  const { can, me } = useAuth();
  const canManage = can("teachers:manage");
  const structure = useClassStructure();
  const list = useTeacherList();
  const dialogs = useDialogState<TeacherDialog>();

  // Seats count teacher profiles on staff (active + on leave), not logins.
  const everyone = useTeachers({ page_size: 1 });
  const counts = everyone.data?.counts;
  const seatsUsed = counts ? counts.active + counts.leave : undefined;
  const seatLimit = me?.seats?.teacher?.limit ?? null;
  const freeSeats =
    seatLimit === null || seatsUsed === undefined
      ? null
      : seatLimit - seatsUsed;
  const seatsFull = freeSeats !== null && freeSeats <= 0;
  const nextEmployeeNumber = `T-${String((everyone.data?.total ?? 0) + 1).padStart(4, "0")}`;

  const [exporting, setExporting] = useState(false);
  const exportList = async () => {
    setExporting(true);
    try {
      await exportTeachers(list.filters);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Teachers"
        description={`${seatsUsed ?? "—"}${seatLimit === null ? "" : ` of ${seatLimit}`} teacher seats used. Assign subjects and class-teacher duties from a teacher’s row or profile.`}
        actions={
          <>
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              disabled={exporting}
              onClick={exportList}
            >
              <IconDownload />
              {exporting ? "Exporting…" : "Export"}
            </Button>
            {canManage && (
              <Button
                size="lg"
                className="px-4"
                disabled={seatsFull}
                title={seatsFull ? "All teacher seats are used" : undefined}
                onClick={() => dialogs.openDialog({ kind: "add" })}
              >
                <IconUserPlus />
                Add teacher
              </Button>
            )}
          </>
        }
      />

      <TeacherKpis
        structure={structure}
        seatsUsed={seatsUsed}
        seatLimit={seatLimit}
        canReadReports={can("reports:read")}
      />

      <TeachersTable
        list={list}
        structure={structure}
        openDialog={dialogs.openDialog}
        canManage={canManage}
        canReadMarks={can("marks:read")}
      />

      <TeacherDialogs
        state={dialogs}
        structure={structure}
        freeSeats={freeSeats}
        nextEmployeeNumber={nextEmployeeNumber}
      />
    </Page>
  );
}
