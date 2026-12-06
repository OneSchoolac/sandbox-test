import Button from "@/components/common/Button";
import { fieldTypes } from "@/components/FormEngine/fieldTypes";
import { localize } from "@/components/FormEngine/utils";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import type { FormFieldDef, FormSectionDef } from "@/types/formBuilder";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { IconGripVertical, IconPencil } from "@tabler/icons-react";
import { audiencePresets } from "../templates";
import { plural } from "../summary";

/** "Class 9–10" for a known preset, otherwise "2 classes". */
function audienceLabel(classes: string[] | undefined) {
  if (!classes?.length) return undefined;
  const preset = audiencePresets.find(
    (item) =>
      item.classes.length === classes.length &&
      item.classes.every((name) => classes.includes(name))
  );
  return preset?.label ?? plural(classes.length, "class");
}

type FieldRowProps = {
  field: FormFieldDef;
  onEdit: () => void;
};

function FieldRow({ field, onEdit }: FieldRowProps) {
  const sortable = useSortable({ id: field.id });
  const audience = audienceLabel(field.showForClasses);
  const label = localize(field.label);

  return (
    <li
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={cn(
        "bg-card flex items-center gap-2 border-b px-2 py-1.5 last:border-b-0 sm:gap-3",
        sortable.isDragging && "relative z-10 shadow-md"
      )}
    >
      <button
        type="button"
        {...sortable.attributes}
        {...sortable.listeners}
        aria-label={`Reorder ${label}`}
        className="text-muted-foreground/60 hover:text-foreground focus-visible:ring-ring/50 flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md outline-none focus-visible:ring-[3px] active:cursor-grabbing"
      >
        <IconGripVertical className="size-4" />
      </button>
      <button
        type="button"
        onClick={onEdit}
        className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm hover:underline"
      >
        <span className="truncate">{label}</span>
        {audience && (
          <span className="text-muted-foreground hidden shrink-0 text-xs no-underline md:inline">
            · {audience}
          </span>
        )}
        {field.showWhen && (
          <span className="text-muted-foreground hidden shrink-0 text-xs md:inline">
            · conditional
          </span>
        )}
      </button>
      <StatusBadge className="hidden w-24 justify-start rounded-md sm:inline-flex">
        {fieldTypes[field.type].label}
      </StatusBadge>
      <span
        className={cn(
          "w-18 text-sm",
          field.required ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {field.required ? "Required" : "Optional"}
      </span>
      <Button variant="ghost" size="icon" className="size-8" onClick={onEdit}>
        <IconPencil />
        <span className="sr-only">Edit {label}</span>
      </Button>
    </li>
  );
}

type SectionBlockProps = {
  section: FormSectionDef;
  index: number;
  onEditField: (field: FormFieldDef) => void;
  onAddField: () => void;
  onEditSection: () => void;
  onMoveField: (from: number, to: number) => void;
};

export function SectionBlock({
  section,
  index,
  onEditField,
  onAddField,
  onEditSection,
  onMoveField,
}: SectionBlockProps) {
  const title = localize(section.title);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = section.fields.findIndex((field) => field.id === active.id);
    const to = section.fields.findIndex((field) => field.id === over.id);
    if (from >= 0 && to >= 0) onMoveField(from, to);
  };

  return (
    <section
      aria-label={title}
      className="bg-card overflow-hidden rounded-xl border"
    >
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold",
            toneClass.brand
          )}
        >
          {index + 1}
        </span>
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold">
          {title}
        </h3>
        <span className="text-muted-foreground text-xs">
          {plural(section.fields.length, "field")}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={onEditSection}
        >
          <IconPencil />
          <span className="sr-only">Rename {title}</span>
        </Button>
      </header>

      {section.fields.length > 0 ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis]}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={section.fields.map((field) => field.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul>
              {section.fields.map((field) => (
                <FieldRow
                  key={field.id}
                  field={field}
                  onEdit={() => onEditField(field)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : (
        <p className="text-muted-foreground px-4 py-5 text-center text-sm">
          No fields yet.
        </p>
      )}

      <div className="p-3">
        <Button
          variant="outline"
          onClick={onAddField}
          className="border-ring/40 text-ring hover:text-ring hover:bg-ring/5 w-full border-dashed bg-transparent font-semibold shadow-none dark:bg-transparent"
        >
          + Add field to {title}
        </Button>
      </div>
    </section>
  );
}
