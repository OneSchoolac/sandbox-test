import {
  bulkApplicationStatus,
  exportApplications,
  listAdmissionForms,
  listStatuses,
  type Application,
} from "@/api/services/admissionsService";
import { errorMessage } from "@/api/errors";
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
import { IconDownload, IconX } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCoreRowModel,
  useReactTable,
  type RowSelectionState,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { StatusChangeDialog } from "../shared/StatusChangeDialog";
import { describeSms } from "../shared/utils";
import { getApplicationColumns } from "./parts/columns";
import { PAGE_SIZE, useApplicationList } from "./useApplicationList";

const EMPTY: Application[] = [];
const formatNumber = new Intl.NumberFormat("en-US").format;

/**
 * Admission management (PRD 04, pilot D13): status chips with counts, search,
 * form / scheduled day / fee filters, bulk status change and CSV export.
 */
export default function ApplicationsPage() {
  const { can } = useAuth();
  const canUpdate = can("admissions:update");
  const queryClient = useQueryClient();
  const state = useApplicationList();
  const { list } = state;
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [bulkOpen, setBulkOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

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
    () => getApplicationColumns(statusItems, canUpdate),
    [statusItems, canUpdate]
  );
  const table = useReactTable({
    data: list.data?.items ?? EMPTY,
    columns,
    manualPagination: true,
    getRowId: (row) => row.id,
    enableRowSelection: (row) => row.original.status !== "converted",
    state: { rowSelection: selection },
    onRowSelectionChange: setSelection,
    getCoreRowModel: getCoreRowModel(),
  });
  const selectedIds = Object.keys(selection).filter((id) => selection[id]);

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
    ...(forms.data?.items ?? []).map((form) => ({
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
        title="Admission Management"
        description="Review applications, call applicants for a test or parent meeting, record the form fee and enroll accepted applicants."
        actions={
          <Button variant="outline" onClick={download} disabled={exporting}>
            <IconDownload />
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
        }
      />
      <QueryState query={list} label="applications" loadingClassName="h-96">
        <DataTable
          table={table}
          toolbar={toolbar}
          isLoading={list.isFetching && !list.data}
          emptyMessage="No applications match these filters."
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
    </Page>
  );
}
