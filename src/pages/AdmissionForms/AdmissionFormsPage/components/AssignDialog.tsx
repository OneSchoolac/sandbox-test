import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import { DialogShell } from "@/components/DialogShell";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { SearchInput } from "@/components/SearchInput";
import { useInstitutes } from "@/pages/Institutes/shared/store";
import type { AdmissionFormDefinition } from "@/types/formBuilder";
import { useMemo, useState } from "react";
import { assignmentStatus, plural } from "../summary";

type AssignDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: AdmissionFormDefinition;
  onSave: (instituteIds: string[]) => void;
  saving?: boolean;
};

// 02.07 · Assign to institutes. Described in the interaction map but no frame
// exists; layout follows the other Owner dialogs.
export function AssignDialog({
  open,
  onOpenChange,
  form,
  onSave,
  saving = false,
}: AssignDialogProps) {
  const institutes = useInstitutes();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(
    () => new Set(form.assignedInstituteIds)
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return institutes.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.eiin.includes(q) ||
        item.district.toLowerCase().includes(q)
    );
  }, [institutes, query]);

  const statusOf = (id: string) =>
    assignmentStatus(form.assignments?.find((item) => item.instituteId === id));

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const setVisible = (on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      visible.forEach((item) =>
        on ? next.add(item.id) : next.delete(item.id)
      );
      return next;
    });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Assign to institutes"
      description={`Institutes you tick can use “${form.name}” for ${
        form.purpose === "readmission"
          ? "re-admission of current students"
          : "admission"
      }. Their admins pick the classes and open it.`}
      footer={
        <>
          <p className="text-muted-foreground mr-auto self-center text-sm">
            {plural(selected.size, "institute")} selected
          </p>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={saving}
            onClick={() => onSave([...selected])}
          >
            Save assignment
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            placeholder="Name, EIIN or district"
            aria-label="Search institutes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="min-w-48 flex-1"
          />
          <Button variant="ghost" onClick={() => setVisible(true)}>
            Select all
          </Button>
          <Button variant="ghost" onClick={() => setVisible(false)}>
            Clear all
          </Button>
        </div>
        <ul className="divide-y rounded-lg border">
          {visible.map((institute) => {
            const id = `assign-${institute.id}`;
            return (
              <li key={institute.id}>
                <label
                  htmlFor={id}
                  className="hover:bg-muted/50 flex cursor-pointer items-center gap-3 px-3 py-2.5"
                >
                  <Checkbox
                    id={id}
                    checked={selected.has(institute.id)}
                    onCheckedChange={(on) => toggle(institute.id, on === true)}
                    className="dark:data-[state=checked]:border-ring dark:data-[state=checked]:bg-ring size-4.5"
                  />
                  <InitialsAvatar
                    initials={institute.initials}
                    tone={institute.avatarTone}
                    shape="square"
                    className="size-8"
                  />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-sm font-medium">
                      {institute.name}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      EIIN {institute.eiin} · {institute.district}
                      {statusOf(institute.id).detail
                        ? ` · ${statusOf(institute.id).detail}`
                        : ""}
                    </span>
                  </span>
                  {form.assignedInstituteIds.includes(institute.id) && (
                    <StatusBadge
                      tone={statusOf(institute.id).tone}
                      className="shrink-0"
                    >
                      {statusOf(institute.id).label}
                    </StatusBadge>
                  )}
                </label>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className="text-muted-foreground px-3 py-6 text-center text-sm">
              No institutes match “{query}”.
            </li>
          )}
        </ul>
      </div>
    </DialogShell>
  );
}
