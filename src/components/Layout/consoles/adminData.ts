import { queryClient } from "@/api/queryClient";
import { schoolKeys } from "@/api/hooks/useSchool";
import type { ApiStudentRow, ApiTeacherPage } from "@/api/services/schoolService";
import type { ConsoleSearchResult } from "./type";

const initials = (name: string) =>
  name.split(/\\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");

function cached<T>(prefix: readonly unknown[]): T[] {
  return queryClient.getQueriesData<T>({ queryKey: prefix })
    .map(([, data]) => data)
    .filter((data): data is T => data !== undefined);
}

export function searchAdminConsole(query: string): ConsoleSearchResult[] {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return [];
  const results: ConsoleSearchResult[] = [];
  const seen = new Set<string>();
  const add = (result: ConsoleSearchResult) => {
    if (seen.has(result.id)) return;
    seen.add(result.id);
    results.push(result);
  };

  for (const page of cached<{ items: ApiStudentRow[] }>([...schoolKeys.students, "list"])) {
    for (const row of page.items) {
      const student = row.student;
      const name = [student.given_name, student.middle_name, student.family_name].filter(Boolean).join(" ");
      const subtitle = [student.admission_number ? `Admission no. ${student.admission_number}` : null, row.enrollment?.roll_number != null ? `Roll ${row.enrollment.roll_number}` : null].filter(Boolean).join(" · ") || "Student";
      if (!`${name} ${subtitle}`.toLocaleLowerCase().includes(term)) continue;
      add({ id: `student-${student.id}`, title: name, subtitle, kind: "Student", initials: initials(name), tone: "brand", href: `/students/${student.id}` });
    }
  }

  for (const page of cached<ApiTeacherPage>([...schoolKeys.teachers, "list"])) {
    for (const teacher of page.items) {
      const subtitle = [teacher.employee_number, teacher.designation].filter(Boolean).join(" · ");
      if (!`${teacher.name} ${subtitle}`.toLocaleLowerCase().includes(term)) continue;
      add({ id: `teacher-${teacher.id}`, title: teacher.name, subtitle: subtitle || "Teacher", kind: "Teacher", initials: initials(teacher.name), tone: "purple", href: `/teachers/${teacher.id}` });
    }
  }

  return results.slice(0, 8);
}
