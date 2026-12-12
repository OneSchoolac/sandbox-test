import {
  schoolKeys,
  useNumberGuidance,
  useSchoolMutation,
  useSections,
} from "@/api/hooks/useSchool";
import { convertApplication } from "@/api/services/admissionsService";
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
import { Panel } from "./Panel";

/** Create the student from an accepted application (pilot D14: everything
 * the parent typed, the photo and the documents are carried over). */
export function EnrollPanel({ applicationId }: { applicationId: string }) {
  const [year, setYear] = useState("");
  const [section, setSection] = useState("");
  const [number, setNumber] = useState("");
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
  const enroll = useSchoolMutation({
    mutationFn: () =>
      convertApplication(applicationId, {
        academic_year_id: year,
        class_section_id: section,
        admission_number: number.trim(),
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
                <SelectValue placeholder="Choose section" />
              </SelectTrigger>
              <SelectContent>
                {sections.data?.items.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {classes.data?.items.find(
                      (level) => level.id === item.class_level_id
                    )?.name ?? "Class"}{" "}
                    · {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="enroll-number">Admission number</Label>
          <Input
            id="enroll-number"
            value={number}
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
          disabled={
            enroll.isPending ||
            !year ||
            !section ||
            !number.trim() ||
            !rollValid
          }
        >
          Create student record
        </Button>
      </form>
    </Panel>
  );
}
