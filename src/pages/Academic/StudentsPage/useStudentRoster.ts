import {
  useAcademicYears,
  useSections,
  useStudents,
} from "@/api/hooks/useSchool";
import type {
  ApiStudentRow,
  StudentListParams,
  StudentStatusFilter,
} from "@/api/services/schoolService";
import { useDebounced } from "@/hooks/useDebounced";
import { useMemo, useState } from "react";
import type { ClassStructure } from "../shared/school";

export const PAGE_SIZE = 12;

/**
 * Roster tabs for the session picked in the top bar. Students: everyone placed in
 * the session, still enrolled or decided at year end (the decision shows in its
 * own column). Alumni / Transferred / Withdrawn: left in that session.
 */
export type RosterTab = "students" | "alumni" | "transferred" | "withdrawn";

const statusOf: Record<RosterTab, StudentStatusFilter> = {
  students: "session",
  alumni: "alumni",
  transferred: "transferred",
  withdrawn: "withdrawn",
};

export type StudentSortBy = NonNullable<StudentListParams["sort_by"]>;

export type RosterRow = ApiStudentRow & {
  className: string | null;
  sectionName: string | null;
  /** Session of the shown placement. */
  yearName: string | null;
};

const EMPTY: ApiStudentRow[] = [];

/**
 * Students list state (A02.00). The API pages and filters by class, section,
 * group and status, and returns the tab counts under the same filters.
 */
export function useStudentRoster(structure: ClassStructure) {
  const [tab, setTabState] = useState<RosterTab>("students");
  const [classId, setClassIdState] = useState("all");
  const [sectionId, setSectionIdState] = useState("all");
  const [group, setGroupState] = useState("all");
  const [query, setQueryState] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<StudentSortBy>("roll");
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

  // A new session starts on page 1 with no section (sections belong to a year).
  const yearId = structure.year?.id;
  const [seenYear, setSeenYear] = useState(yearId);
  if (seenYear !== yearId) {
    setSeenYear(yearId);
    setPage(1);
    setSectionIdState("all");
  }

  const schoolClass = structure.classes.find((item) => item.id === classId);
  // The session's sections only hold its students tab.
  const sectionFilter =
    tab === "students" && sectionId !== "all" ? sectionId : undefined;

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
    academic_year_id: structure.year?.id,
    q,
    class_level_id: schoolClass?.id,
    class_section_id: sectionFilter,
    group: group === "all" ? undefined : group,
    page,
    page_size: PAGE_SIZE,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  const list = useStudents(params, !!structure.year);
  const years = useAcademicYears();
  const yearNames = useMemo(
    () =>
      new Map((years.data?.items ?? []).map((year) => [year.id, year.name])),
    [years.data]
  );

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
          yearName: row.enrollment
            ? (yearNames.get(row.enrollment.academic_year_id) ?? null)
            : null,
        };
      }),
    [list.data, placeOf, yearNames]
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
    /** Roll header click: sort by roll ascending, or flip when already by roll. */
    toggleRollSort: () => {
      if (sortBy === "roll") setSortOrder(sortOrder === "asc" ? "desc" : "asc");
      else {
        setSortBy("roll");
        setSortOrder("asc");
      }
      setPage(1);
    },
    schoolClass,
    groups,
    rows,
    total,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    /** Tab counts under the class, group and search filters. */
    counts: {
      students: counts?.session,
      alumni: counts?.alumni,
      transferred: counts?.transferred,
      withdrawn: counts?.withdrawn,
    } as Partial<Record<RosterTab, number>>,
    genders: list.data?.genders,
    /** Students still placed in a session before the current one, with no year-end decision. */
    earlierUndecided: counts?.pending ?? 0,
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
