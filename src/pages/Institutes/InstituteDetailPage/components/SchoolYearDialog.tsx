import { platformKeys, usePlatformMutation } from "@/api/hooks/usePlatform";
import { createSchoolYear } from "@/api/services/platformService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { DialogShell } from "@/components/DialogShell";
import { useState } from "react";

type SchoolYearDialogProps = {
  instituteId: string;
  /** Prefills the calendar year after the latest one. */
  nextYear: number;
  onClose: () => void;
};

export function SchoolYearDialog({
  instituteId,
  nextYear,
  onClose,
}: SchoolYearDialogProps) {
  const [name, setName] = useState(String(nextYear));
  const [startsOn, setStartsOn] = useState(`${nextYear}-01-01`);
  const [endsOn, setEndsOn] = useState(`${nextYear}-12-31`);
  const create = usePlatformMutation({
    mutationFn: () =>
      createSchoolYear(instituteId, {
        name: name.trim(),
        starts_on: startsOn,
        ends_on: endsOn,
      }),
    invalidate: [platformKeys.schoolYears(instituteId)],
    success: () => `Academic year ${name.trim()} added`,
    onSuccess: onClose,
  });
  const invalid =
    !name.trim() || !startsOn || !endsOn || startsOn >= endsOn;

  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      title="New academic year"
      description="It starts as a draft. The school's current year doesn't change."
      onSubmit={(event) => {
        event.preventDefault();
        if (!invalid) create.mutate();
      }}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={invalid || create.isPending}>
            {create.isPending ? "Adding…" : "Add year"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="year-name">Name</Label>
          <Input
            id="year-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="year-starts">Starts on</Label>
          <Input
            id="year-starts"
            type="date"
            value={startsOn}
            onChange={(event) => setStartsOn(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="year-ends">Ends on</Label>
          <Input
            id="year-ends"
            type="date"
            value={endsOn}
            onChange={(event) => setEndsOn(event.target.value)}
          />
        </div>
      </div>
    </DialogShell>
  );
}
