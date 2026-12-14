import Breadcrumb from "@/components/common/BreadCrumb";
import BreadcrumbItem from "@/components/common/BreadCrumb/BreadcrumbItem";
import BreadcrumbLink from "@/components/common/BreadCrumb/BreadCrumbLink";
import BreadcrumbList from "@/components/common/BreadCrumb/BreadcrumbList";
import BreadcrumbPage from "@/components/common/BreadCrumb/BreadcrumbPage";
import BreadcrumbSeparator from "@/components/common/BreadCrumb/BreadcrumbSeparator";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { FilterTabs } from "@/components/FilterTabs";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { ClassesDialogs } from "@/pages/Academic/ClassesPage/components/ClassesDialogs";
import type { ClassesDialog } from "@/pages/Academic/ClassesPage/type";
import { boardRegistrationUrl } from "@/api/services/schoolService";
import {
  IconBooks,
  IconDownload,
  IconLayoutColumns,
} from "@tabler/icons-react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useClassStructure } from "../shared/school";
import { useSessionFromUrl } from "@/hooks/useSession";
import { useDialogState } from "../shared/useDialogState";
import { SectionPanel } from "./components/SectionPanel";

const route = getRouteApi("/classes/$classId");
const formatNumber = new Intl.NumberFormat("en-US").format;

/**
 * One class level: its sections as tabs, each with students, subjects and
 * teachers, class teacher and routine. Admin edits through the Classes
 * dialogs; teachers and staff read.
 */
export default function ClassDetailPage() {
  const { classId } = route.useParams();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const { can } = useAuth();
  const canManage = can("classes_subjects:manage");
  useSessionFromUrl(search.year);
  const structure = useClassStructure();
  const dialogs = useDialogState<ClassesDialog>();

  const row = structure.classes.find((item) => item.id === classId);

  if (!structure.query.isPending && !structure.query.isError && !row) {
    return (
      <Page className="items-center justify-center text-center">
        <h1 className="text-xl font-bold">Class not found</h1>
        <p className="text-muted-foreground text-sm">
          The class may have been removed, or the link is wrong.
        </p>
        <Button asChild variant="outline">
          <Link to="/classes">Back to classes</Link>
        </Button>
      </Page>
    );
  }

  const department = structure.departments.find(
    (item) => item.id === row?.departmentId
  );
  const sections = row?.sections ?? [];
  const section =
    sections.find((item) => item.id === search.section) ?? sections[0];
  const students = sections.reduce((sum, item) => sum + item.student_count, 0);

  return (
    <Page>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/classes">Classes & Subjects</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-semibold">
              {row?.name ?? "Class"}
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <QueryState
        query={structure.query}
        label="this class"
        loadingClassName="h-96"
      >
        {row && (
          <>
            <PageHeader
              title={row.name}
              description={[
                department?.name ?? "No department",
                structure.year?.name,
                `${formatNumber(students)} ${students === 1 ? "student" : "students"}`,
                row.usesSections
                  ? `${sections.length} ${sections.length === 1 ? "section" : "sections"}`
                  : "No sections",
              ]
                .filter(Boolean)
                .join(" · ")}
              actions={
                (canManage || can("students:manage")) && (
                  <>
                    {can("students:manage") && structure.year && (
                      <Button
                        asChild
                        variant="outline"
                        title="Students with their subject codes and 4th subject, for board registration"
                      >
                        <a
                          href={boardRegistrationUrl(row.id, structure.year.id)}
                          download
                        >
                          <IconDownload />
                          Board registration CSV
                        </a>
                      </Button>
                    )}
                    {canManage && (
                      <>
                        <Button
                          variant="outline"
                          onClick={() =>
                            dialogs.openDialog({
                              kind: "classSubjects",
                              classId: row.id,
                            })
                          }
                        >
                          <IconBooks />
                          Manage subjects
                        </Button>
                        <Button
                          variant="outline"
                          disabled={!structure.hasYear}
                          onClick={() =>
                            dialogs.openDialog({
                              kind: "classSections",
                              classId: row.id,
                            })
                          }
                        >
                          <IconLayoutColumns />
                          {row.usesSections ? "Edit sections" : "Sections"}
                        </Button>
                      </>
                    )}
                  </>
                )
              }
            />

            {row.usesSections && sections.length > 1 && section && (
              <FilterTabs
                value={section.id}
                onValueChange={(id) =>
                  navigate({
                    search: { ...search, section: id },
                    replace: true,
                  })
                }
                items={sections.map((item) => ({
                  value: item.id,
                  label: `Section ${item.name}`,
                  count: item.student_count,
                }))}
              />
            )}

            {!structure.hasYear ? (
              <Card className="text-muted-foreground items-center py-12 text-sm shadow-xs">
                No current academic year. Sections, students and routines belong
                to a year.
              </Card>
            ) : section ? (
              <SectionPanel
                key={section.id}
                row={row}
                section={section}
                structure={structure}
              />
            ) : (
              <Card className="text-muted-foreground items-center py-12 text-sm shadow-xs">
                This class has no sections in{" "}
                {structure.year?.name ?? "this year"}.
              </Card>
            )}
          </>
        )}
      </QueryState>

      <ClassesDialogs state={dialogs} structure={structure} />
    </Page>
  );
}
