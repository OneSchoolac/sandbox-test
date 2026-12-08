import { schoolKeys, useSchoolMutation } from "@/api/hooks/useSchool";
import {
  createSection,
  deleteSection,
  renameSection,
  updateClassLevel,
  type ApiSection,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Switch } from "@/components/common/Switch";
import { DialogShell } from "@/components/DialogShell";
import { DEFAULT_SECTION_NAME } from "@/utils/sections";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import type { QueryKey } from "@tanstack/react-query";
import { useState } from "react";
import type { ClassRow, ClassStructure } from "../../shared/school";
import { SectionNamesInput } from "./SectionNamesInput";

type EditSectionsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: ClassRow;
  structure: ClassStructure;
};

const isReserved = (name: string) =>
  name.trim().toLowerCase() === DEFAULT_SECTION_NAME.toLowerCase();

/** Rename, add or delete a class's sections, or teach it as one group. */
export function EditSectionsDialog({
  open,
  onOpenChange,
  row,
  structure,
}: EditSectionsDialogProps) {
  const { year } = structure;
  const invalidate: QueryKey[] = [
    schoolKeys.classLevels,
    schoolKeys.sections(year?.id),
    schoolKeys.students,
  ];
  const names = row.sections.map((section) => section.name);
  const [firstName, setFirstName] = useState("A");

  const add = useSchoolMutation({
    mutationFn: (name: string) => {
      if (!year) throw new Error("No current academic year");
      return createSection({
        academic_year_id: year.id,
        class_level_id: row.id,
        name,
        class_teacher_profile_id: null,
      });
    },
    invalidate,
    success: (_, name) => `${name} was added to ${row.name}`,
  });
  const remove = useSchoolMutation({
    mutationFn: (section: ApiSection) => deleteSection(section.id),
    invalidate,
    success: (_, section) => `${section.name} was deleted`,
  });

  // Turning sections off keeps the one section, renamed to the hidden name.
  const turnOff = useSchoolMutation({
    mutationFn: async () => {
      const [only] = row.sections;
      await updateClassLevel(row.id, { uses_sections: false });
      if (only && only.name !== DEFAULT_SECTION_NAME)
        await renameSection(only.id, DEFAULT_SECTION_NAME);
      if (!only && year)
        await createSection({
          academic_year_id: year.id,
          class_level_id: row.id,
          name: DEFAULT_SECTION_NAME,
          class_teacher_profile_id: null,
        });
    },
    invalidate,
    success: () => `${row.name} is now taught without sections`,
  });
  // Turning them on names the existing group as the first section.
  const turnOn = useSchoolMutation({
    mutationFn: async (name: string) => {
      await updateClassLevel(row.id, { uses_sections: true });
      const hidden = row.sections.find((section) => isReserved(section.name));
      if (hidden) await renameSection(hidden.id, name);
    },
    invalidate,
    success: (_, name) => `${row.name} now has sections, starting with ${name}`,
  });

  const busy =
    add.isPending || remove.isPending || turnOff.isPending || turnOn.isPending;
  const canTurnOff = row.sections.length <= 1;
  const firstNameError = !firstName.trim()
    ? "Enter a name"
    : isReserved(firstName)
      ? `“${DEFAULT_SECTION_NAME}” is reserved`
      : undefined;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title={`Sections · ${row.name}`}
      description={
        year
          ? `Sections of ${year.name}. A section with students, teachers or exam papers can't be deleted.`
          : "Set up the academic year first."
      }
      footer={
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => onOpenChange(false)}
        >
          Done
        </Button>
      }
    >
      <div className="grid gap-5">
        <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
          <div className="grid gap-0.5">
            <p id="uses-sections-label" className="text-sm font-medium">
              Split into sections
            </p>
            <p className="text-muted-foreground text-xs">
              {row.usesSections
                ? canTurnOff
                  ? "Turn off when every student shares one room, roll list and subjects."
                  : "Delete or merge sections down to one before turning this off."
                : "Students share one roll list, class teacher and subjects."}
            </p>
          </div>
          <Switch
            aria-labelledby="uses-sections-label"
            checked={row.usesSections}
            disabled={busy || !year || (row.usesSections && !canTurnOff)}
            onCheckedChange={(on) => {
              if (!on) turnOff.mutate();
            }}
          />
        </div>

        {!row.usesSections ? (
          <div className="grid gap-2">
            <label htmlFor="first-section" className="text-sm font-medium">
              Name the current group to start using sections
            </label>
            <div className="flex gap-2">
              <Input
                id="first-section"
                value={firstName}
                maxLength={60}
                aria-invalid={!!firstNameError || undefined}
                onChange={(event) => setFirstName(event.target.value)}
              />
              <Button
                type="button"
                disabled={busy || !year || !!firstNameError}
                onClick={() => turnOn.mutate(firstName.trim())}
              >
                Use sections
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              {firstNameError ??
                "Current students stay in this first section. Add more after."}
            </p>
          </div>
        ) : (
          <>
            {row.sections.length ? (
              <ul className="divide-y rounded-lg border">
                {row.sections.map((section) => (
                  <SectionRow
                    key={`${section.id}-${section.name}`}
                    section={section}
                    taken={names.filter((name) => name !== section.name)}
                    busy={busy}
                    invalidate={invalidate}
                    onDelete={() => remove.mutate(section)}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground rounded-lg bg-muted/40 px-4 py-6 text-center text-sm">
                No sections in {year?.name ?? "this year"} yet.
              </p>
            )}
            {year && (
              <div className="grid gap-2">
                <p className="text-sm font-medium">Add a section</p>
                <SectionNamesInput
                  value={[]}
                  taken={names}
                  onChange={(next) => {
                    const name = next.at(-1);
                    if (name && !busy) add.mutate(name);
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </DialogShell>
  );
}

function SectionRow({
  section,
  taken,
  busy,
  invalidate,
  onDelete,
}: {
  section: ApiSection;
  taken: string[];
  busy: boolean;
  invalidate: QueryKey[];
  onDelete: () => void;
}) {
  const [name, setName] = useState(section.name);
  const trimmed = name.trim();
  const error = !trimmed
    ? "Enter a name"
    : isReserved(trimmed)
      ? `“${DEFAULT_SECTION_NAME}” is reserved`
      : taken.some((other) => other.toLowerCase() === trimmed.toLowerCase())
        ? "Another section has this name"
        : undefined;
  const changed = trimmed !== section.name;

  const rename = useSchoolMutation({
    mutationFn: () => renameSection(section.id, trimmed),
    invalidate,
    success: () => `${section.name} was renamed to ${trimmed}`,
  });

  return (
    <li className="grid gap-1 px-3 py-2.5">
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (changed && !error) rename.mutate();
        }}
      >
        <Input
          value={name}
          maxLength={60}
          aria-label={`Name of section ${section.name}`}
          aria-invalid={!!error || undefined}
          onChange={(event) => setName(event.target.value)}
          className="h-8"
        />
        <span className="text-muted-foreground w-24 shrink-0 text-right text-xs tabular-nums">
          {section.student_count} student
          {section.student_count === 1 ? "" : "s"}
        </span>
        {changed && (
          <Button
            type="submit"
            size="icon"
            className="size-8"
            disabled={!!error || rename.isPending}
          >
            <IconCheck />
            <span className="sr-only">Save name</span>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-destructive size-8"
          disabled={busy || section.student_count > 0}
          title={
            section.student_count > 0 ? "Move its students first" : undefined
          }
          onClick={onDelete}
        >
          <IconTrash />
          <span className="sr-only">Delete section {section.name}</span>
        </Button>
      </form>
      {changed && error && <p className="text-destructive text-xs">{error}</p>}
    </li>
  );
}
