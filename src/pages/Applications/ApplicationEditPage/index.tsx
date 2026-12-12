import * as api from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { formatDhaka } from "@/utils/dhakaTime";
import { IconArrowLeft } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { applicantName, applicantNameBn } from "../shared/utils";
import { HistoryPanel, NotesPanel } from "./parts/ActivityPanels";
import { AnswersPanel } from "./parts/AnswersPanel";
import { DocumentsPanel } from "./parts/DocumentsPanel";
import { EnrollPanel } from "./parts/EnrollPanel";
import { FeePanel } from "./parts/FeePanel";
import { StatusPanel } from "./parts/StatusPanel";

const route = getRouteApi("/applications/applications/$id");

type Detail = api.ApplicationDetail & {
  scheduled_at?: string | null;
  venue?: string | null;
  form_snapshot: api.ApplicationDetail["form_snapshot"] & {
    class_name?: string | null;
    settings?: { applicationFee?: number };
  };
};

/** One application (PRD 04; pilot D3, D8, D10, D12, D14). A full page, not
 * the Figma drawer, for the pilot. */
export default function ApplicationEditPage() {
  const { id } = route.useParams();
  const query = useQuery({
    queryKey: ["admissions", id],
    queryFn: () => api.getApplication(id),
  });
  return (
    <Page>
      <QueryState query={query} label="application" loadingClassName="h-96">
        {query.data && (
          <Review key={query.data.id} application={query.data as Detail} />
        )}
      </QueryState>
    </Page>
  );
}

function Review({ application: a }: { application: Detail }) {
  const { can } = useAuth();
  const statuses = useQuery({
    queryKey: ["admissions", "statuses"],
    queryFn: api.listStatuses,
  });
  const statusItems = statuses.data?.items ?? [];
  const label = (code: string) =>
    statusItems.find((status) => status.code === code)?.label ?? code;
  const canUpdate = can("admissions:update");
  const writable = canUpdate && a.status !== "converted";
  const canEnroll =
    canUpdate && can("students:manage") && a.status === "accepted";
  const fieldLabels = new Map(
    (a.form_snapshot.sections ?? []).flatMap((section) =>
      section.fields.map((field) => [field.key, field.label] as const)
    )
  );
  const bn = applicantNameBn(a.responses);

  return (
    <>
      <PageHeader
        title={applicantName(a.responses)}
        description={[
          a.application_number,
          bn,
          a.form_snapshot.class_name,
          `${a.form_snapshot.title ?? "Admission form"}${a.form_version ? ` v${a.form_version}` : ""}`,
          `submitted ${formatDhaka(a.submitted_at)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <Button asChild variant="outline">
            <Link to="/applications/overview">
              <IconArrowLeft />
              All applications
            </Link>
          </Button>
        }
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid gap-5">
          <DocumentsPanel documents={a.documents ?? []} labels={fieldLabels} />
          <AnswersPanel application={a} writable={writable} />
        </div>
        <div className="grid gap-5">
          <StatusPanel
            application={a}
            statuses={statusItems}
            writable={writable}
          />
          {canEnroll && <EnrollPanel applicationId={a.id} />}
          <FeePanel
            applicationId={a.id}
            fee={a.fee ?? { paid: false }}
            formFee={a.form_snapshot.settings?.applicationFee}
            writable={canUpdate}
          />
          <NotesPanel applicationId={a.id} canWrite={canUpdate} />
          <HistoryPanel events={a.events} label={label} />
        </div>
      </div>
    </>
  );
}
