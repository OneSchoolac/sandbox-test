import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { StatCard } from "@/components/StatCard";
import { formatTaka } from "@/utils/currency";
import {
  IconBuilding,
  IconClipboardText,
  IconDownload,
  IconFiles,
  IconPlus,
  IconSchool,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useRef } from "react";
import { InstituteDialogs } from "../shared/dialogs/InstituteDialogs";
import { useInstituteDialogs } from "../shared/dialogs/context";
import { FeatureUsageCard } from "./components/FeatureUsageCard";
import { InstitutesTable } from "./components/InstitutesTable";
import { LiveActivityCard } from "./components/LiveActivityCard";
import { PlatformDashboardButton } from "./components/PlatformDashboardButton";
import {
  useInstituteKpis,
  usePaymentsSummary,
} from "@/api/hooks/usePlatform";
import { useInstituteFilters } from "./useInstituteFilters";

const formatNumber = new Intl.NumberFormat("en-US").format;
/** "—" while the KPIs load. */
const n = (value: number | null | undefined) =>
  value === null || value === undefined ? "—" : formatNumber(value);

// Whole KPI tile is the click target (interaction map 01: "KPI Active", "Due payments").
const kpiLinkClassName =
  "focus-visible:ring-ring/50 rounded-xl text-left outline-none focus-visible:ring-[3px] [&>[data-slot=card]]:h-full [&>[data-slot=card]]:transition-colors hover:[&>[data-slot=card]]:border-ring/40";

export default function InstitutesPage() {
  return (
    <InstituteDialogs>
      <InstitutesContent />
    </InstituteDialogs>
  );
}

function InstitutesContent() {
  const filters = useInstituteFilters();
  const { openDialog } = useInstituteDialogs();
  const tableRef = useRef<HTMLDivElement>(null);
  const kpis = useInstituteKpis().data;
  const money = usePaymentsSummary().data;

  const showActive = () => {
    filters.reset();
    filters.setStatus("active");
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Page>
      <PageHeader
        title="Institutes"
        description="Every school and college on OneSchool. Add institutes, switch subscriptions and see who is using what."
        actions={
          <>
            <PlatformDashboardButton />
            <Button
              variant="outline"
              size="lg"
              className="px-4"
              onClick={() =>
                openDialog({
                  kind: "export",
                  visibleCount: filters.filtered.length,
                  totalCount: filters.rows.length,
                  filters: {
                    q: filters.query.trim() || undefined,
                    status: filters.status,
                    division: filters.division,
                    plan: filters.plan,
                  },
                })
              }
            >
              <IconDownload />
              Export
            </Button>
            <Button
              size="lg"
              className="px-4"
              onClick={() => openDialog({ kind: "add" })}
            >
              <IconPlus />
              Add institute
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 xl:gap-6">
        <button type="button" className={kpiLinkClassName} onClick={showActive}>
          <StatCard
            label="Active institutes"
            value={kpis ? `${kpis.active_institutes} / ${kpis.total_institutes}` : "—"}
            hint={`+${kpis?.joined_this_month ?? 0} joined this month`}
            icon={IconBuilding}
          />
        </button>
        <StatCard
          label="Students"
          value={n(kpis?.students)}
          hint="On the roll across all institutes"
          icon={IconSchool}
        />
        <StatCard
          label="Teachers & staff"
          value={kpis ? n(kpis.teachers + kpis.staff) : "—"}
          hint={`${n(kpis?.teachers)} teachers · ${n(kpis?.staff)} staff`}
          icon={IconUsers}
        />
        <Link to="/payments" className={kpiLinkClassName}>
          <StatCard
            label="Due payments"
            value={money ? formatTaka(money.outstanding) : "—"}
            hint={`From ${money?.outstanding_institutes ?? 0} institutes · Send reminders`}
            icon={IconWallet}
            tone="warning"
          />
        </Link>
        <StatCard
          label="Total documents"
          value={n(kpis?.documents)}
          hint="Across all institutes"
          icon={IconFiles}
        />
        <StatCard
          label="Total exams"
          value={n(kpis?.exams)}
          hint="Created this year"
          icon={IconClipboardText}
        />
      </div>

      <div ref={tableRef} className="scroll-mt-24">
        <InstitutesTable filters={filters} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <LiveActivityCard />
        </div>
        <div className="xl:col-span-2">
          <FeatureUsageCard />
        </div>
      </div>
    </Page>
  );
}
