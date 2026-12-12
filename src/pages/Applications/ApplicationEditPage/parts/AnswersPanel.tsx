import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  updateApplication,
  type ApplicationDetail,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { useState } from "react";
import { Panel } from "./Panel";

type Field = NonNullable<
  ApplicationDetail["form_snapshot"]["sections"]
>[number]["fields"][number];

type AnswersPanelProps = {
  application: ApplicationDetail;
  writable: boolean;
};

const isFile = (value: unknown): value is { name: string } =>
  typeof value === "object" && value !== null && "name" in value;

/** What the parent answered, by section. Staff can correct answers with a
 * reason (kept in the history). Files are listed under Photo and documents. */
export function AnswersPanel({ application: a, writable }: AnswersPanelProps) {
  const [editing, setEditing] = useState(false);
  const [responses, setResponses] = useState(a.responses);
  const [reason, setReason] = useState("");
  const save = useSchoolMutation({
    mutationFn: () => updateApplication(a.id, responses, reason.trim()),
    invalidate: [["admissions"]],
    success: () => "Answers saved",
    onSuccess: () => {
      setEditing(false);
      setReason("");
    },
  });

  const sections = a.form_snapshot.sections ?? [];
  const known = new Set(sections.flatMap((s) => s.fields.map((f) => f.key)));
  const extra = Object.keys(a.responses).filter((key) => !known.has(key));
  const groups: { title: string; fields: Field[] }[] = [
    ...sections.map((section) => ({
      title: section.title,
      fields: section.fields.filter(
        (field) => field.type !== "photo" && field.type !== "file"
      ),
    })),
    ...(extra.length
      ? [
          {
            title: "Other answers",
            fields: extra.map((key) => ({ key, label: key, type: "text" })),
          },
        ]
      : []),
  ].filter((group) => group.fields.length);

  const show = (field: Field) => {
    const value = responses[field.key];
    if (value === undefined || value === null || value === "") return "—";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (Array.isArray(value)) return value.join(", ");
    if (isFile(value)) return value.name;
    const option = field.options?.find((item) => item.value === value);
    return option?.label ?? String(value);
  };

  return (
    <Panel
      title="Answers"
      actions={
        writable &&
        !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            Correct answers
          </Button>
        )
      }
    >
      {groups.map((group) => (
        <div key={group.title} className="grid gap-3">
          <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            {group.title}
          </h3>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {group.fields.map((field) => {
              const value = responses[field.key];
              const editable =
                editing && !isFile(value) && typeof value !== "boolean";
              return (
                <div key={field.key} className="grid content-start gap-1">
                  <dt className="text-muted-foreground text-xs">
                    {field.label}
                  </dt>
                  <dd className="text-sm font-medium break-words">
                    {!editable ? (
                      show(field)
                    ) : field.options?.length ? (
                      <select
                        aria-label={field.label}
                        className="border-input bg-background h-9 w-full rounded-md border px-2"
                        value={String(value ?? "")}
                        onChange={(event) =>
                          setResponses({
                            ...responses,
                            [field.key]: event.target.value,
                          })
                        }
                      >
                        <option value="">—</option>
                        {field.options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        aria-label={field.label}
                        value={String(value ?? "")}
                        onChange={(event) =>
                          setResponses({
                            ...responses,
                            [field.key]: event.target.value,
                          })
                        }
                      />
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      ))}
      {editing && (
        <form
          className="grid gap-3 border-t pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="answers-reason">Reason for the correction</Label>
            <Input
              id="answers-reason"
              maxLength={500}
              value={reason}
              placeholder="e.g. Spelling fixed from the birth certificate"
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={save.isPending || !reason.trim()}
            >
              Save answers
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setResponses(a.responses);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}
