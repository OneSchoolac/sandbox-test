import {
  schoolKeys,
  useNumberGuidance,
  useSchoolMutation,
  useSections,
} from "@/api/hooks/useSchool";
import {
  bulkConvertApplications,
  type Application,
  type BulkEnrollResult,
} from "@/api/services/admissionsService";
import {
  listAcademicYears,
  listClassLevels,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { NumberGuidance } from "@/components/NumberGuidance";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { CopySections } from "../../../Academic/shared/CopySections";
import { PromotedNote } from "../../shared/PromotedNote";
import { appliedClassOf, sortSections } from "../../shared/sortSections";
import { useFormYear } from "../../shared/useFormYear";
import { applicantName, numberSequence } from "../../shared/utils";

type Numbers = { admission: string; roll: string };

type BulkEnrollDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Selected applications; all accepted. */
  applications: Application[];
  /** Called after a request with the ids that are now students. */
  onEnrolled: (applicationIds: string[]) => void;
};

const rollValid = (roll: string) =>
  !roll || (Number.isInteger(Number(roll)) && Number(roll) >= 1);

/**
 * Enroll several accepted applicants into one class section (pilot D14, in
 * bulk). Admission numbers are pre-filled in sequence from the school's next
 * number and can be edited or left blank; rolls are optional. "Fill"
 * renumbers from a chosen start. Applicants the server can't enroll stay in the
 * list with the reason, so the admin can fix the number and try again.
 */
