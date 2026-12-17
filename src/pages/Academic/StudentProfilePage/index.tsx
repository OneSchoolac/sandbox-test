import {
  useAcademicYears,
  useSections,
  useStudent,
  useStudentResults,
} from "@/api/hooks/useSchool";
import { isApiError } from "@/api/services/identityService";
import Breadcrumb from "@/components/common/BreadCrumb";
import BreadcrumbItem from "@/components/common/BreadCrumb/BreadcrumbItem";
import BreadcrumbLink from "@/components/common/BreadCrumb/BreadCrumbLink";
import BreadcrumbList from "@/components/common/BreadCrumb/BreadcrumbList";
import BreadcrumbPage from "@/components/common/BreadCrumb/BreadcrumbPage";
import BreadcrumbSeparator from "@/components/common/BreadCrumb/BreadcrumbSeparator";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { fullName, useClassStructure } from "../shared/school";
import {
  StudentDialogs,
  type StudentDialog,
} from "../shared/students/StudentDialogs";
import { useDialogState } from "../shared/useDialogState";
import { ResultsCard } from "./components/ResultCards";
import { ResultsHistory } from "./components/ResultsHistory";
import {
  AccountsCard,
  RollHistoryCard,
  type Placement,
} from "./components/SideCards";
import { StudentHeader } from "./components/StudentHeader";
import { StudentNotes } from "./components/StudentNotes";
import { StudentDocuments } from "./components/StudentDocuments";
import { StudentSubjects } from "./components/StudentSubjects";
import { StudentAttendance } from "./components/StudentAttendance";
import { sectionLabel } from "@/utils/sections";
import { MarksheetDialog } from "@/pages/Results/shared/MarksheetDialog";

const route = getRouteApi("/students/$studentId");

// A malformed id is a 422/400 (not a UUID); an unknown one is a 404.
const isNotFound = (err: unknown) =>
  isApiError(err) && [400, 404, 422].includes(err.status);

// Figma A02.04 · Student profile · Overview. The Attendance tab reads the
// attendance module (#56) when the school has it and the user may read it.
export default function StudentProfilePage() {
  const { studentId } = route.useParams();
  const routeSearch = route.useSearch();
  const { can } = useAuth();
  const canManage = can("students:manage");
  const detail = useStudent(studentId);
  const results = useStudentResults(studentId, can("results:read"));
  const structure = useClassStructure();
  const years = useAcademicYears();
  const sections = useSections(undefined);
  const dialogs = useDialogState<StudentDialog>();
  const [activeTab, setActiveTab] = useState(routeSearch.tab ?? "Overview");
  const [marksheetExam, setMarksheetExam] = useState<string | null>(null);
  const enabledTabs = [
    "Overview",
    "Subjects",
    ...(can("results:read") ? ["Results"] : []),
    ...(can("attendance:read") ? ["Attendance"] : []),
    "Documents",
    ...(can("student_notes:read") ? ["Notes"] : []),
  ];

  const photoUrl = detail.data?.photo_url;

  const placements = useMemo<Placement[]>(() => {
    const yearName = new Map(
      (years.data?.items ?? []).map((year) => [year.id, year])
    );
    const sectionById = new Map(
      (sections.data?.items ?? []).map((section) => [section.id, section])
    );
    const classById = new Map(structure.classes.map((item) => [item.id, item]));
    return (
      (detail.data?.enrollments ?? [])
        .map((enrollment) => {
          const section = sectionById.get(enrollment.class_section_id);
          const schoolClass = section
            ? classById.get(section.class_level_id)
            : undefined;
          const name = schoolClass?.name;
          const place = sectionLabel(section?.name, schoolClass?.usesSections);
          return {
            enrollment,
            year: yearName.get(enrollment.academic_year_id),
            label: name
              ? [name.split(" · ")[0], place].filter(Boolean).join(" · ")
              : "Class removed",
          };
        })
        // Newest year first.
        .sort((a, b) =>
          (b.year?.starts_on ?? "").localeCompare(a.year?.starts_on ?? "")
        )
        .map(({ enrollment, year, label }) => ({
          enrollment,
          label,
          yearName: year?.name ?? "—",
        }))
    );
  }, [detail.data, years.data, sections.data, structure.classes]);

  if (detail.isError && isNotFound(detail.error)) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">Student not found</h1>
        <p className="text-muted-foreground text-sm">
          The record may have been removed, or the link is wrong.
        </p>
        <Button asChild variant="outline">
          <Link to="/students">Back to students</Link>
        </Button>
      </Page>
    );
  }

  if (!detail.data) {
    return (
      <Page>
        <QueryState query={detail} label="this student" loadingClassName="h-64">
          {null}
        </QueryState>
      </Page>
    );
  }

  const { student } = detail.data;
  const current = detail.data.enrollments.find(
    (item) => item.status === "enrolled"
  );
  // Enrollments come newest year first; the latest one decides transfer / alumni.
  const latest = current ?? detail.data.enrollments[0];
  const currentPlace = placements.find(
    (item) => item.enrollment.id === current?.id
  );
  const placement = currentPlace
    ? [currentPlace.label, current?.group_name].filter(Boolean).join(" · ")
    : null;

  return (
    <Page>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/students">Students</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          {currentPlace && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {currentPlace.label.split(" · ")[0]}
              </BreadcrumbItem>
            </>
          )}
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">
              {fullName(student)}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <StudentHeader
        detail={detail.data}
        photoUrl={photoUrl}
        placement={placement}
        canManage={canManage}
        activeTab={activeTab}
        enabledTabs={enabledTabs}
        canWriteNotes={can("student_notes:write")}
        onTabChange={setActiveTab}
        onEdit={() => dialogs.openDialog({ kind: "edit", student, photoUrl })}
        onEnrollment={
          latest
            ? (action) =>
                dialogs.openDialog({
                  kind: "enrollment",
                  student,
                  enrollment: latest,
                  action,
                })
            : undefined
        }
      />

      {activeTab === "Overview" ? (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="flex min-w-0 flex-col gap-6">
            {can("results:read") && <ResultsCard results={results} />}
          </div>
          <div className="flex flex-col gap-6">
            <RollHistoryCard
              placements={placements}
              results={results.data?.items}
              onEditRoll={canManage ? (enrollment) => dialogs.openDialog({ kind: "roll", student, enrollment }) : undefined}
            />
            <AccountsCard
              membershipId={student.account_membership_id}
              guardians={detail.data.guardians}
              canManage={canManage}
            />
          </div>
        </div>
      ) : null}
      {activeTab === "Subjects" ? (
        <StudentSubjects studentId={studentId} canManage={canManage} />
      ) : null}
      {activeTab === "Results" && can("results:read") ? <ResultsHistory results={results} onOpenMarksheet={setMarksheetExam} /> : null}
      {activeTab === "Attendance" && can("attendance:read") ? (
        <StudentAttendance studentId={studentId} />
      ) : null}
      {activeTab === "Documents" ? (
        <StudentDocuments studentId={studentId} canManage={canManage} />
      ) : null}
      {activeTab === "Notes" && can("student_notes:read") ? (
        <StudentNotes studentId={studentId} canWrite={can("student_notes:write")} />
      ) : null}

      <StudentDialogs state={dialogs} structure={structure} />
      {marksheetExam && (
        <MarksheetDialog
          studentId={studentId}
          examId={marksheetExam}
          title={detail.data ? fullName(detail.data.student) : "Marksheet"}
          onClose={() => setMarksheetExam(null)}
        />
      )}
    </Page>
  );
}
