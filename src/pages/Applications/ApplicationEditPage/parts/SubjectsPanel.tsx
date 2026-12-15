import { useSchoolMutation } from "@/api/hooks/useSchool";
import type { SubjectChoices } from "@/api/services/admissionPublicService";
import {
  getApplicationSubjects,
  setApplicationSubjects,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Skeleton } from "@/components/common/skeleton";
import { StatusBadge } from "@/components/StatusBadge";
import { useStrings } from "@/i18n/strings";
import { SubjectChoicesFields } from "@/pages/Admission/shared/SubjectChoicesFields";
import {
  askedSlots,
  asksAnything,
  chosenKeys,
  optionKey,
  slotOptions,
} from "@/pages/Admission/shared/subjectChoices";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Panel } from "./Panel";

/** The family's subject choices for the applied-for class; the office confirms
 * or changes them before enrolment (PRD 11 step 3, decision S1). */
export function SubjectsPanel({
  applicationId,
  writable,
}: {
  applicationId: string;
  writable: boolean;
}) {
  const copy = useStrings("admission", "apply").subjects;
  const query = useQuery({
    queryKey: ["admissions", applicationId, "subjects"],
    queryFn: () => getApplicationSubjects(applicationId),
  });
  const [draft, setDraft] = useState<SubjectChoices | null>(null);
  const save = useSchoolMutation({
    mutationFn: (choices: SubjectChoices) =>
      setApplicationSubjects(applicationId, choices),
    invalidate: [["admissions"]],
    success: () => "Subject choices saved",
    onSuccess: () => setDraft(null),
  });

  if (query.isPending) return <Skeleton className="h-32 w-full rounded-xl" />;
  const data = query.data;
  const plan = data?.form;
  // Classes without groups or choices have nothing to confirm here.
  if (!data || !asksAnything(plan ?? undefined) || !plan) return null;

  const current: SubjectChoices = { group: data.group, picks: data.picks };
  const complete = data.missing.length === 0;
  return (
    <Panel
      title="Subjects"
      actions={
        draft ? null : (
          <div className="flex items-center gap-2">
            <StatusBadge tone={complete ? "success" : "warning"} dot>
              {complete ? "Complete" : `Missing: ${data.missing.join(", ")}`}
            </StatusBadge>
            {writable && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDraft(current)}
              >
                Change
              </Button>
            )}
          </div>
        )
      }
    >
      {draft ? (
        <div className="grid gap-4">
          <SubjectChoicesFields
            plan={plan}
            value={draft}
            onChange={setDraft}
            errors={fieldErrors(save.error)}
            copy={copy}
          />
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={save.isPending}
              onClick={() => setDraft(null)}
            >
              Cancel
            </Button>
            <Button
              disabled={save.isPending}
              onClick={() => save.mutate(draft)}
            >
              Save choices
            </Button>
          </div>
        </div>
      ) : (
        <dl className="grid gap-2 text-sm">
          {plan.groups.length > 0 && (
            <Row
              label="Group"
              value={data.group ?? "Not chosen"}
              muted={!data.group}
            />
          )}
          {askedSlots(plan, data.group).map((slot) => {
            const keys = chosenKeys(slot, data.group, data.picks);
            const labels = slotOptions(slot, data.group)
              .filter((option) => keys.includes(optionKey(option)))
              .map((option) => option.label);
            return (
              <Row
                key={slot.id}
                label={slot.name}
                value={labels.length ? labels.join(", ") : "Not chosen"}
                muted={!labels.length}
              />
            );
          })}
          <p className="text-muted-foreground text-xs">
            {copy.religionNote} Enrolment copies these choices to the student.
          </p>
        </dl>
      )}
    </Panel>
  );
}

function Row({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={
          muted ? "text-muted-foreground text-right" : "text-right font-medium"
        }
      >
        {value}
      </dd>
    </div>
  );
}

function fieldErrors(error: unknown): Record<string, string> | undefined {
  if (error && typeof error === "object" && "fields" in error) {
    const fields = (error as { fields?: Record<string, string> }).fields;
    return fields ?? undefined;
  }
  return undefined;
}
