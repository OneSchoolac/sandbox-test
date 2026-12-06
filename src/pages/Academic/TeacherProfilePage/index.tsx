import { useTeacher, useTeacherResultsEntry } from "@/api/hooks/useSchool";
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
import { sectionTitle, useClassStructure } from "../shared/school";
import {
  TeacherDialogs,
  type TeacherDialog,
} from "../shared/teachers/TeacherDialogs";
import { useDialogState } from "../shared/useDialogState";
import { LoginsTab } from "./components/LoginsTab";
import {
  AssignedSubjectsCard,
  DocumentsCard,
  ServiceSummaryCard,
} from "./components/OverviewCards";
import { PassRatesCard } from "./components/PassRatesCard";
import { ServiceTab } from "./components/ServiceTab";
import { TeacherHeader } from "./components/TeacherHeader";

const route = getRouteApi("/teachers/$teacherId");

const isNotFound = (err: unknown) =>
  isApiError(err) && [400, 404, 422].includes(err.status);

// Figma A03.03 – A03.06 · Teacher profile (Overview, Service record, Login history).
export default function TeacherProfilePage() {
  const { teacherId } = route.useParams();
  const { tab = "overview" } = route.useSearch();
  const { can } = useAuth();
  const canManage = can("teachers:manage");
  const detail = useTeacher(teacherId);
  const entries = useTeacherResultsEntry(teacherId, can("marks:read"));
  const structure = useClassStructure();
  const dialogs = useDialogState<TeacherDialog>();

  if (detail.isError && isNotFound(detail.error)) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">Teacher not found</h1>
        <p className="text-muted-foreground text-sm">
          The record may have been removed, or the link is wrong.
        </p>
        <Button asChild variant="outline">
          <Link to="/teachers">Back to teachers</Link>
        </Button>
      </Page>
    );
  }

  if (!detail.data) {
    return (
      <Page>
        <QueryState query={detail} label="this teacher" loadingClassName="h-64">
          {null}
        </QueryState>
      </Page>
    );
  }

  const { teacher, assignments } = detail.data;
  const classTeacherOf =
    structure.classes
      .flatMap((item) =>
        item.sections
          .filter((section) => section.class_teacher_profile_id === teacher.id)
          .map((section) => sectionTitle(item.name, section.name))
      )
      .join(", ") || undefined;
  const departmentNames = teacher.department_ids
    .map((id) => structure.departments.find((dept) => dept.id === id)?.name)
    .filter(Boolean)
    .join(", ");
  // The subject taught most often, next to the designation.
  const counts = new Map<string, { name: string; count: number }>();
  for (const item of assignments) {
    const entry = counts.get(item.subject_id) ?? {
      name: item.subject_name,
      count: 0,
    };
    counts.set(item.subject_id, { ...entry, count: entry.count + 1 });
  }
  const mainSubject = [...counts.values()].sort((a, b) => b.count - a.count)[0]
    ?.name;

  return (
    <Page>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/teachers">Teachers</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">
              {teacher.name}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <TeacherHeader
        teacher={teacher}
        tab={tab}
        mainSubject={mainSubject}
        classTeacherOf={classTeacherOf}
        departmentNames={departmentNames}
        canManage={canManage}
        openDialog={dialogs.openDialog}
      />

      {tab === "overview" && (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <AssignedSubjectsCard
              detail={detail.data}
              structure={structure}
              entries={entries.data?.items}
              canManage={canManage}
              onAssign={() => dialogs.openDialog({ kind: "assign", teacher })}
            />
            {can("results:read") && <PassRatesCard teacherId={teacher.id} />}
          </div>
          <div className="flex flex-col gap-6">
            <ServiceSummaryCard
              detail={detail.data}
              classTeacherOf={classTeacherOf}
              departmentNames={departmentNames}
            />
            <DocumentsCard detail={detail.data} canManage={canManage} />
          </div>
        </div>
      )}
      {tab === "service" && (
        <ServiceTab detail={detail.data} structure={structure} />
      )}
      {tab === "logins" && <LoginsTab teacher={teacher} />}

      <TeacherDialogs state={dialogs} structure={structure} />
    </Page>
  );
}
