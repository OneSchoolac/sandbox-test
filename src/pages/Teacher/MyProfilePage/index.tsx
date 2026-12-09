import { Link } from "@tanstack/react-router";
import { useMyTeacherProfile, useTeacherResultsEntry } from "@/api/hooks/useSchool";
import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { useClassStructure } from "@/pages/Academic/shared/school";
import {
  AssignedSubjectsCard,
  DocumentsCard,
  ServiceSummaryCard,
} from "@/pages/Academic/TeacherProfilePage/components/OverviewCards";
import { PassRatesCard } from "@/pages/Academic/TeacherProfilePage/components/PassRatesCard";
import { TeacherHeader } from "@/pages/Academic/TeacherProfilePage/components/TeacherHeader";
import { profileFacts } from "@/pages/Academic/TeacherProfilePage/utils";

const noop = () => {};

/**
 * The teacher's own profile (sprint-scope.md §D): the admin profile's Overview,
 * read-only, plus "Upload" for documents. No Service record or Login history
 * (admin pages), no admin actions. Contact details are changed on Account.
 */
export default function MyProfilePage() {
  const { can } = useAuth();
  const detail = useMyTeacherProfile();
  const entries = useTeacherResultsEntry(detail.data?.teacher.id ?? "", !!detail.data && can("marks:read"));
  const structure = useClassStructure();

  if (detail.isError && isApiError(detail.error) && detail.error.status === 404) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">No teacher record yet</h1>
        <p className="text-muted-foreground max-w-md text-sm">
          Your login isn't linked to a teacher record at this school. Ask the school office to link
          it; your account settings are still on the Account page.
        </p>
        <Button asChild variant="outline">
          <Link to="/account">Open Account</Link>
        </Button>
      </Page>
    );
  }

  if (!detail.data) {
    return (
      <Page>
        <QueryState query={detail} label="your profile" loadingClassName="h-64">
          {null}
        </QueryState>
      </Page>
    );
  }

  const { teacher } = detail.data;
  const { classTeacherOf, departmentNames, mainSubject } = profileFacts(detail.data, structure);

  return (
    <Page>
      <TeacherHeader
        teacher={teacher}
        tab="overview"
        mainSubject={mainSubject}
        classTeacherOf={classTeacherOf}
        departmentNames={departmentNames}
        canManage={false}
        openDialog={noop}
        showTabs={false}
      />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <AssignedSubjectsCard
            detail={detail.data}
            structure={structure}
            entries={entries.data?.items}
            canManage={false}
            onAssign={noop}
          />
          {can("results:read") && <PassRatesCard teacherId={teacher.id} />}
        </div>
        <div className="flex flex-col gap-6">
          <ServiceSummaryCard
            detail={detail.data}
            classTeacherOf={classTeacherOf}
            departmentNames={departmentNames}
          />
          <DocumentsCard detail={detail.data} canManage={false} own />
        </div>
      </div>
    </Page>
  );
}
