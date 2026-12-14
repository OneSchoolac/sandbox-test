import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  getReadmissionPlacement,
  placeReadmissions,
  type Application,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { IconArrowUpRight } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Panel } from "./Panel";

const DECISION: Record<string, string> = {
  promoted: "Promoted",
  promoted_conditional: "Promoted on condition",
  repeated: "Kept back",
};

/**
 * Re-admission (PRD 12 §4.5): the student is already on record, so nothing is
 * re-entered. Same student and student ID; the class is the year-end decision
 * (or the class a passed annual result promotes to). Only the section and roll
 * are new, both pre-filled.
 */
export function ReadmissionPanel({
  application,
  canPlace,
}: {
  application: Application;
  canPlace: boolean;
}) {
  const student = application.student;
  const converted = application.status === "converted";
  const preview = useQuery({
    queryKey: ["admissions", application.id, "placement"],
    queryFn: () => getReadmissionPlacement(application.id),
    enabled: !converted,
  });
  const [section, setSection] = useState<string | null>(null);
  const [roll, setRoll] = useState("");
  const plan = preview.data?.placeable ? preview.data : null;
  const sectionId = section ?? plan?.section_id ?? "";
  const nextRoll = plan?.sections.find((s) => s.id === sectionId)?.next_roll;
  const rollValid =
    !roll || (Number.isInteger(Number(roll)) && Number(roll) >= 1);
  const place = useSchoolMutation({
    mutationFn: () =>
      // The API answers 409 when this one application can't be placed.
      placeReadmissions(
        [application.id],
        sectionId || undefined,
        roll ? Number(roll) : undefined
      ),
    invalidate: [["admissions"], schoolKeys.students, schoolKeys.dashboard],
    success: (result) =>
      `Placed in ${result.items[0]?.placement}, roll ${result.items[0]?.roll_number}`,
  });

  return (
    <Panel title="Re-admission">
      {student && (
        <div className="grid gap-1 text-sm">
          <Link
            to="/students/$studentId"
            params={{ studentId: student.id }}
            search={{ tab: undefined }}
            className="text-ring font-medium hover:underline"
          >
            {student.name}
          </Link>
          <span className="text-muted-foreground">
            Student ID {student.admission_number ?? "—"} · {student.from}
            {student.roll_number ? ` · roll ${student.roll_number}` : ""}
          </span>
          <span className="text-muted-foreground">
            {student.decided === false
              ? "Passed the annual result · year-end decision not recorded yet"
              : (DECISION[student.decision ?? ""] ?? "Decided")}
          </span>
        </div>
      )}
      {converted ? (
        <p className="text-muted-foreground text-sm">
          Placed in the new class. See the student's profile for the section and
          roll.
        </p>
      ) : preview.isLoading ? (
        <p className="text-muted-foreground text-sm">Checking placement…</p>
      ) : preview.data && !preview.data.placeable ? (
        <p className="text-destructive text-sm">{preview.data.reason}</p>
      ) : plan ? (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (rollValid) place.mutate();
          }}
        >
          <p className="text-sm">
            Moves to <strong>{plan.next_class.name}</strong>,{" "}
            {plan.target_year.name}. Same student record and student ID.
            {!plan.decided && " Placing records the promotion."}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="readmit-section">Section</Label>
              <Select
                value={sectionId}
                onValueChange={setSection}
                disabled={!canPlace}
              >
                <SelectTrigger id="readmit-section" className="w-full">
                  <SelectValue placeholder="Section" />
                </SelectTrigger>
                <SelectContent>
                  {plan.sections.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="readmit-roll">Roll</Label>
              <Input
                id="readmit-roll"
                inputMode="numeric"
                value={roll}
                placeholder={nextRoll ? `${nextRoll} (next)` : "Next free"}
                aria-invalid={!rollValid}
                disabled={!canPlace}
                onChange={(event) =>
                  setRoll(event.target.value.replace(/\D/g, ""))
                }
              />
            </div>
          </div>
          {canPlace && (
            <Button
              type="submit"
              disabled={place.isPending || !sectionId || !rollValid}
            >
              <IconArrowUpRight />
              {place.isPending
                ? "Placing…"
                : `Place in ${plan.next_class.name}`}
            </Button>
          )}
        </form>
      ) : null}
    </Panel>
  );
}
