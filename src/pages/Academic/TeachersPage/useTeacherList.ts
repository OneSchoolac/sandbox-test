import { useTeachers } from "@/api/hooks/useSchool";
import type {
  TeacherListParams,
  TeacherStatus,
} from "@/api/services/schoolService";
import { useDebounced } from "@/hooks/useDebounced";
import { useState } from "react";

export const PAGE_SIZE = 10;

/** Status tab, department, designation and search for the teachers list (A03.00), paged by the API. */
export function useTeacherList() {
  const [status, setStatusState] = useState<TeacherStatus>("active");
  const [department, setDepartmentState] = useState("all");
  const [designation, setDesignationState] = useState("all");
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<"name" | "designation">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const q = useDebounced(query.trim(), 300) || undefined;

  const reset =
    <T>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  /** Filters shared by the table and the export. */
  const filters: Omit<TeacherListParams, "page" | "page_size"> = {
    q,
    department_id: department === "all" ? undefined : department,
    designation: designation === "all" ? undefined : designation,
    status,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  // The response carries the tab counts (under the same filters) and the designations.
  const list = useTeachers({ ...filters, page, page_size: PAGE_SIZE });
  const total = list.data?.total ?? 0;

  return {
    status,
    setStatus: reset(setStatusState),
    department,
    setDepartment: reset(setDepartmentState),
    designation,
    setDesignation: reset(setDesignationState),
    designations: list.data?.designations ?? [],
    query,
    setQuery: reset(setQueryState),
    page,
    setPage,
    sortBy,
    setSortBy: reset(setSortBy),
    sortOrder,
    setSortOrder: reset(setSortOrder),
    list,
    filters,
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    counts: (list.data?.counts ?? {}) as Partial<Record<TeacherStatus, number>>,
    isFiltered: department !== "all" || designation !== "all" || !!query.trim(),
    clear: () => {
      setDepartmentState("all");
      setDesignationState("all");
      setQueryState("");
      setPage(1);
    },
  };
}

export type TeacherList = ReturnType<typeof useTeacherList>;
