import {
  bulkApplicationStatus,
  exportApplications,
  listAdmissionForms,
  listStatuses,
  placeReadmissions,
  type Application,
  type ApplicationPurpose,
} from "@/api/services/admissionsService";
import { errorMessage } from "@/api/errors";
import { useAcademicYears } from "@/api/hooks/useSchool";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import DataTable from "@/components/DataTable";
import { DataTablePagination } from "@/components/DataTable/DataTablePagination";
import { FilterSelect, type FilterOption } from "@/components/FilterSelect";
import { FilterTabs, type FilterTab } from "@/components/FilterTabs";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { useAuth } from "@/hooks/useAuth";
import {
  IconArrowUpRight,
  IconCash,
  IconDownload,
  IconSchool,
  IconX,
} from "@tabler/icons-react";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  functionalUpdate,
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { StatusChangeDialog } from "../shared/StatusChangeDialog";
import { describeSms } from "../shared/utils";
import { BulkEnrollDialog } from "./parts/BulkEnrollDialog";
import { getApplicationColumns } from "./parts/columns";
import { MarkPaidDialog } from "./parts/MarkPaidDialog";
import { PAGE_SIZE, useApplicationList } from "./useApplicationList";

const EMPTY: Application[] = [];

const PURPOSES: { value: ApplicationPurpose; label: string }[] = [
  { value: "admission", label: "Admissions" },
  { value: "readmission", label: "Re-admissions" },
];
const formatNumber = new Intl.NumberFormat("en-US").format;

/**
 * Online Admission (PRD 04, pilot D13): status chips with counts, search,
 * form / scheduled day / fee filters, bulk status change and CSV export.
 */
