import { schoolKeys, useNumberGuidance, useSchoolMutation } from "@/api/hooks/useSchool";
import { setEnrollmentRoll, type ApiEnrollment, type ApiStudent } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { NumberGuidance } from "@/components/NumberGuidance";
import { useState } from "react";
import { fullName } from "../school";

type RollNumberDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: ApiStudent;
  enrollment: ApiEnrollment;
};

export function RollNumberDialog({ open, onOpenChange, student, enrollment }: RollNumberDialogProps) {
  const [roll, setRoll] = useState(enrollment.roll_number?.toString() ?? "");
  const guidance = useNumberGuidance(enrollment.class_section_id);
  const value = roll.trim() === "" ? null : Number(roll);
  const valid = value === null || (Number.isInteger(value) && value > 0);
  const save = useSchoolMutation({
    mutationFn: () => setEnrollmentRoll(student.id, enrollment.id, value),
    invalidate: [schoolKeys.students, ["school", "number-guidance"]],
    success: () => `${fullName(student)}’s roll number was updated`,
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={enrollment.roll_number === null ? "Assign roll number" : "Edit roll number"}
      description={`${fullName(student)} · Leave blank to remove the current roll number.`}
      onSubmit={(event) => { event.preventDefault(); if (valid && value !== enrollment.roll_number) save.mutate(); }}
      footer={<>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" disabled={!valid || value === enrollment.roll_number || save.isPending}>
          {save.isPending ? "Saving…" : "Save roll number"}
        </Button>
      </>}
    >
      <label className="grid gap-2 text-sm font-medium" htmlFor="student-roll-number">
        Roll number
        <input
          id="student-roll-number"
          className="border-input bg-background h-10 rounded-md border px-3 font-normal"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          value={roll}
          onChange={(event) => setRoll(event.target.value)}
          aria-invalid={!valid}
        />
        {!valid && <span className="text-destructive text-xs">Enter a positive whole number.</span>}
        <NumberGuidance kind="roll" data={guidance.data} loading={guidance.isPending} error={guidance.isError} />
      </label>
    </DialogShell>
  );
}
