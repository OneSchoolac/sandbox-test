import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import {
  DataTableHeading,
  DataTableSummary,
} from "@/components/DataTable/DataTableHeading";
import { ProgressBar } from "@/components/ProgressBar";
import { SearchInput } from "@/components/SearchInput";
import { UsersTable } from "@/components/UserAccounts/UsersTable";
import { cn } from "@/lib/utils";
import { IconShieldOff } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import {
  useInstituteDetail,
  useInstituteOverview,
} from "@/api/hooks/usePlatform";
import type { Institute } from "../../InstitutesPage/type";
import type { UserRole } from "../type";
import { useLoginRecords } from "../useDetailData";
import { LoginHistoryTable } from "./LoginHistoryTable";

const n = new Intl.NumberFormat("en-US").format;

// Figma 01.1.01 · Users & activity, plus the institute's sign-in accounts with
// row actions (PRD identity/06) and "View as user" (docs/auth/08).
export function UsersTab({ institute }: { institute: Institute }) {
  const supportAccess = useInstituteDetail(institute.id).data?.support_access ?? true;
  const overview = useInstituteOverview(institute.id).data;
  const { records: logins } = useLoginRecords(institute.id, 1);
  const signInsToday = logins.filter((record) => record.day === "today").length;
  const [role, setRole] = useState<UserRole | "all">("all");
  const [query, setQuery] = useState("");

  const roles = overview?.roles;
  const roleStats: { role: UserRole | "all"; label: string; value: number; hint: string }[] = [
    {
      role: "all",
      label: "All users",
      value: roles ? Object.values(roles).reduce((a, b) => a + b, 0) : 0,
      hint: `${institute.onlineNow} online now`,
    },
    { role: "admin", label: "Admins", value: roles?.admin ?? 0, hint: "Accounts" },
    { role: "teacher", label: "Teachers", value: roles?.teacher ?? 0, hint: "Accounts" },
    { role: "student", label: "Students", value: roles?.student ?? 0, hint: "With accounts" },
    { role: "guardian", label: "Guardians", value: roles?.guardian ?? 0, hint: "With accounts" },
  ];
  const usage = (overview?.usage ?? []).map((item) => ({
    label: item.label,
    value: item.count,
    by: item.users ? `by ${item.users} people` : "Not used yet",
  }));
  const usageMax = Math.max(1, ...usage.map((item) => item.value));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logins.filter(
      (record) =>
        record.day === "today" &&
        (role === "all" || record.role === role) &&
        (!q || record.name.toLowerCase().includes(q))
    );
  }, [logins, role, query]);

  return (
    <div className="flex flex-col gap-6">
      {/* Role tiles double as the table's role filter. */}
      <div
        role="group"
        aria-label="Filter by role"
        className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5"
      >
        {roleStats.map((stat) => {
          const selected = role === stat.role;
          return (
            <button
              key={stat.role}
              type="button"
              aria-pressed={selected}
              onClick={() => setRole(stat.role)}
              className={cn(
                "bg-card hover:border-foreground/20 focus-visible:ring-ring/50 flex flex-col gap-1 rounded-xl border p-5 text-left shadow-xs outline-none focus-visible:ring-[3px]",
                selected && "border-ring ring-ring ring-1"
              )}
            >
              <span className="text-muted-foreground text-sm">
                {stat.label}
              </span>
              <span className="text-2xl font-bold tabular-nums">
                {n(stat.value)}
              </span>
              <span className="text-muted-foreground text-xs">{stat.hint}</span>
            </button>
          );
        })}
      </div>

      {!supportAccess && (
        <p className="bg-muted text-muted-foreground flex items-center gap-2 rounded-lg px-4 py-3 text-sm">
          <IconShieldOff className="size-4.5 shrink-0" />
          {institute.name} has turned off OneSchool support access, so "View as
          user" isn't available. Their admin can turn it on in Settings.
        </p>
      )}

      <UsersTable
        apiBase={`/platform/institutes/${institute.id}/users`}
        instituteName={institute.name}
        role={role}
        canViewAs={supportAccess}
        returnTo={`/institutes/${institute.id}?tab=users`}
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <LoginHistoryTable
          rows={rows}
          toolbar={
            <>
              <DataTableHeading title="Login & logout history" />
              <div className="flex flex-wrap gap-3">
                <SearchInput
                  placeholder="Search a user"
                  aria-label="Search sign-ins by user"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="w-full sm:w-56"
                />
              </div>
            </>
          }
          footer={
            <DataTableSummary>
              Showing {rows.length} of {signInsToday} sign-ins today
            </DataTableSummary>
          }
        />

        <Card className="gap-5 py-6 shadow-xs">
          <CardHeader className="gap-1">
            <CardTitle className="text-base">How they use OneSchool</CardTitle>
            <CardDescription>This session, from the activity log</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {usage.map((item) => (
              <div key={item.label} className="flex flex-col gap-2">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="font-semibold tabular-nums">
                    {n(item.value)}
                  </span>
                </div>
                <ProgressBar
                  size="sm"
                  value={(item.value / usageMax) * 100}
                  label={item.label}
                />
                <span className="text-muted-foreground text-xs">{item.by}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
