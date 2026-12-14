import {
  platformKeys,
  useSchoolAdmissionForms,
  useSchoolYears,
} from "@/api/hooks/usePlatform";
import type { AdmissionCatalogItem } from "@/api/services/admissionsService";
import { setSchoolFormAvailability } from "@/api/services/platformService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import TableBody from "@/components/common/Table/TableBody";
import TableCell from "@/components/common/Table/TableCell";
import TableHead from "@/components/common/Table/TableHead";
import TableHeader from "@/components/common/Table/TableHeader";
import TableRow from "@/components/common/Table/TableRow";
import { QueryState } from "@/components/QueryState";
import { toneClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { FormStatusBadge } from "@/pages/Applications/FormListPage/components/FormStatusBadge";
import { SetClassesDialog } from "@/pages/Applications/FormListPage/components/SetClassesDialog";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { SchoolYearsCard } from "./SchoolYearsCard";

type AdmissionTabProps = {
  instituteId: string;
  /** The institute's "admission" feature flag. */
  enabled: boolean;
};

/** The Owner runs a school's admission for it, when the school asks. */
export function AdmissionTab({ instituteId, enabled }: AdmissionTabProps) {
  const queryClient = useQueryClient();
  const forms = useSchoolAdmissionForms(instituteId);
  const years = useSchoolYears(instituteId);
  const [editing, setEditing] = useState<AdmissionCatalogItem | null>(null);
  const yearItems = years.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <p
        className={cn(
          "rounded-lg px-4 py-3 text-sm",
          enabled ? "bg-ring/10 text-ring" : toneClass.warning
        )}
      >
        {enabled
          ? "Changes here apply to the school right away, the same as if its admin made them."
          : "Admission is turned off under Features & forms, so the school can't see its admission screens."}
      </p>

      <SchoolYearsCard instituteId={instituteId} />

      <Card className="gap-0 overflow-hidden py-0 shadow-xs">
        <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
          <CardTitle className="text-base">Admission forms</CardTitle>
          <CardDescription>
            Choose each form's classes and academic year, and open or close it.
          </CardDescription>
        </CardHeader>
        <QueryState query={forms} label="admission forms">
          {forms.data?.items.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-6">Form</TableHead>
                    <TableHead>Academic year</TableHead>
                    <TableHead>Classes</TableHead>
                    <TableHead className="text-right">Applications</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {forms.data.items.map((form) => (
                    <TableRow key={`${form.source}:${form.id}`}>
                      <TableCell className="min-w-48 py-3 pl-6 whitespace-normal">
                        <p className="font-medium">{form.title}</p>
                        <p className="text-muted-foreground text-xs">
                          {form.source === "template"
                            ? "OneSchool form"
                            : "Institute form"}
                        </p>
                      </TableCell>
                      <TableCell>
                        {yearItems.find(
                          (year) => year.id === form.academic_year_id
                        )?.name ?? "Not set"}
                      </TableCell>
                      <TableCell className="min-w-40 whitespace-normal">
                        {form.classes.join(", ") || "None"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {form.application_count}
                      </TableCell>
                      <TableCell>
                        <FormStatusBadge form={form} />
                      </TableCell>
                      <TableCell className="pr-6 text-right">
                        {form.available && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!years.data}
                            onClick={() => setEditing(form)}
                          >
                            Set classes
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </table>
            </div>
          ) : (
            <p className="text-muted-foreground p-6 text-sm">
              This school has no admission forms yet. Assign a OneSchool form to
              it, or its admin can create one.
            </p>
          )}
        </QueryState>
      </Card>

      {editing && (
        <SetClassesDialog
          key={`${editing.source}:${editing.id}`}
          form={editing}
          forms={forms.data?.items ?? []}
          years={yearItems}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await setSchoolFormAvailability(
              instituteId,
              editing.source,
              editing.id,
              input
            );
            await queryClient.invalidateQueries({
              queryKey: platformKeys.schoolForms(instituteId),
            });
          }}
        />
      )}
    </div>
  );
}
