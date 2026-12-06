import { DataTableHeading } from "@/components/DataTable/DataTableHeading";
import DataTable from "@/components/DataTable";
import { DataTablePagination } from "@/components/DataTable/DataTablePagination";
import { SortControls } from "@/components/DataTable/SortControls";
import { FilterSelect } from "@/components/FilterSelect";
import { SearchInput } from "@/components/SearchInput";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { accountColumns } from "./columns";
import { DisableDialog } from "./DisableDialog";
import { LoginHistorySheet } from "./LoginHistorySheet";
import type { AccountDialogKind } from "./RowActions";
import { QueryState } from "@/components/QueryState";
import { useUserAccounts, useUserAccountsQuery } from "./store";
import type { AccountRole, UserAccount } from "./type";
import { ViewAsUserDialog } from "./ViewAsUserDialog";

const PAGE_SIZE = 8;

const statusOptions = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invite sent" },
  { value: "disabled", label: "Disabled" },
];

type UsersTableProps = {
  /** e.g. `/platform/institutes/{id}/users` (Owner) or `/users` (Admin). */
  apiBase: string;
  instituteName: string;
  /** Role filter owned by the page (role tiles or tabs). */
  role: AccountRole | "all";
  /** Owner "View as user" is allowed here (support access on). */
  canViewAs?: boolean;
  /** Where "View as user" → Stop returns. */
  returnTo?: string;
};

// PRD identity/06 · accounts table with row actions, shared by the Owner's
// Institute › Users tab and Admin › Users.
export function UsersTable({
  apiBase,
  instituteName,
  role,
  canViewAs = false,
  returnTo = "/",
}: UsersTableProps) {
  const accounts = useUserAccounts(apiBase);
  const accountsQuery = useUserAccountsQuery(apiBase);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<"name" | "role" | "status">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // One overlay at a time, fresh state per open.
  const [dialog, setDialog] = useState<{
    kind: AccountDialogKind;
    account: UserAccount;
  }>();
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const columns = useMemo(
    () =>
      accountColumns({
        apiBase,
        canViewAs,
        onOpen: (kind, account) => {
          setDialog({ kind, account });
          setSession((count) => count + 1);
          setOpen(true);
        },
      }),
    [apiBase, canViewAs]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter(
      (account) =>
        (role === "all" || account.role === role) &&
        (status === "all" || account.status === status) &&
        (!q ||
          account.name.toLowerCase().includes(q) ||
          account.email.includes(q))
    ).sort((a, b) => {
      const result = a[sortBy].localeCompare(b[sortBy], undefined, { sensitivity: "base" });
      return sortOrder === "asc" ? result : -result;
    });
  }, [accounts, role, status, query, sortBy, sortOrder]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  // Stable `data`: a new array each render makes the table reset its page
  // index, which re-renders forever.
  const pageRows = useMemo(
    () => rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    [rows, current]
  );

  const table = useReactTable({
    data: pageRows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
  });

  // The open dialog follows the store (e.g. status after Enable).
  const target =
    dialog && accounts.find((account) => account.id === dialog.account.id);
  const activeAdmins = accounts.filter(
    (account) => account.role === "admin" && account.status === "active"
  ).length;
  const viewAsTarget =
    target && target.role !== "student"
      ? { ...target, role: target.role }
      : undefined;

  return (
    <>
      <QueryState query={accountsQuery} label="user accounts"><DataTable
        table={table}
        className="[&_td:first-child]:bg-card [&_th:first-child]:bg-muted [&_td:first-child]:sticky [&_td:first-child]:left-0 [&_td:first-child]:z-1 [&_th:first-child]:sticky [&_th:first-child]:left-0 [&_th:first-child]:z-1"
        toolbar={
          <>
            <DataTableHeading title="Accounts" />
            <div className="flex flex-wrap gap-3">
              <SortControls value={sortBy} onValueChange={(value) => { setSortBy(value); setPage(1); }} order={sortOrder} onOrderChange={(value) => { setSortOrder(value); setPage(1); }} options={[{ value: "name", label: "Name" }, { value: "role", label: "Role" }, { value: "status", label: "Status" }]} />
              <FilterSelect
                label="Status"
                value={status}
                onValueChange={(value) => {
                  setStatus(value);
                  setPage(1);
                }}
                options={statusOptions}
              />
              <SearchInput
                placeholder="Name or email"
                aria-label="Search accounts by name or email"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                className="w-full sm:w-56"
              />
            </div>
          </>
        }
        footer={
          rows.length === 0 ? (
            <div className="text-muted-foreground border-t px-6 py-4 text-sm">
              No accounts match.{" "}
              <button
                type="button"
                className="text-ring font-semibold hover:underline"
                onClick={() => {
                  setStatus("all");
                  setQuery("");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <DataTablePagination
              page={current}
              pageCount={pageCount}
              onPageChange={setPage}
              summary={`Showing ${(current - 1) * PAGE_SIZE + 1}–${Math.min(
                current * PAGE_SIZE,
                rows.length
              )} of ${rows.length} accounts`}
            />
          )
        }
      /></QueryState>

      {target && dialog.kind === "history" && (
        <LoginHistorySheet
          open={open}
          onOpenChange={setOpen}
          key={session}
          account={target}
          instituteName={instituteName}
          apiBase={apiBase}
        />
      )}
      {target && dialog.kind === "disable" && (
        <DisableDialog
          open={open}
          onOpenChange={setOpen}
          key={session}
          apiBase={apiBase}
          account={target}
          instituteName={instituteName}
          activeAdmins={activeAdmins}
        />
      )}
      {viewAsTarget && dialog?.kind === "viewAs" && (
        <ViewAsUserDialog
          open={open}
          onOpenChange={setOpen}
          key={session}
          account={viewAsTarget}
          instituteName={instituteName}
          returnTo={returnTo}
        />
      )}
    </>
  );
}
