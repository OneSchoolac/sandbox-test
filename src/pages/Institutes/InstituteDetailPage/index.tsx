import Breadcrumb from "@/components/common/BreadCrumb";
import BreadcrumbItem from "@/components/common/BreadCrumb/BreadcrumbItem";
import BreadcrumbLink from "@/components/common/BreadCrumb/BreadCrumbLink";
import BreadcrumbList from "@/components/common/BreadCrumb/BreadcrumbList";
import BreadcrumbPage from "@/components/common/BreadCrumb/BreadcrumbPage";
import BreadcrumbSeparator from "@/components/common/BreadCrumb/BreadcrumbSeparator";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import { getRouteApi, Link } from "@tanstack/react-router";
import { isApiError } from "@/api/services/identityService";
import { QueryState } from "@/components/QueryState";
import { InstituteDialogs } from "../shared/dialogs/InstituteDialogs";
import { useInstitute } from "../shared/store";
import { AdmissionTab } from "./components/AdmissionTab";
import { DepartmentsTab } from "./components/DepartmentsTab";
import { DocumentsTab } from "./components/DocumentsTab";
import { FeaturesTab } from "./components/FeaturesTab";
import { InstituteHeader } from "./components/InstituteHeader";
import { OverviewTab } from "./components/OverviewTab";
import { PaymentsTab } from "./components/PaymentsTab";
import { SettingsTab } from "./components/SettingsTab";
import { UsersTab } from "./components/UsersTab";

const route = getRouteApi("/institutes/$instituteId");

// A malformed id is a 400 (not a UUID); an unknown one is a 404. Both mean
// "not found" to the Owner.
const isNotFound = (err: unknown) =>
  isApiError(err) && (err.status === 404 || err.status === 400);

// Figma "01.1 · Institutes › Institute detail" (01.1.00 – 01.1.11).
export default function InstituteDetailPage() {
  return (
    <InstituteDialogs>
      <InstituteDetail />
    </InstituteDialogs>
  );
}

function InstituteDetail() {
  const { instituteId } = route.useParams();
  const { tab = "overview" } = route.useSearch();
  const { query, record } = useInstitute(instituteId);

  if (query.isPending || (query.isError && !isNotFound(query.error))) {
    return (
      <Page>
        <QueryState query={query} label="this institute" loadingClassName="h-64">
          {null}
        </QueryState>
      </Page>
    );
  }

  if (!record) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">Institute not found</h1>
        <p className="text-muted-foreground text-sm">
          It may have been removed, or the link is wrong.
        </p>
        <Button asChild variant="outline">
          <Link to="/institutes">Back to institutes</Link>
        </Button>
      </Page>
    );
  }

  const { institute, profile } = record;

  return (
    <Page className="gap-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/institutes">Institutes</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">
              {institute.name}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <InstituteHeader institute={institute} profile={profile} tab={tab} />

      {tab === "overview" && (
        <OverviewTab institute={institute} profile={profile} />
      )}
      {tab === "users" && <UsersTab institute={institute} />}
      {tab === "departments" && <DepartmentsTab instituteId={institute.id} />}
      {tab === "admission" && (
        <AdmissionTab
          instituteId={institute.id}
          enabled={profile.features.admission}
        />
      )}
      {tab === "payments" && <PaymentsTab institute={institute} />}
      {tab === "features" && (
        <FeaturesTab institute={institute} profile={profile} />
      )}
      {tab === "settings" && <SettingsTab instituteId={institute.id} />}
      {tab === "documents" && <DocumentsTab institute={institute} />}
    </Page>
  );
}
