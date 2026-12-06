import { schoolKeys, useInstituteSubjects, useSchoolMutation, useSubjectDirectory } from "@/api/hooks/useSchool";
import { enableSubject, type SubjectLevel } from "@/api/services/schoolService";
import Checkbox from "@/components/common/Checkbox";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FilterSelect } from "@/components/FilterSelect";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { subjectGroupLabels, subjectLevelLabels } from "../../shared/school";
import { subjectTypeMeta } from "../../shared/utils";

type PickSubjectsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Figma A04.04 · Pick subjects from the OneSchool directory.
export function PickSubjectsDialog({ open, onOpenChange }: PickSubjectsDialogProps) {
  const directory = useSubjectDirectory();
  const enabled = useInstituteSubjects();
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<SubjectLevel | "all">("secondary");
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const added = new Set((enabled.data?.items ?? []).map((subject) => subject.id));
  const q = query.trim().toLowerCase();
  const subjects = directory.data?.items ?? [];
  const rows = subjects.filter(
    (subject) =>
      (level === "all" || subject.level === level) &&
      (!q ||
        subject.name_en.toLowerCase().includes(q) ||
        subject.code.toLowerCase().includes(q) ||
        (subject.name_bn ?? "").includes(query.trim()))
  );

  const toggle = (id: string, on: boolean) =>
    setPicked((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const save = useSchoolMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map(enableSubject)),
    invalidate: [schoolKeys.subjects],
    success: (results) => `${results.length} subject${results.length === 1 ? " was" : "s were"} added`,
    onSuccess: () => onOpenChange(false),
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Pick subjects from the directory"
      description="The directory is kept by OneSchool. Ticked subjects appear in your classes, exams and marks entry."
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={!picked.size || save.isPending}
            onClick={() => save.mutate([...picked])}
          >
            {save.isPending
              ? "Adding…"
              : `Add ${picked.size || ""} subject${picked.size === 1 ? "" : "s"}`}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput
            placeholder={`Search ${subjects.length} subjects`}
            aria-label="Search the subject directory"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="flex-1"
          />
          <FilterSelect
            label="Level"
            hideLabel
            value={level}
            onValueChange={(value) => setLevel(value as SubjectLevel | "all")}
            options={[
              { value: "all", label: "All levels" },
              ...(Object.keys(subjectLevelLabels) as SubjectLevel[]).map((value) => ({
                value,
                label: subjectLevelLabels[value],
              })),
            ]}
            className="sm:w-44"
          />
        </div>

        <QueryState query={directory} label="the subject directory" loadingClassName="h-72">
          {rows.length ? (
            <ul className="max-h-96 divide-y overflow-y-auto rounded-lg border">
              {rows.map((subject) => {
                const isAdded = added.has(subject.id);
                const id = `pick-${subject.id}`;
                return (
                  <li key={subject.id}>
                    <label
                      htmlFor={id}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3",
                        isAdded ? "bg-muted/40 cursor-default" : "hover:bg-muted/30 cursor-pointer"
                      )}
                    >
                      <Checkbox
                        id={id}
                        checked={isAdded || picked.has(subject.id)}
                        disabled={isAdded}
                        onCheckedChange={(value) => toggle(subject.id, value === true)}
                        className="dark:data-[state=checked]:border-ring dark:data-[state=checked]:bg-ring size-4.5"
                      />
                      <span className="text-muted-foreground w-10 font-mono text-xs">
                        {subject.code}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{subject.name_en}</span>
                        <span className="text-muted-foreground block text-xs">
                          {subjectLevelLabels[subject.level]} · {subjectGroupLabels[subject.group]} ·{" "}
                          {subjectTypeMeta[subject.type].label}
                        </span>
                      </span>
                      {isAdded && <StatusBadge>Already added</StatusBadge>}
                    </label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground bg-muted/40 rounded-lg px-4 py-8 text-center text-sm">
              {subjects.length
                ? `No directory subjects match “${query}”.`
                : "The OneSchool directory is empty."}
            </p>
          )}
        </QueryState>

        {picked.size > 0 && (
          <p className="text-ring text-sm font-semibold">
            {picked.size} new subject{picked.size === 1 ? "" : "s"} selected
          </p>
        )}
      </div>
    </DialogShell>
  );
}
