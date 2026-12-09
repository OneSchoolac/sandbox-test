import { useCurrentYear, useSections, useTeachingOverview } from "@/api/hooks/useSchool";
import type { TeachingClass } from "@/api/services/schoolService";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { placeName } from "@/utils/sections";
import { IconBook2, IconChevronRight, IconSchool, IconUsersGroup } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

function className(item: TeachingClass) {
  return placeName(item.class_name, item.section_name);
}

/** Card linking to the class page once the section's class is known. */
function ClassCard({ item, classId }: { item: TeachingClass; classId?: string }) {
  const card = (
    <article className="bg-card h-full rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1 text-base font-semibold">
            {className(item)}
            {classId && <IconChevronRight className="text-muted-foreground size-4" aria-hidden />}
          </h3>
          {item.department_name && (
            <p className="text-muted-foreground mt-1 text-sm">{item.department_name}</p>
          )}
        </div>
        {item.is_class_teacher && <StatusBadge tone="brand">Class teacher</StatusBadge>}
      </div>
      <p className="text-muted-foreground mt-4 flex items-center gap-2 text-sm">
        <IconUsersGroup className="size-4" aria-hidden />
        {item.student_count} {item.student_count === 1 ? "student" : "students"}
      </p>
      <div className="mt-4 border-t pt-4">
        <p className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
          <IconBook2 className="size-4" aria-hidden /> Subjects you teach
        </p>
        {item.subjects.length ? (
          <ul className="mt-2 flex flex-wrap gap-2">
            {item.subjects.map((subject) => (
              <li key={subject.id} className="bg-muted rounded-md px-2.5 py-1 text-sm">
                {subject.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground mt-2 text-sm">No subject assigned in this class.</p>
        )}
      </div>
    </article>
  );
  if (!classId) return card;
  return (
    <Link
      to="/classes/$classId"
      params={{ classId }}
      search={{ section: item.section_id }}
      className="hover:[&>article]:bg-muted/40 focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-2"
    >
      {card}
    </Link>
  );
}

export default function MyClassesPage() {
  const query = useTeachingOverview();
  const overview = query.data;
  const { year } = useCurrentYear();
  const sections = useSections(year?.id, !!year);
  const classOf = new Map(
    (sections.data?.items ?? []).map((section) => [section.id, section.class_level_id])
  );
  const classTeacherCount = overview?.classes.filter((item) => item.is_class_teacher).length ?? 0;

  return (
    <Page>
      <PageHeader
        title="My classes"
        description={overview?.year
          ? `Your teaching and class-teacher assignments for ${overview.year.name}.`
          : "Your teaching and class-teacher assignments for the current academic year."}
      />
      <QueryState query={query} label="teaching assignments" loadingClassName="h-64">
        {!overview?.year ? (
          <div className="bg-card rounded-xl border p-8 text-center text-sm text-muted-foreground">
            No current academic year is set up yet.
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="bg-card rounded-xl border p-5"><p className="text-muted-foreground text-sm">My classes</p><p className="mt-2 text-2xl font-semibold">{overview.classes.length}</p></div>
              <div className="bg-card rounded-xl border p-5"><p className="text-muted-foreground text-sm">Class teacher of</p><p className="mt-2 text-2xl font-semibold">{classTeacherCount}</p></div>
              <div className="bg-card rounded-xl border p-5"><p className="text-muted-foreground text-sm">Departments headed</p><p className="mt-2 text-2xl font-semibold">{overview.departments.length}</p></div>
            </div>

            <section aria-labelledby="teaching-heading">
              <h2 id="teaching-heading" className="mb-3 text-lg font-semibold">Teaching & class-teacher duties</h2>
              {overview.classes.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {overview.classes.map((item) => <ClassCard key={item.section_id} item={item} classId={classOf.get(item.section_id)} />)}
                </div>
              ) : (
                <div className="bg-card rounded-xl border p-8 text-center text-sm text-muted-foreground">
                  No classes are assigned to you for {overview.year.name} yet.
                </div>
              )}
            </section>

            {overview.departments.map((department) => (
              <section key={department.id} aria-labelledby={`department-${department.id}`}>
                <div className="mb-3 flex items-center gap-2">
                  <IconSchool className="text-muted-foreground size-5" aria-hidden />
                  <h2 id={`department-${department.id}`} className="text-lg font-semibold">{department.name} teachers</h2>
                  <StatusBadge tone="brand">Department head</StatusBadge>
                </div>
                {department.teachers.length ? (
                  <div className="bg-card overflow-hidden rounded-xl border">
                    <ul className="divide-y">
                      {department.teachers.map((teacher) => (
                        <li key={teacher.id} className="grid gap-3 p-5 md:grid-cols-[minmax(12rem,1fr)_2fr]">
                          <div>
                            <p className="font-semibold">{teacher.name}</p>
                            <p className="text-muted-foreground text-sm">{teacher.designation || "Teacher"}{teacher.employment_status === "leave" ? " · On leave" : ""}</p>
                          </div>
                          <div>
                            {teacher.classes.length ? (
                              <ul className="grid gap-2">
                                {teacher.classes.map((item) => (
                                  <li key={item.section_id} className="text-sm">
                                    <span className="font-medium">{className(item)}</span>
                                    <span className="text-muted-foreground"> · {[item.is_class_teacher ? "Class teacher" : null, ...item.subjects.map((subject) => subject.name)].filter(Boolean).join(" · ")}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-muted-foreground text-sm">No classes assigned in this department for {overview.year?.name}.</p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="bg-card rounded-xl border p-6 text-sm text-muted-foreground">No teachers are assigned to this department yet.</div>
                )}
              </section>
            ))}
          </>
        )}
      </QueryState>
    </Page>
  );
}