export default function ApplicationsPage() {
  const { can } = useAuth();
  const canUpdate = can("admissions:update");
  const canEnroll = canUpdate && can("students:manage");
  const queryClient = useQueryClient();
  const state = useApplicationList();
  const { list } = state;
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [bulkOpen, setBulkOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  /** Rows the "Mark fee paid" dialog is open for (one row or the selection). */
  const [payFor, setPayFor] = useState<Application[] | null>(null);
  const navigate = useNavigate();

  const forms = useQuery({
    queryKey: ["admissions", "forms"],
    queryFn: listAdmissionForms,
  });
  const statuses = useQuery({
    queryKey: ["admissions", "statuses"],
    queryFn: listStatuses,
  });
  const statusItems = useMemo(
    () => statuses.data?.items ?? [],
    [statuses.data]
  );

  const columns = useMemo(
    () =>
      getApplicationColumns({
        statuses: statusItems,
        writable: canUpdate,
        onMarkPaid: (application) => setPayFor([application]),
      }),
    [statusItems, canUpdate]
  );
  const table = useReactTable({
    data: list.data?.items ?? EMPTY,
    columns,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    getRowId: (row) => row.id,
    enableRowSelection: (row) => row.original.status !== "converted",
    state: { rowSelection: selection, sorting: state.sorting },
    onRowSelectionChange: setSelection,
    onSortingChange: (updater) => {
      setSelection({});
      state.setSorting(functionalUpdate(updater, state.sorting));
    },
    getCoreRowModel: getCoreRowModel(),
  });
  const selectedIds = Object.keys(selection).filter((id) => selection[id]);
  const selectedRows = (list.data?.items ?? EMPTY).filter(
    (row) => selection[row.id]
  );
  const allAccepted =
    selectedRows.length > 0 &&
    selectedRows.length === selectedIds.length &&
    selectedRows.every((row) => row.status === "accepted");
  const unpaidSelected = selectedRows.filter((row) => !row.fee_paid);

  const bulk = useMutation({
    mutationFn: (change: {
      status: string;
      scheduled_at: string | null;
      venue: string | null;
    }) =>
      bulkApplicationStatus(selectedIds, change.status, {
        scheduled_at: change.scheduled_at,
        venue: change.venue,
      }),
    onSuccess: (result) => {
      toast.success(
        [`${result.updated} updated`, describeSms(result.notification)]
          .filter(Boolean)
          .join(" · ")
      );
      setSelection({});
      setBulkOpen(false);
      queryClient.invalidateQueries({ queryKey: ["admissions"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const readmission = state.purpose === "readmission";
  // Families can re-admit as soon as the annual result is out, but placing
  // them needs next year's sections: warn while that year doesn't exist yet.
  const years = useAcademicYears();
  const current = years.data?.items.find((year) => year.is_current);
  const nextYearMissing =
    !!current &&
    !years.data?.items.some((year) => year.starts_on > current.starts_on);
  const place = useMutation({
    mutationFn: () => placeReadmissions(selectedIds),
    onSuccess: (result) => {
      toast.success(
        `${result.placed} student${result.placed === 1 ? "" : "s"} placed in the new session, rolls in order of application`
      );
      if (result.errors.length) toast.warning(result.errors.join(" "));
      setSelection({});
      queryClient.invalidateQueries({ queryKey: ["admissions"] });
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const download = async () => {
    setExporting(true);
    try {
      const blob = await exportApplications(state.filters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `applications-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const counts = list.data?.status_counts ?? {};
  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const statusTabs: FilterTab<string>[] = [
    { value: "all", label: "All", count: formatNumber(total) },
    ...statusItems.map((item) => ({
      value: item.code,
      label: item.label,
      count: formatNumber(counts[item.code] ?? 0),
    })),
  ];
  const formOptions: FilterOption[] = [
    { value: "all", label: "All forms", short: "All" },
    ...(forms.data?.items ?? [])
      .filter((form) => (form.purpose ?? "admission") === state.purpose)
      .map((form) => ({
        value: `${form.source}:${form.id}`,
        label: form.title,
      })),
  ];
  const feeOptions: FilterOption[] = [
    { value: "all", label: "Any fee status", short: "All" },
    { value: "paid", label: "Fee paid" },
    { value: "unpaid", label: "Fee unpaid" },
  ];

  const pageCount = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE_SIZE));
  const from = list.data?.total ? (state.page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(list.data?.total ?? 0, state.page * PAGE_SIZE);
  const changePage = (page: number) => {
    setSelection({});
    state.setPage(page);
  };

  const toolbar = (
    <div className="flex w-full flex-col gap-3">
      <FilterTabs
        value={state.status}
        onValueChange={(value) => {
          setSelection({});
          state.setStatus(value);
        }}
        items={statusTabs}
      />
      <div className="flex flex-wrap items-center gap-3">
        <FilterSelect
          label="Form"
          value={state.formKey}
          onValueChange={state.setFormKey}
          options={formOptions}
        />
        <FilterSelect
          label="Fee"
          value={state.fee}
          onValueChange={state.setFee}
          options={feeOptions}
        />
        <label className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-muted-foreground">Scheduled on</span>
          <Input
            type="date"
            value={state.scheduledOn}
            onChange={(event) => state.setScheduledOn(event.target.value)}
            className="h-9.5 w-auto"
          />
        </label>
        {state.isFiltered && (
          <Button variant="ghost" className="h-9.5" onClick={state.clear}>
            <IconX />
            Clear
          </Button>
        )}
        <SearchInput
          placeholder="Name, application no. or mobile"
          aria-label="Search applications"
          value={state.query}
          onChange={(event) => state.setQuery(event.target.value)}
          className="w-full sm:ml-auto sm:w-72"
        />
      </div>
      {canUpdate && selectedIds.length > 0 && (
        <div className="bg-ring/5 border-ring/30 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-2.5">
          <span className="text-sm font-semibold">
            {selectedIds.length} selected
          </span>
          <Button size="sm" onClick={() => setBulkOpen(true)}>
            Change status
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={unpaidSelected.length === 0}
            title={
              unpaidSelected.length === 0
                ? "Every selected application is already paid"
                : undefined
            }
            onClick={() => setPayFor(unpaidSelected)}
          >
            <IconCash />
            Mark paid
            {unpaidSelected.length !== selectedIds.length &&
              unpaidSelected.length > 0 &&
              ` (${unpaidSelected.length})`}
          </Button>
          {canEnroll && readmission && (
            <Button
              size="sm"
              variant="outline"
              disabled={place.isPending}
              title="Each student goes to the next class, same section name; rolls follow the order of application"
              onClick={() => place.mutate()}
            >
              <IconArrowUpRight />
              {place.isPending ? "Placing…" : "Place in new class"}
            </Button>
          )}
          {canEnroll && !readmission && (
            <Button
              size="sm"
              variant="outline"
              disabled={!allAccepted}
              title={
                allAccepted
                  ? undefined
                  : "Only accepted applications can be enrolled"
              }
              onClick={() => setEnrollOpen(true)}
            >
              <IconSchool />
              Enroll
            </Button>
          )}
          {!allAccepted && canEnroll && !readmission && (
            <span className="text-muted-foreground text-xs">
              Select only accepted applications to enroll them.
            </span>
          )}
          <Button size="sm" variant="ghost" onClick={() => setSelection({})}>
            Clear selection
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <Page>
      <PageHeader
        title="Online Admission"
        description="Review applications, call applicants for a test or parent meeting, record the form fee and enroll accepted applicants."
        actions={
          <Button variant="outline" onClick={download} disabled={exporting}>
            <IconDownload />
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        }
      />
      <nav
        aria-label="Application type"
        className="flex gap-7 overflow-x-auto border-b"
      >
        {PURPOSES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-current={state.purpose === item.value ? "page" : undefined}
            onClick={() => {
              setSelection({});
              state.setPurpose(item.value);
            }}
            className={cn(
              "text-muted-foreground hover:text-foreground -mb-px shrink-0 border-b-2 border-transparent py-3 text-sm font-semibold whitespace-nowrap outline-none focus-visible:underline",
              state.purpose === item.value &&
                "border-ring text-ring hover:text-ring"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {readmission && (
        <p className="text-muted-foreground text-sm">
          Current students re-admitting into their next class (পুনঃভর্তি).
          Review them like admissions, record the session fee, then select and
          place them: rolls go in the order families applied. Students who
          passed the annual result can apply before you record year-end
          decisions; placing records the promotion.
        </p>
      )}
      {readmission && nextYearMissing && (
        <p
          role="status"
          className={cn("rounded-lg px-3.5 py-3 text-sm", toneClass.warning)}
        >
          Create the next academic year and its sections (Classes) before
          placing re-admitted students. It doesn't have to be the current year.
        </p>
      )}
      <QueryState query={list} label="applications" loadingClassName="h-96">
        <DataTable
          table={table}
          toolbar={toolbar}
          isLoading={list.isFetching && !list.data}
          emptyMessage="No applications match these filters."
          onRowClick={(row, event) => {
            const params = { id: row.original.id };
            if (event.metaKey || event.ctrlKey) {
              window.open(`/applications/applications/${params.id}`, "_blank");
              return;
            }
            navigate({ to: "/applications/applications/$id", params });
          }}
          footer={
            <DataTablePagination
              page={state.page}
              pageCount={pageCount}
              onPageChange={changePage}
              summary={`${from}–${to} of ${formatNumber(list.data?.total ?? 0)}`}
            />
          }
        />
      </QueryState>
      {bulkOpen && (
        <StatusChangeDialog
          open
          onOpenChange={setBulkOpen}
          target={`${selectedIds.length} application${selectedIds.length === 1 ? "" : "s"}`}
          statuses={statusItems}
          pending={bulk.isPending}
          onConfirm={(change) => bulk.mutate(change)}
        />
      )}
      {payFor && (
        <MarkPaidDialog
          open
          onOpenChange={(open) => !open && setPayFor(null)}
          applicationIds={payFor.map((row) => row.id)}
          target={
            payFor.length === 1
              ? payFor[0].application_number
              : `${payFor.length} applications`
          }
          onDone={() => {
            const paid = new Set(payFor.map((row) => row.id));
            setSelection((current) =>
              Object.fromEntries(
                Object.entries(current).filter(([id]) => !paid.has(id))
              )
            );
          }}
        />
      )}
      {enrollOpen && (
        <BulkEnrollDialog
          open
          onOpenChange={setEnrollOpen}
          applications={selectedRows}
          onEnrolled={(ids) =>
            setSelection((current) =>
              Object.fromEntries(
                Object.entries(current).filter(([id]) => !ids.includes(id))
              )
            )
          }
        />
      )}
    </Page>
  );
}
