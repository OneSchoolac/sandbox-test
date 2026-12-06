import { apiClient } from "@/api/clients/apiClient";
import { homeFor } from "@/api/hooks/useMe";
import { AuthContext } from "@/context/AuthProvider";
import type { Me } from "@/types/auth";
import { useContext, useEffect, useState } from "react";

type Role = "owner" | "admin" | "teacher" | "student" | "guardian";
type Institute = { id: string; name: string };
type Account = { membership_id: string; name: string; email: string };
const roles: Role[] = ["owner", "admin", "teacher", "student", "guardian"];
const fieldClass = "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900";

/** Isolated development widget. The server owns selection and session creation. */
export default function DevUserSwitcher() {
  const { me } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("owner");
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [instituteId, setInstituteId] = useState("");
  const [instituteSearch, setInstituteSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<Account[]>([]);
  const [showMore, setShowMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || role === "owner") return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      apiClient.get<Institute[]>("/devtools/institutes", {
        params: { role, q: instituteSearch, limit: showMore ? 20 : 5 },
      }).then(({ data }) => {
        if (!cancelled) setInstitutes(data);
      }).catch(() => {
        if (!cancelled) setError("Enable DEV_USER_SWITCHER_ENABLED in the API settings.");
      });
    }, 150);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [open, role, instituteSearch, showMore]);

  useEffect(() => {
    if (!open || (role !== "owner" && !instituteId)) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      apiClient.get<Account[]>("/devtools/users", {
        params: { role, institute_id: instituteId || undefined,
          q: userSearch, limit: showMore ? 20 : 5 },
      }).then(({ data }) => {
        if (!cancelled) { setUsers(data); setError(""); }
      }).catch(() => {
        if (!cancelled) setError("Enable DEV_USER_SWITCHER_ENABLED in the API settings.");
      });
    }, 150);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [open, role, instituteId, userSearch, showMore]);

  const chooseRole = (next: Role) => {
    setRole(next);
    setInstituteId("");
    setInstituteSearch("");
    setUserSearch("");
    setInstitutes([]);
    setUsers([]);
    setShowMore(false);
    setError("");
  };

  const switchUser = async (membershipId: string) => {
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.post<{ me: Me }>("/devtools/switch", {
        membership_id: membershipId,
      });
      // A hard navigation discards every prior account's cached tenant data.
      window.location.assign(homeFor(data.me));
    } catch {
      setError("Could not sign in to this account. Refresh the list and try again.");
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-72 rounded-lg border border-dashed border-slate-400 bg-white text-slate-900 shadow-xl">
      <button type="button" onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">
        <span>Dev user switcher</span><span aria-hidden>{open ? "−" : "+"}</span>
      </button>
      {open && <div className="max-h-[70vh] space-y-3 overflow-y-auto border-t border-dashed border-slate-300 p-3 text-sm">
        <div className="text-xs text-slate-600">Current: {me ? `${me.user.name} · ${me.role}` : "Signed out"}</div>
        <label className="block space-y-1"><span className="text-xs font-medium">Role</span>
          <select className={fieldClass} value={role} onChange={(event) => chooseRole(event.target.value as Role)}>
            {roles.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
          </select>
        </label>
        {role !== "owner" && <div className="space-y-1">
          <label htmlFor="dev-institute-search" className="text-xs font-medium">Institute</label>
          <input id="dev-institute-search" className={fieldClass} value={instituteSearch}
            onChange={(event) => setInstituteSearch(event.target.value)} placeholder="Search institutes" />
          <div className="max-h-36 overflow-y-auto rounded border border-slate-200">
            {institutes.map((institute) => <button type="button" key={institute.id}
              className={`block w-full px-2 py-1.5 text-left hover:bg-slate-100 ${instituteId === institute.id ? "bg-blue-100" : ""}`}
              onClick={() => { setInstituteId(institute.id); setUsers([]); setUserSearch(""); }}>
              {institute.name}
            </button>)}
            {institutes.length === 0 && <p className="p-2 text-xs text-slate-500">No institutes found</p>}
          </div>
        </div>}
        {(role === "owner" || instituteId) && <div className="space-y-1">
          <label htmlFor="dev-user-search" className="text-xs font-medium">{role[0].toUpperCase() + role.slice(1)} accounts</label>
          <input id="dev-user-search" className={fieldClass} value={userSearch}
            onChange={(event) => setUserSearch(event.target.value)} placeholder="Search name or email" />
          <div className="max-h-44 overflow-y-auto rounded border border-slate-200">
            {users.map((user) => <button type="button" key={user.membership_id} disabled={busy}
              onClick={() => switchUser(user.membership_id)}
              className="block w-full border-b border-slate-100 px-2 py-1.5 text-left hover:bg-blue-50 disabled:opacity-50">
              <span className="block font-medium">{user.name}</span>
              <span className="block truncate text-xs text-slate-500">{user.email}</span>
            </button>)}
            {users.length === 0 && <p className="p-2 text-xs text-slate-500">No accounts found</p>}
          </div>
        </div>}
        <button type="button" onClick={() => setShowMore(!showMore)}
          className="text-xs font-medium text-blue-700 underline">
          {showMore ? "Show recent 5" : "Show up to 20"}
        </button>
        {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      </div>}
    </div>
  );
}
