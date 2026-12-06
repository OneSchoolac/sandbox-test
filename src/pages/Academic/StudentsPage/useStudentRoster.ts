import { useSections, useStudents } from "@/api/hooks/useSchool";
import type {
  ApiStudentRow,
  StudentListParams,
  StudentStatusFilter,
} from "@/api/services/schoolService";
import { useDebounced } from "@/hooks/useDebounced";
import { useMemo, useState } from "react";
import type { ClassStructure } from "../shared/school";

export const PAGE_SIZE = 12;

/** Roster tabs. Alumni graduated (latest placement completed); transferred moved out. */
export type RosterTab = "active" | "alumni" | "transferred" | "withdrawn";

const statusOf: Record<RosterTab, StudentStatusFilter> = {
  active: "enrolled",
  alumni: "alumni",
  transferred: "transferred",
  withdrawn: "withdrawn",
};

export type RosterRow = ApiStudentRow & {
  className: string | null;
  sectionName: string | null;
};

const EMPTY: ApiStudentRow[] = [];

/**
 * Students list state (A02.00). The API pages and filters by class, section,
 * group and status, and returns the tab counts under the same filters.
 */
export function useStudentRoster(structure: ClassStructure) {
  const [tab, setTabState] = useState<RosterTab>("active");
  const [classId, setClassIdState] = useState("all");
  const [sectionId, setSectionIdState] = useState("all");
  const [group, setGroupState] = useState("all");
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<"name" | "student_id">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const q = useDebounced(query.trim(), 300) || undefined;

  // Any filter change starts again at page 1.
  const reset =
    <T>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };
  const setTab = reset(setTabState);
  const setSectionId = reset(setSectionIdState);
  const setGroup = reset(setGroupState);
  const setQuery = reset(setQueryState);
  const setClassId = reset((value: string) => {
    setClassIdState(value);
    setSectionIdState("all");
    setGroupState("all");
  });

  const schoolClass = structure.classes.find((item) => item.id === classId);
  // This year's sections only make sense for current students.
  const sectionFilter =
    tab === "active" && sectionId !== "all" ? sectionId : undefined;

  // Every year's sections, to name the class of any placement (alumni and transfers included).
  const allSections = useSections(undefined);
  const placeOf = useMemo(() => {
    const classNames = new Map(
      structure.classes.map((item) => [item.id, item.name])
    );
    return new Map(
      (allSections.data?.items ?? []).map((section) => [
        section.id,
        {
          className: classNames.get(section.class_level_id) ?? null,
          sectionName: section.name,
        },
      ])
    );
  }, [structure.classes, allSections.data]);

  const params: StudentListParams = {
    status: statusOf[tab],
    q,
    class_level_id: schoolClass?.id,
    class_section_id: sectionFilter,
    group: group === "all" ? undefined : group,
    page,
    page_size: PAGE_SIZE,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  const list = useStudents(params);

  const rows = useMemo<RosterRow[]>(
    () =>
      (list.data?.items ?? EMPTY).map((row) => {
        const place = row.enrollment
          ? placeOf.get(row.enrollment.class_section_id)
          : undefined;
        return {
          ...row,
          className: place?.className ?? null,
          sectionName: place?.sectionName ?? null,
        };
      }),
    [list.data, placeOf]
  );
  const total = list.data?.total ?? 0;
  const counts = list.data?.counts;

  // Groups come from the departments of the picked class (else every department).
  const groups = useMemo(() => {
    const departments = schoolClass?.departmentId
      ? structure.departments.filter(
          (dept) => dept.id === schoolClass.departmentId
        )
      : structure.departments;
    return [...new Set(departments.flatMap((dept) => dept.groups))].sort();
  }, [schoolClass, structure.departments]);

  return {
    tab,
    setTab,
    classId,
    setClassId,
    sectionId,
    setSectionId,
    group,
    setGroup,
    query,
    setQuery,
    page,
    setPage,
    sortBy,
    setSortBy: reset(setSortBy),
    sortOrder,
    setSortOrder: reset(setSortOrder),
    schoolClass,
    groups,
    rows,
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    /** Tab counts under the class, group and search filters. */
    counts: {
      active: counts?.enrolled,
      alumni: counts?.alumni,
      transferred: counts?.transferred,
      withdrawn: counts?.withdrawn,
    } as Partial<Record<RosterTab, number>>,
    genders: list.data?.genders,
    isFiltered: classId !== "all" || group !== "all" || !!query.trim(),
    clear: () => {
      setClassId("all");
      setGroupState("all");
      setQuery("");
    },
    state: list,
  };
}

export type StudentRoster = ReturnType<typeof useStudentRoster>;
