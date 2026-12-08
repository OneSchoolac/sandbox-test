import {
  schoolKeys,
  useClassLevelSubjects,
  useInstituteSubjects,
  useSchoolMutation,
} from "@/api/hooks/useSchool";
import {
  replaceClassLevelSubjects,
  type ApiInstituteSubject,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetFooter from "@/components/common/Sheet/SheetFooter";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { Switch } from "@/components/common/Switch";
import { Input } from "@/components/common/Input";
import { QueryState } from "@/components/QueryState";
import {
  combineQueries,
  type ClassRow,
  type ClassStructure,
} from "../../shared/school";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

type ClassSubjectsSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: ClassRow;
  structure: ClassStructure;
};

/** Which of the institute's subjects a class teaches, and which are required. */
export function ClassSubjectsSheet({
  open,
  onOpenChange,
  row,
  structure,
}: ClassSubjectsSheetProps) {
  const current = useClassLevelSubjects(row.id);
  const subjects = useInstituteSubjects();
  const query = combineQueries([current, subjects]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b px-6 py-5 pr-12">
          <SheetTitle className="text-lg">Subjects · {row.name}</SheetTitle>
          <SheetDescription>
            {row.usesSections
              ? `Every section of this class teaches these subjects${row.sections.length ? `; ${row.sections.length} section${row.sections.length === 1 ? "" : "s"} in ${structure.year?.name ?? "this year"} update on save` : ""}.`
              : "Every student in this class takes these subjects."}
          </SheetDescription>
        </SheetHeader>
        <QueryState query={query} label="subjects" loadingClassName="m-6 h-64">
          {current.data && subjects.data && (
            <SubjectsForm
              row={row}
              structure={structure}
              subjects={subjects.data.items}
              initial={current.data.items.map(
                ({ subject_id, is_required }) => ({
                  subject_id,
                  is_required,
                })
              )}
              onClose={() => onOpenChange(false)}
            />
          )}
        </QueryState>
      </SheetContent>
    </Sheet>
  );
}

type Choice = { subject_id: string; is_required: boolean };

function SubjectsForm({
  row,
  structure,
  subjects,
  initial,
  onClose,
}: {
  row: ClassRow;
  structure: ClassStructure;
  subjects: ApiInstituteSubject[];
  initial: Choice[];
  onClose: () => void;
}) {
  const [chosen, setChosen] = useState(
    () => new Map(initial.map((item) => [item.subject_id, item.is_required]))
  );
  const [search, setSearch] = useState("");

  const save = useSchoolMutation({
    mutationFn: () =>
      replaceClassLevelSubjects(
        row.id,
        [...chosen].map(([subject_id, is_required]) => ({
          subject_id,
          is_required,
        }))
      ),
    invalidate: [
      schoolKeys.subjects,
      schoolKeys.classLevelSubjects(row.id),
      schoolKeys.sections(structure.year?.id),
    ],
    success: (result) =>
      row.usesSections && result.synced_section_count
        ? `Subjects saved · ${result.synced_section_count} section${result.synced_section_count === 1 ? "" : "s"} updated`
        : `Subjects saved for ${row.name}`,
    onSuccess: onClose,
  });

  const term = search.trim().toLowerCase();
  const visible = subjects
    .filter(
      (subject) =>
        !term ||
        `${subject.name_en} ${subject.code}`.toLowerCase().includes(term)
    )
    // Chosen first, then by code.
    .sort(
      (a, b) =>
        Number(chosen.has(b.id)) - Number(chosen.has(a.id)) ||
        a.code.localeCompare(b.code)
    );

  const toggle = (id: string, on: boolean) =>
    setChosen((map) => {
      const next = new Map(map);
      if (on) next.set(id, next.get(id) ?? true);
      else next.delete(id);
      return next;
    });
  const setRequired = (id: string, required: boolean) =>
    setChosen((map) => new Map(map).set(id, required));

  return (
    <>
      <div className="grid flex-1 content-start gap-4 overflow-y-auto px-6 py-5">
        {subjects.length ? (
          <>
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search subjects"
              aria-label="Search subjects"
            />
            <p className="text-muted-foreground text-xs">
              {chosen.size} of {subjects.length} subjects chosen. Optional
              subjects are electives students pick.
            </p>
            <ul className="divide-y rounded-lg border">
              {visible.map((subject) => {
                const on = chosen.has(subject.id);
                const id = `class-subject-${subject.id}`;
                return (
                  <li
                    key={subject.id}
                    className="flex items-center gap-3 px-3 py-2.5"
                  >
                    <Checkbox
                      id={id}
                      checked={on}
                      onCheckedChange={(value) =>
                        toggle(subject.id, value === true)
                      }
                    />
                    <label
                      htmlFor={id}
                      className="min-w-0 flex-1 cursor-pointer"
                    >
                      <span className="block truncate text-sm font-medium">
                        {subject.name_en}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {subject.code}
                      </span>
                    </label>
                    {on && (
                      <label className="text-muted-foreground flex items-center gap-2 text-xs">
                        Required
                        <Switch
                          checked={chosen.get(subject.id)}
                          onCheckedChange={(value) =>
                            setRequired(subject.id, value)
                          }
                          aria-label={`${subject.name_en} is required`}
                        />
                      </label>
                    )}
                  </li>
                );
              })}
              {!visible.length && (
                <li className="text-muted-foreground px-3 py-6 text-center text-sm">
                  No subject matches “{search}”.
                </li>
              )}
            </ul>
          </>
        ) : (
          <p className="text-muted-foreground rounded-lg bg-muted/40 px-4 py-8 text-center text-sm">
            The school has no subjects yet.
          </p>
        )}
        <p className="text-muted-foreground text-xs">
          Missing a subject?{" "}
          <Link
            to="/classes"
            search={{ tab: "subjects" }}
            className="text-ring font-medium hover:underline"
            onClick={onClose}
          >
            Add it from the directory
          </Link>
          .
        </p>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t px-6 py-4">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? "Saving…" : "Save subjects"}
        </Button>
      </SheetFooter>
    </>
  );
}
