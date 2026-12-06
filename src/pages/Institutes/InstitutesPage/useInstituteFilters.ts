import { useMemo, useState } from "react";
import { useInstitutesQuery } from "../shared/store";
import type { Institute, InstituteStatus } from "./type";

export type StatusFilter = InstituteStatus | "all";

function makeTests(status: StatusFilter, division: string, plan: string, q: string) {
  return {
    status: (row: Institute) => status === "all" || row.status === status,
    division: (row: Institute) => division === "all" || row.division === division,
    plan: (row: Institute) => plan === "all" || row.plan === plan,
    query: (row: Institute) =>
      !q ||
      row.name.toLowerCase().includes(q) ||
      row.eiin.includes(q) ||
      row.district.toLowerCase().includes(q),
  };
}

/**
 * Tab, search, division and plan filters for the institutes list.
 *
 * The API returns every visible institute (≤ 200 today, docs/adr/0001), so
 * filtering stays in the browser and is instant. The API also filters
 * server-side (`/platform/institutes?q=&status=…`) for when the list grows.
 */
export function useInstituteFilters() {
  const { query: listQuery, institutes: rows } = useInstitutesQuery();
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("all");
  const [plan, setPlan] = useState("all");

  const q = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    const test = makeTests(status, division, plan, q);
    return rows.filter(
      (row) =>
        test.status(row) && test.division(row) && test.plan(row) && test.query(row)
    );
  }, [rows, status, division, plan, q]);

  // Each control's counts ignore its own filter, so its options stay useful.
  const counts = useMemo(() => {
    const test = makeTests(status, division, plan, q);
    const byStatus: Record<StatusFilter, number> = {
      all: 0,
      active: 0,
      trial: 0,
      suspended: 0,
    };
    const byDivision: Record<string, number> = {};
    for (const row of rows) {
      if (!test.query(row) || !test.plan(row)) continue;
      if (test.division(row)) {
        byStatus.all += 1;
        byStatus[row.status] += 1;
      }
      if (test.status(row) && row.division) {
        byDivision[row.division] = (byDivision[row.division] ?? 0) + 1;
      }
    }
    return { status: byStatus, division: byDivision };
  }, [rows, status, division, plan, q]);

  const isFiltered =
    status !== "all" || division !== "all" || plan !== "all" || !!query.trim();

  const reset = () => {
    setStatus("all");
    setQuery("");
    setDivision("all");
    setPlan("all");
  };

  return {
    listQuery,
    rows,
    status,
    setStatus,
    query,
    setQuery,
    division,
    setDivision,
    plan,
    setPlan,
    filtered,
    counts,
    isFiltered,
    reset,
  };
}

export type InstituteFilters = ReturnType<typeof useInstituteFilters>;
