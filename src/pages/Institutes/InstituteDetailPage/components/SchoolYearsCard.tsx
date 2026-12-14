import {
  platformKeys,
  usePlatformMutation,
  useSchoolLevels,
  useSchoolSections,
  useSchoolYears,
} from "@/api/hooks/usePlatform";
import {
  createSchoolSection,
  makeSchoolYearCurrent,
} from "@/api/services/platformService";
import type {
  ApiAcademicYear,
  ApiSection,
} from "@/api/services/schoolService";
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
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { missingSections } from "@/pages/Academic/shared/missingSections";
import { formatDate } from "../../shared/store";
import { IconCopy, IconPlus } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { plural } from "../../shared/format";
import { SchoolYearDialog } from "./SchoolYearDialog";

export function SchoolYearsCard({ instituteId }: { instituteId: string }) {
  const queryClient = useQueryClient();
  const years = useSchoolYears(instituteId);
  const sections = useSchoolSections(instituteId);
  const levels = useSchoolLevels(instituteId);
  const [adding, setAdding] = useState(false);
  const [switching, setSwitching] = useState<ApiAcademicYear | null>(null);

  const items = years.data?.items ?? [];
  const allSections = sections.data?.items ?? [];

  const makeCurrent = usePlatformMutation({
    mutationFn: (year: ApiAcademicYear) =>
      makeSchoolYearCurrent(instituteId, year.id),
    invalidate: [platformKeys.institute(instituteId)],
    success: (_, year) => `${year.name} is now the current year`,
    onSuccess: () => setSwitching(null),
  });

  const copy = usePlatformMutation({
    mutationFn: async ({
      year,
      missing,
    }: {
      year: ApiAcademicYear;
      missing: ApiSection[];
    }) => {
      // One at a time; a retry picks up only what is still missing.
      for (const section of missing) {
        await createSchoolSection(instituteId, {
          academic_year_id: year.id,
          class_level_id: section.class_level_id,
          name: section.name,
        });
      }
    },
    invalidate: [platformKeys.schoolSections(instituteId)],
    success: (_, { year }) => `Sections copied to ${year.name}`,
    onError: () => {
      void queryClient.invalidateQueries({
        queryKey: platformKeys.schoolSections(instituteId),
      });
      return false;
    },
  });

  const latest = items[0];
  const nextYear = latest
    ? Number(latest.starts_on.slice(0, 4)) + 1
    : new Date().getFullYear();

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b py-5 [.border-b]:pb-5">
        <div className="grid gap-1">
          <CardTitle className="text-base">Academic years</CardTitle>
          <CardDescription>
            Students can only be enrolled into a year that has class sections.
          </CardDescription>
        </div>
        <Button onClick={() => setAdding(true)} disabled={!years.data}>
          <IconPlus />
          New year
        </Button>
      </CardHeader>

      <QueryState query={years} label="academic years">
        {items.length === 0 ? (
          <p className="text-muted-foreground p-6 text-sm">
            No academic years yet. Add one to start admission.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Year</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Sections</TableHead>
                  <TableHead className="pr-6">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((year) => {
                  const count = allSections.filter(
                    (section) => section.academic_year_id === year.id
                  ).length;
                  const { source, missing } = missingSections(
                    items,
                    allSections,
                    year.id
                  );
                  const canCopy =
                    !year.is_current &&
                    year.status !== "closed" &&
                    !!source &&
                    missing.length > 0;
                  return (
                    <TableRow key={year.id}>
                      <TableCell className="py-3 pl-6">
                        <span className="flex items-center gap-2 font-medium">
                          {year.name}
                          {year.is_current ? (
                            <StatusBadge tone="success" dot>
                              Current
                            </StatusBadge>
                          ) : (
                            <StatusBadge className="capitalize">
                              {year.status}
                            </StatusBadge>
                          )}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(year.starts_on)} –{" "}
                        {formatDate(year.ends_on)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {sections.isSuccess ? count : "…"}
                      </TableCell>
                      <TableCell className="pr-6">
                        <div className="flex justify-end gap-2">
                          {canCopy && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={copy.isPending}
                              onClick={() => copy.mutate({ year, missing })}
                            >
                              <IconCopy />
                              Copy {plural(missing.length, "section")} from{" "}
                              {source.name}
                            </Button>
                          )}
                          {!year.is_current && year.status !== "closed" && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSwitching(year)}
                            >
                              Make current
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </table>
          </div>
        )}
        {levels.isSuccess && levels.data.items.length === 0 && (
          <p className="text-muted-foreground border-t px-6 py-4 text-sm">
            This school has no classes yet. Its admin adds them in Classes &amp;
            Subjects, then sections can be added for a year.
          </p>
        )}
      </QueryState>

      {adding && (
        <SchoolYearDialog
          instituteId={instituteId}
          nextYear={nextYear}
          onClose={() => setAdding(false)}
        />
      )}
      <DialogShell
        open={!!switching}
        onOpenChange={(open) => !open && setSwitching(null)}
        size="sm"
        title={`Make ${switching?.name} the current year?`}
        description="The whole school's dashboard switches to this year. Do this when the new session starts, not to take applications for it."
        footer={
          <>
            <Button variant="outline" onClick={() => setSwitching(null)}>
              Cancel
            </Button>
            <Button
              disabled={makeCurrent.isPending}
              onClick={() => switching && makeCurrent.mutate(switching)}
            >
              {makeCurrent.isPending ? "Switching…" : "Make current"}
            </Button>
          </>
        }
      />
    </Card>
  );
}
