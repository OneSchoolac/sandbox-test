import Button from "@/components/common/Button";
import { FilterTabs } from "@/components/FilterTabs";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { ProgressBar } from "@/components/ProgressBar";
import { StatCard } from "@/components/StatCard";
import { useUserAccounts } from "@/components/UserAccounts/store";
import { roleMeta, type AccountRole } from "@/components/UserAccounts/type";
import { UsersTable } from "@/components/UserAccounts/UsersTable";
import { AuthContext } from "@/context/AuthProvider";
import { toneTextClass } from "@/lib/tones";
import { IconUserPlus } from "@tabler/icons-react";
import { useContext, useState } from "react";
import { CreateUserDialog } from "./components/CreateUserDialog";

const API_BASE = "/users";
// "Staff" has no plural.
const plural = (role: AccountRole) =>
  role === "staff" ? "Staff" : `${roleMeta[role].label}s`;

const SEAT_ROLES: AccountRole[] = [
  "admin",
  "teacher",
  "staff",
  "student",
  "guardian",
];

// PRD identity/06 · Admin › Users (Figma 66:14676). The tenant comes from the
// session; the table is shared with the Owner's Institute › Users tab.
export default function UsersPage() {
  const { me, can } = useContext(AuthContext);
  const accounts = useUserAccounts(API_BASE);
  const [role, setRole] = useState<AccountRole | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [session, setSession] = useState(0);
  const guardianOn = me?.features?.guardianDashboard ?? true;
  const roles = SEAT_ROLES.filter((r) => r !== "guardian" || guardianOn);

  const tabs = [
    { value: "all" as const, label: "All", count: accounts.length },
    ...roles.map((r) => ({
      value: r,
      label: plural(r),
      count: accounts.filter((a) => a.role === r).length,
    })),
  ];

  return (
    <Page>
      <PageHeader
        title="Users"
        description="Create sign-in accounts. Everyone uses the one OneSchool login page; their role decides which dashboard opens."
        actions={
          can("users:manage") && (
            <Button
              size="lg"
              onClick={() => {
                setSession((n) => n + 1);
                setCreateOpen(true);
              }}
            >
              <IconUserPlus />
              Create user
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 @5xl/main:grid-cols-5">
        {roles.map((r) => {
          const seat = me?.seats?.[r];
          if (!seat) return null;
          const full = seat.limit !== null && seat.used >= seat.limit;
          return (
            <StatCard
              key={r}
              label={plural(r)}
              value={
                seat.limit === null ? seat.used : `${seat.used} / ${seat.limit}`
              }
              tone={roleMeta[r].tone}
              hint={
                seat.limit === null ? (
                  r === "staff" ? (
                    "Office and admission desk"
                  ) : (
                    "Unlimited on your plan"
                  )
                ) : (
                  <span className="grid gap-2">
                    <ProgressBar
                      value={(seat.used / seat.limit) * 100}
                      label={`${roleMeta[r].label} seats used`}
                      size="sm"
                    />
                    <span className={full ? toneTextClass.warning : undefined}>
                      {full
                        ? "Limit reached · upgrade in Settings"
                        : `${seat.limit - seat.used} more allowed`}
                    </span>
                  </span>
                )
              }
            />
          );
        })}
      </div>

      <FilterTabs value={role} onValueChange={setRole} items={tabs} />
      <UsersTable
        apiBase={API_BASE}
        instituteName={me?.institute?.name ?? "your school"}
        role={role}
      />

      {createOpen && (
        <CreateUserDialog
          key={session}
          open={createOpen}
          onOpenChange={setCreateOpen}
          apiBase={API_BASE}
        />
      )}
    </Page>
  );
}
