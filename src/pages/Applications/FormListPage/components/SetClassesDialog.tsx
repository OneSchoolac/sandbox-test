import { errorMessage } from "@/api/errors";
import type {
  AdmissionCatalogItem,
  FormAvailabilityInput,
} from "@/api/services/admissionsService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import { ChipGroup } from "@/components/ChipGroup";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Switch } from "@/components/common/Switch";
import { DialogShell } from "@/components/DialogShell";
import { toneClass, toneDotClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { dhakaInputs, dhakaIso } from "@/utils/dhakaTime";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { groupClasses } from "./classGroups";

/** Radix Select items can't have an empty value. */
const NO_YEAR = "none";

type SetClassesDialogProps = {
  form: AdmissionCatalogItem;
  /** Every form of the institute, to show which classes are already taken. */
  forms: AdmissionCatalogItem[];
  years: ApiAcademicYear[];
  /** Saves for the signed-in school, or for a school the Owner is managing. */
  onSave: (input: FormAvailabilityInput) => Promise<unknown>;
  onClose: () => void;
};

/** Mount with a `key` per form so the fields start from that form's saved values. */
export function SetClassesDialog({
  form,
  forms,
  years,
  onSave,
  onClose,
}: SetClassesDialogProps) {
  const [yearId, setYearId] = useState(form.academic_year_id ?? NO_YEAR);
  const isTemplate = form.source === "template";
  const [classes, setClasses] = useState(() =>
    form.classes.filter((name) => form.available_classes.includes(name))
  );
  const [extraClasses, setExtraClasses] = useState(() =>
    isTemplate
      ? ""
      : form.classes
          .filter((name) => !form.available_classes.includes(name))
          .join(", ")
  );
  const [isOpen, setIsOpen] = useState(form.is_open);
  const [opens, setOpens] = useState(() => dhakaInputs(form.opens_at));
  const [closes, setCloses] = useState(() => dhakaInputs(form.closes_at));

  const selected = [
    ...classes,
    ...extraClasses
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean),
  ];
  // The server allows one open form per class, across both kinds of form, but an
  // admission and a re-admission form may share a class (PRD 12 §4.5).
  const purpose = form.purpose ?? "admission";
  const takenBy = new Map(
    forms
      .filter(
        (other) =>
          other.is_open &&
          (other.purpose ?? "admission") === purpose &&
          !(other.source === form.source && other.id === form.id)
      )
      .flatMap((other) =>
        other.classes.map((name) => [name, other.title] as const)
      )
  );
  const conflicts = isOpen ? selected.filter((name) => takenBy.has(name)) : [];
  const takenForms = [...new Set(takenBy.values())]
    .map((title) => ({
      title,
      names: form.available_classes.filter(
        (name) => takenBy.get(name) === title
      ),
    }))
    .filter((item) => item.names.length);
  // A OneSchool form needs classes even while closed; others only to open.
  const needsClasses = (isOpen || isTemplate) && !selected.length;

  const save = useMutation({
    mutationFn: () =>
      onSave({
        classes: selected,
        is_open: isOpen,
        academic_year_id: yearId === NO_YEAR ? null : yearId,
        ...(isTemplate
          ? {
              opens_at: dhakaIso(opens.date, opens.time),
              closes_at: dhakaIso(closes.date, closes.time || "23:59"),
            }
          : {}),
      }),
    onSuccess: () => {
      onClose();
      toast.success("Form availability updated");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const saveLabel =
    isOpen === form.is_open
      ? "Save"
      : isOpen
        ? "Save and open"
        : "Save and close";

  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && onClose()}
      size="lg"
      title={form.title}
      description="Choose who can apply with this form."
      footer={
        <>
          <p
            className="text-muted-foreground mr-auto self-center text-sm"
            aria-live="polite"
          >
            {needsClasses
              ? "Choose at least one class."
              : `${selected.length} ${selected.length === 1 ? "class" : "classes"} selected`}
          </p>
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={save.isPending || needsClasses || conflicts.length > 0}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving..." : saveLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <label
          className={cn(
            "flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-4",
            isOpen && "border-ring/40 bg-ring/5"
          )}
        >
          <span className="grid gap-0.5">
            <span className="text-sm font-semibold">Accept applications</span>
            <span className="text-muted-foreground text-sm">
              {isOpen
                ? "Parents can apply for the classes below."
                : "Closed. Parents can't apply with this form."}
            </span>
          </span>
          <Switch checked={isOpen} onCheckedChange={setIsOpen} />
        </label>

        <div className="grid gap-2">
          <Label htmlFor="admits-year">Academic year</Label>
          <Select value={yearId} onValueChange={setYearId}>
            <SelectTrigger id="admits-year" className="w-full sm:w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_YEAR}>Not set</SelectItem>
              {years.map((year) => (
                <SelectItem
                  key={year.id}
                  value={year.id}
                  disabled={
                    year.status === "closed" &&
                    year.id !== form.academic_year_id
                  }
                >
                  {year.name}
                  {year.is_current
                    ? " (current)"
                    : year.status === "closed"
                      ? " (closed)"
                      : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-muted-foreground text-sm">
            Applicants from this form are enrolled into this year by default.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Classes</h3>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setClasses(
                    form.available_classes.filter((name) => !takenBy.has(name))
                  )
                }
              >
                {takenForms.length ? "Select all free" : "Select all"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!selected.length}
                onClick={() => {
                  setClasses([]);
                  setExtraClasses("");
                }}
              >
                Clear
              </Button>
            </div>
          </div>

          {groupClasses(form.available_classes).map((group) => (
            <div
              key={group.label}
              className="grid gap-1.5 sm:grid-cols-[8rem_1fr] sm:items-start sm:gap-3"
            >
              <p className="text-muted-foreground text-sm sm:pt-1.5">
                {group.label}
              </p>
              <ChipGroup
                type="multiple"
                aria-label={group.label}
                value={classes.filter((name) => group.names.includes(name))}
                onValueChange={(next) =>
                  setClasses((current) => [
                    ...current.filter((name) => !group.names.includes(name)),
                    ...next,
                  ])
                }
                options={group.names.map((name) => ({
                  value: name,
                  label: (
                    <>
                      {name}
                      {takenBy.has(name) && (
                        <>
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              toneDotClass.warning
                            )}
                            aria-hidden
                          />
                          <span className="sr-only">
                            (open in {takenBy.get(name)})
                          </span>
                        </>
                      )}
                    </>
                  ),
                }))}
              />
            </div>
          ))}

          {takenForms.map((item) => (
            <p
              key={item.title}
              className="text-muted-foreground flex items-start gap-2 text-xs"
            >
              <span
                className={cn(
                  "mt-1.5 size-1.5 shrink-0 rounded-full",
                  toneDotClass.warning
                )}
                aria-hidden
              />
              Already open in {item.title}: {item.names.join(", ")}
            </p>
          ))}

          {!isTemplate && (
            <div className="grid gap-2 pt-1">
              <Label htmlFor="extra-classes">
                Classes not listed (comma separated)
              </Label>
              <Input
                id="extra-classes"
                value={extraClasses}
                onChange={(event) => setExtraClasses(event.target.value)}
                placeholder="e.g. Alim 1st year"
              />
            </div>
          )}
        </div>

        {conflicts.length > 0 && (
          <div
            role="alert"
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 rounded-lg p-3 text-sm",
              toneClass.warning
            )}
          >
            <p>
              {conflicts.join(", ")} already{" "}
              {conflicts.length === 1 ? "has" : "have"} an open form.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setClasses((current) =>
                  current.filter((name) => !takenBy.has(name))
                );
                setExtraClasses((current) =>
                  current
                    .split(",")
                    .map((name) => name.trim())
                    .filter((name) => name && !takenBy.has(name))
                    .join(", ")
                );
              }}
            >
              Remove from this form
            </Button>
          </div>
        )}

        {isTemplate && (
          <div className="space-y-3 border-t pt-5">
            <div>
              <h3 className="text-sm font-semibold">Schedule (optional)</h3>
              <p className="text-muted-foreground text-sm">
                Dhaka time. Applications are accepted only between these dates,
                and only while the switch is on.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="window-opens">Opens on</Label>
                <div className="flex gap-2">
                  <Input
                    id="window-opens"
                    type="date"
                    value={opens.date}
                    onChange={(event) =>
                      setOpens({ ...opens, date: event.target.value })
                    }
                  />
                  <Input
                    type="time"
                    aria-label="Opening time"
                    value={opens.time}
                    disabled={!opens.date}
                    onChange={(event) =>
                      setOpens({ ...opens, time: event.target.value })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="window-closes">Closes on</Label>
                <div className="flex gap-2">
                  <Input
                    id="window-closes"
                    type="date"
                    value={closes.date}
                    onChange={(event) =>
                      setCloses({ ...closes, date: event.target.value })
                    }
                  />
                  <Input
                    type="time"
                    aria-label="Closing time"
                    value={closes.time}
                    disabled={!closes.date}
                    onChange={(event) =>
                      setCloses({ ...closes, time: event.target.value })
                    }
                  />
                </div>
              </div>
            </div>
            {(opens.date || closes.date) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setOpens({ date: "", time: "" });
                  setCloses({ date: "", time: "" });
                }}
              >
                Clear dates
              </Button>
            )}
          </div>
        )}
      </div>
    </DialogShell>
  );
}