export function BulkEnrollDialog({
  open,
  onOpenChange,
  applications,
  onEnrolled,
}: BulkEnrollDialogProps) {
  const [chosenYear, setYear] = useState<string | null>(null);
  const [section, setSection] = useState("");
  const [firstNumber, setFirstNumber] = useState("");
  const [firstRoll, setFirstRoll] = useState("");
  const [rows, setRows] = useState(applications);
  const [numbers, setNumbers] = useState<Record<string, Numbers>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Preselect the form's year when everyone applied through the same form.
  const [first] = applications;
  const sameForm = applications.every((row) => row.form_id === first?.form_id);
  const formYear = useFormYear(
    sameForm ? first?.form_source : undefined,
    first?.form_id
  );
  const year = chosenYear ?? formYear ?? "";
  const firstClass = first && appliedClassOf(first);
  const sameClass = applications.every(
    (row) => appliedClassOf(row) === firstClass
  );

  const years = useQuery({
    queryKey: schoolKeys.years,
    queryFn: listAcademicYears,
  });
  const classes = useQuery({
    queryKey: schoolKeys.classLevels,
    queryFn: listClassLevels,
  });
  const sections = useSections(year || undefined, !!year);
  const guidance = useNumberGuidance(section || undefined, true);

  const suggested = numberSequence(
    guidance.data?.suggested_admission_number ?? "",
    rows.length
  );
  /** Typed numbers win; untouched rows use the suggested sequence. */
  const numbersOf = (id: string): Numbers =>
    numbers[id] ?? {
      admission: suggested[rows.findIndex((row) => row.id === id)] ?? "",
      roll: "",
    };
  const setNumber = (id: string, key: keyof Numbers, value: string) =>
    setNumbers((current) => ({
      ...current,
      [id]: { ...numbersOf(id), [key]: value },
    }));

  const fill = () => {
    const admission = numberSequence(firstNumber, rows.length);
    const start = Number(firstRoll);
    setNumbers(
      Object.fromEntries(
        rows.map((row, index) => [
          row.id,
          {
            admission: admission[index] || numbersOf(row.id).admission,
            roll:
              firstRoll && rollValid(firstRoll)
                ? String(start + index)
                : numbersOf(row.id).roll,
          },
        ])
      )
    );
  };

  const enroll = useSchoolMutation({
    mutationFn: () =>
      bulkConvertApplications({
        academic_year_id: year,
        class_section_id: section,
        students: rows.map((row) => ({
          application_id: row.id,
          admission_number: numbersOf(row.id).admission.trim() || null,
          roll_number: numbersOf(row.id).roll
            ? Number(numbersOf(row.id).roll)
            : null,
        })),
      }),
    invalidate: [
      ["admissions"],
      schoolKeys.students,
      schoolKeys.dashboard,
      ["school", "number-guidance"],
    ],
    onSuccess: (result: BulkEnrollResult) => {
      const done = result.enrolled.map((item) => item.application_id);
      if (done.length) {
        toast.success(
          `${done.length} student${done.length === 1 ? "" : "s"} enrolled`
        );
      }
      onEnrolled(done);
      if (!result.failed.length) {
        onOpenChange(false);
        return;
      }
      toast.error(
        `${result.failed.length} couldn’t be enrolled. Check the list.`
      );
      setRows((current) => current.filter((row) => !done.includes(row.id)));
      setErrors(
        Object.fromEntries(
          result.failed.map((item) => [item.application_id, item.message])
        )
      );
    },
  });

  const ready =
    !!year &&
    !!section &&
    rows.length > 0 &&
    rows.every((row) => rollValid(numbersOf(row.id).roll));
  const sectionLabel = (classLevelId: string, name: string) =>
    `${classes.data?.items.find((level) => level.id === classLevelId)?.name ?? "Class"} · ${name}`;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Enroll students"
      description={`Creates ${rows.length} student record${rows.length === 1 ? "" : "s"} with the answers, photo, documents and guardian contact from each application.`}
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) enroll.mutate();
      }}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={!ready || enroll.isPending}>
            {enroll.isPending
              ? "Enrolling…"
              : `Enroll ${rows.length} student${rows.length === 1 ? "" : "s"}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="bulk-enroll-year">Academic year</Label>
            <Select
              value={year}
              onValueChange={(value) => {
                setYear(value);
                setSection("");
              }}
            >
              <SelectTrigger id="bulk-enroll-year" className="w-full">
                <SelectValue placeholder="Choose year" />
              </SelectTrigger>
              <SelectContent>
                {years.data?.items.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="bulk-enroll-section">Class and section</Label>
            <Select value={section} onValueChange={setSection} disabled={!year}>
              <SelectTrigger id="bulk-enroll-section" className="w-full">
                <SelectValue
                  placeholder={year ? "Choose section" : "Choose a year first"}
                />
              </SelectTrigger>
              <SelectContent>
                {sortSections(
                  sections.data?.items ?? [],
                  classes.data?.items ?? [],
                  sameClass ? firstClass : undefined
                ).map((item) => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    disabled={item.promoted}
                  >
                    {sectionLabel(item.class_level_id, item.name)}
                    {item.promoted ? " · year end done" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {year && (
          <PromotedNote
            sections={sections.data?.items ?? []}
            years={years.data?.items ?? []}
            yearId={year}
            onPickYear={(value) => {
              setYear(value);
              setSection("");
            }}
          />
        )}

        {year && <CopySections targetYearId={year} />}

        <div className="bg-muted/40 grid gap-3 rounded-lg border p-4">
          <p className="text-sm font-semibold">Number in sequence</p>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="grid gap-2">
              <Label htmlFor="bulk-enroll-first-number">
                First admission number
              </Label>
              <Input
                id="bulk-enroll-first-number"
                value={firstNumber}
                placeholder={
                  guidance.data?.suggested_admission_number ?? "e.g. S-27-001"
                }
                onChange={(event) => setFirstNumber(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bulk-enroll-first-roll">
                First roll (optional)
              </Label>
              <Input
                id="bulk-enroll-first-roll"
                type="number"
                min={1}
                step={1}
                value={firstRoll}
                placeholder={
                  guidance.data?.suggested_roll_number
                    ? String(guidance.data.suggested_roll_number)
                    : undefined
                }
                onChange={(event) => setFirstRoll(event.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!firstNumber.trim() && !firstRoll}
              onClick={fill}
            >
              Fill
            </Button>
          </div>
          <NumberGuidance
            kind="admission"
            data={guidance.data}
            loading={guidance.isPending}
            error={guidance.isError}
          />
          {section && (
            <NumberGuidance
              kind="roll"
              data={guidance.data}
              loading={guidance.isPending}
              error={guidance.isError}
            />
          )}
        </div>

        <ul className="divide-border divide-y rounded-lg border">
          {rows.map((row) => {
            const value = numbersOf(row.id);
            const error = errors[row.id];
            return (
              <li
                key={row.id}
                className="grid gap-3 px-4 py-3 sm:grid-cols-[1fr_10rem_6rem] sm:items-start"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">
                    {applicantName(row.responses)}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {row.application_number}
                    {row.class_name ? ` · ${row.class_name}` : ""}
                  </p>
                  {error && (
                    <p className="text-destructive mt-1 text-xs">{error}</p>
                  )}
                </div>
                <div className="grid gap-1">
                  <Label
                    htmlFor={`bulk-enroll-number-${row.id}`}
                    className="sm:sr-only"
                  >
                    Admission number
                  </Label>
                  <Input
                    id={`bulk-enroll-number-${row.id}`}
                    value={value.admission}
                    placeholder="Add later"
                    aria-invalid={!!error || undefined}
                    onChange={(event) =>
                      setNumber(row.id, "admission", event.target.value)
                    }
                  />
                </div>
                <div className="grid gap-1">
                  <Label
                    htmlFor={`bulk-enroll-roll-${row.id}`}
                    className="sm:sr-only"
                  >
                    Roll
                  </Label>
                  <Input
                    id={`bulk-enroll-roll-${row.id}`}
                    type="number"
                    min={1}
                    step={1}
                    value={value.roll}
                    placeholder="Roll"
                    aria-invalid={!rollValid(value.roll) || undefined}
                    onChange={(event) =>
                      setNumber(row.id, "roll", event.target.value)
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </DialogShell>
  );
}
