import type { ApiAcademicYear } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconAlertTriangle } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  year: ApiAcademicYear;
};

/** Closing is blocked while students in the year have no year-end decision (PRD 12 Y1). */
export function YearEndPendingDialog({ open, onOpenChange, year }: Props) {
  const count = year.undecided_students ?? 0;
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconAlertTriangle}
      iconTone="warning"
      title={`${year.name} can't be closed yet`}
      description={`${count} student${count === 1 ? "" : "s"} in ${year.name} ${count === 1 ? "has" : "have"} no year-end decision. Promote, keep back, graduate or mark each one as left first; failed students who repeat the class count as kept back.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button size="lg" asChild>
            <Link to="/students/year-end" search={{ year: year.id }}>
              Open year end
            </Link>
          </Button>
        </>
      }
    />
  );
}
