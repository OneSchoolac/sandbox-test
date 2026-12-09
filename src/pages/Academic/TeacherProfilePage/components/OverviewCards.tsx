import {
  schoolKeys,
  useSchoolMutation,
  useSectionHeadcounts,
} from "@/api/hooks/useSchool";
import {
  attachTeacherDocument,
  uploadMyTeacherDocument,
  uploadSchoolFile,
  type ApiResultsEntryRow,
  type ApiTeacherDetail,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import {
  IconDownload,
  IconFileText,
  IconPlus,
  IconUpload,
} from "@tabler/icons-react";
import { useRef } from "react";
import { EntryBar } from "../../shared/EntryBar";
import type { ClassStructure } from "../../shared/school";
import { formatDate, tenure } from "../../shared/utils";
import { placeName, sectionLabel } from "@/utils/sections";

const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-6 last:pr-6";
const tdClassName = "h-12 px-3 first:pl-6 last:pr-6";

// Figma A03.03 · "Assigned subjects". Entry progress shows only while an exam
// is open for marks entry (GET /teachers/{id}/results-entry).
export function AssignedSubjectsCard({
  detail,
  structure,
  entries,
  canManage,
  onAssign,
}: {
  detail: ApiTeacherDetail;
  structure: ClassStructure;
  entries: ApiResultsEntryRow[] | undefined;
  canManage: boolean;
  onAssign: () => void;
}) {
  const { assignments, teacher } = detail;
  const { counts } = useSectionHeadcounts([
    ...new Set(assignments.map((item) => item.class_section_id)),
  ]);
  const classOf = (levelId: string) =>
    structure.classes.find((item) => item.id === levelId);
  const groupOf = (levelId: string) =>
    structure.departments.find(
      (dept) => dept.id === classOf(levelId)?.departmentId
    )?.groups[0];
  const students = [
    ...new Set(assignments.map((item) => item.class_section_id)),
  ].reduce((sum, id) => sum + (counts.get(id) ?? 0), 0);

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 px-6 py-5">
        <CardTitle className="text-base">
          Assigned subjects{structure.year ? ` · ${structure.year.name}` : ""}
        </CardTitle>
        <CardDescription>
          {assignments.length} class-subjects · {students} students
        </CardDescription>
        {canManage && teacher.employment_status === "active" && (
          <CardAction>
            <Button variant="outline" onClick={onAssign}>
              <IconPlus />
              Assign subjects
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {assignments.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-y">
              <tr>
                <th className={thClassName}>Class</th>
                <th className={thClassName}>Section</th>
                <th className={thClassName}>Group</th>
                <th className={thClassName}>Subject</th>
                <th className={cn(thClassName, "text-right")}>Students</th>
                <th className={thClassName}>Marks entry</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {assignments.map((item) => {
                const entry = entries?.find(
                  (row) =>
                    row.class_section_id === item.class_section_id &&
                    row.subject_id === item.subject_id
                );
                const percent =
                  entry && entry.total
                    ? Math.round((entry.entered / entry.total) * 100)
                    : null;
                return (
                  <tr key={`${item.class_section_id}:${item.subject_id}`}>
                    <td
                      className={cn(
                        tdClassName,
                        "font-semibold whitespace-nowrap"
                      )}
                    >
                      {classOf(item.class_level_id)?.name.split(" · ")[0] ??
                        "—"}
                    </td>
                    <td className={tdClassName}>
                      {sectionLabel(item.class_section_name) ?? "—"}
                    </td>
                    <td className={tdClassName}>
                      {groupOf(item.class_level_id) ?? "—"}
                    </td>
                    <td
                      className={cn(
                        tdClassName,
                        "font-medium whitespace-nowrap"
                      )}
                    >
                      {item.subject_name}
                    </td>
                    <td className={cn(tdClassName, "text-right tabular-nums")}>
                      {counts.get(item.class_section_id) ?? "…"}
                    </td>
                    <td className={cn(tdClassName, "w-48")}>
                      {percent === null ? (
                        <span className="text-muted-foreground">
                          No open exam
                        </span>
                      ) : percent >= 100 ? (
                        <StatusBadge tone="success">Done</StatusBadge>
                      ) : percent === 0 ? (
                        <StatusBadge tone="warning">Not started</StatusBadge>
                      ) : (
                        <EntryBar
                          value={percent}
                          label={`${item.subject_name} ${placeName(classOf(item.class_level_id)?.name.split(" · ")[0], item.class_section_name)}: marks entry`}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-muted-foreground border-t px-6 py-8 text-center text-sm">
          No class-subjects assigned yet.
        </p>
      )}
    </Card>
  );
}

// Figma A03.03 · "Service summary".
export function ServiceSummaryCard({
  detail,
  classTeacherOf,
  departmentNames,
}: {
  detail: ApiTeacherDetail;
  classTeacherOf: string | undefined;
  departmentNames: string;
}) {
  const { teacher, service_records } = detail;
  const current =
    service_records.find((record) => !record.effective_to) ??
    service_records[0];
  const rows = [
    {
      label: "Designation",
      value: teacher.designation
        ? `${teacher.designation}${current ? ` (since ${formatDate(current.effective_from, "MMM yyyy")})` : ""}`
        : "—",
    },
    {
      label: "At this institute",
      value: teacher.joined_on ? tenure(teacher.joined_on) : "—",
    },
    { label: "Class teacher now", value: classTeacherOf ?? "—" },
    { label: "Departments", value: departmentNames || "—" },
    { label: "Qualification", value: teacher.qualification ?? "—" },
    {
      label: "Leave this year",
      value: `${detail.leave.days_this_year} day${detail.leave.days_this_year === 1 ? "" : "s"}`,
    },
  ];

  return (
    <Card className="gap-2 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Service summary</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="divide-y text-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-4 py-3"
            >
              <dt className="text-muted-foreground shrink-0">{row.label}</dt>
              <dd className="text-right font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

// Figma A03.03 · "Documents" (+ Upload: POST /files/school → /teachers/{id}/documents).
// `own`: the teacher's own profile — upload through /me/teacher-profile/documents;
// there is no edit or remove for anyone in this card.
export function DocumentsCard({
  detail,
  canManage,
  own = false,
}: {
  detail: ApiTeacherDetail;
  canManage: boolean;
  own?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useSchoolMutation({
    mutationFn: async (file: File) => {
      if (own) return uploadMyTeacherDocument(file);
      const uploaded = await uploadSchoolFile(file);
      return attachTeacherDocument(detail.teacher.id, {
        file_id: uploaded.id,
        title: file.name.replace(/\.[^.]+$/, ""),
        detail: file.name,
      });
    },
    invalidate: [own ? schoolKeys.myTeacherProfile : schoolKeys.teacher(detail.teacher.id)],
    success: (_, file) => `${file.name} was uploaded`,
  });

  return (
    <Card className="gap-2 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Documents</CardTitle>
        {(canManage || own) && (
          <CardAction>
            <Button
              variant="link"
              className="h-auto p-0"
              disabled={upload.isPending}
              onClick={() => input.current?.click()}
            >
              <IconUpload />
              {upload.isPending ? "Uploading…" : "Upload"}
            </Button>
            <input
              ref={input}
              type="file"
              accept=".pdf,image/png,image/jpeg"
              className="sr-only"
              tabIndex={-1}
              aria-label="Upload a document"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) upload.mutate(file);
                event.target.value = "";
              }}
            />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {detail.documents.length ? (
          <ul className="grid gap-1">
            {detail.documents.map((doc) => (
              <li key={doc.file_id} className="flex items-center gap-3 py-2">
                <span className="bg-ring/10 text-ring flex size-9 shrink-0 items-center justify-center rounded-md">
                  <IconFileText className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{doc.title}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {doc.detail ?? doc.name}
                  </p>
                </div>
                <Button asChild variant="ghost" size="icon" className="size-8">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noreferrer"
                    download={doc.name}
                  >
                    <IconDownload />
                    <span className="sr-only">Download {doc.title}</span>
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            No documents uploaded.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
