import {
  schoolKeys,
  useNumberGuidance,
  useSchoolMutation,
  useSections,
} from "@/api/hooks/useSchool";
import {
  convertApplication,
  type FormSource,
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
import { NumberGuidance } from "@/components/NumberGuidance";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CopySections } from "../../../Academic/shared/CopySections";
import { PromotedNote } from "../../shared/PromotedNote";
import { sortSections } from "../../shared/sortSections";
import { useFormYear } from "../../shared/useFormYear";
import { Panel } from "./Panel";

/** Create the student from an accepted application (pilot D14: everything
 * the parent typed, the photo and the documents are carried over). */
export function EnrollPanel({
  applicationId,
  formSource,
  formId,
  appliedClass,
}: {
  applicationId: string;
  formSource: FormSource;
  formId: string;
  appliedClass?: string | null;
}) {
  const [chosenYear, setYear] = useState<string | null>(null);
  const formYear = useFormYear(formSource, formId);
  const year = chosenYear ?? formYear ?? "";
  const [section, setSection] = useState("");
  /** null = use the suggested next admission number. */
  const [typedNumber, setNumber] = useState<string | null>(null);
  const [roll, setRoll] = useState("");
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
  const number = typedNumber ?? guidance.data?.suggested_admission_number ?? "";
  const enroll = useSchoolMutation({
    mutationFn: () =>
      convertApplication(applicationId, {
        academic_year_id: year,
        class_section_id: section,
        admission_number: number.trim() || null,
        roll_number: roll ? Number(roll) : null,
      }),
    invalidate: [
      ["admissions"],
      schoolKeys.students,
      schoolKeys.dashboard,
      ["school", "number-guidance"],
    ],
    success: () => "Student record created",
  });
  const rollValid =
    !roll || (Number.isInteger(Number(roll)) && Number(roll) >= 1);

  return (
    <Panel title="Enroll the student">
      <p className="text-muted-foreground text-sm">
        Creates the student with the answers, photo, documents and guardian
        contact from this application.
      </p>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          enroll.mutate();
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="enroll-year">Academic year</Label>
          <Select
            value={year}
            onValueChange={(value) => {
              setYear(value);
              setSection("");
            }}
          >
            <SelectTrigger id="enroll-year" className="w-full">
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
        {year && (
          <div className="grid gap-2">
            <Label htmlFor="enroll-section">Class and section</Label>
            <Select value={section} onValueChange={setSection}>
              <SelectTrigger id="enroll-section" className="w-full">
                <SelectValue
                  placeholder={
                    sections.data && !sections.data.items.length
                      ? "No sections in this year"
                      : "Choose section"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {sortSections(
                  sections.data?.items ?? [],
                  classes.data?.items ?? [],
                  appliedClass
                ).map((item) => (
                  <SelectItem
                    key={item.id}
                    value={item.id}
                    disabled={item.promoted}
                  >
                    {classes.data?.items.find(
                      (level) => level.id === item.class_level_id
                    )?.name ?? "Class"}{" "}
                    · {item.name}
                    {item.promoted ? " · year end done" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <PromotedNote
              sections={sections.data?.items ?? []}
              years={years.data?.items ?? []}
              yearId={year}
              onPickYear={(value) => {
                setYear(value);
                setSection("");
              }}
            />
            <CopySections targetYearId={year} />
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="enroll-number">Admission number (optional)</Label>
          <Input
            id="enroll-number"
            value={number}
            placeholder="Leave blank to add later"
            onChange={(event) => setNumber(event.target.value)}
          />
          <NumberGuidance
            kind="admission"
            data={guidance.data}
            loading={guidance.isPending}
            error={guidance.isError}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="enroll-roll">Roll number (optional)</Label>
          <Input
            id="enroll-roll"
            type="number"
            min={1}
            step={1}
            value={roll}
            onChange={(event) => setRoll(event.target.value)}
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
        <Button
          type="submit"
          disabled={enroll.isPending || !year || !section || !rollValid}
        >
          Create student record
        </Button>
      </form>
    </Panel>
  );
}
