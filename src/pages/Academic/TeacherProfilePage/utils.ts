import type { ApiTeacherDetail } from "@/api/services/schoolService";
import { sectionTitle, type ClassStructure } from "../shared/school";

/** Header facts shared by the admin profile and the teacher's own /my-profile. */
export function profileFacts(detail: ApiTeacherDetail, structure: ClassStructure) {
  const { teacher, assignments } = detail;
  const classTeacherOf =
    structure.classes
      .flatMap((item) =>
        item.sections
          .filter((section) => section.class_teacher_profile_id === teacher.id)
          .map((section) => sectionTitle(item.name, section.name))
      )
      .join(", ") || undefined;
  const departmentNames = teacher.department_ids
    .map((id) => structure.departments.find((dept) => dept.id === id)?.name)
    .filter(Boolean)
    .join(", ");
  // The subject taught most often, next to the designation.
  const counts = new Map<string, { name: string; count: number }>();
  for (const item of assignments) {
    const entry = counts.get(item.subject_id) ?? { name: item.subject_name, count: 0 };
    counts.set(item.subject_id, { ...entry, count: entry.count + 1 });
  }
  const mainSubject = [...counts.values()].sort((a, b) => b.count - a.count)[0]?.name;
  return { classTeacherOf, departmentNames, mainSubject };
}
