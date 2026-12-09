import { reportError } from "@/api/errors";
import { routineKeys, useAvailability, useRooms } from "@/api/hooks/useRoutine";
import {
  useInstituteSubjects,
  useSchoolMutation,
  useTeachers,
} from "@/api/hooks/useSchool";
import {
  checkEntry,
  createEntry,
  deleteEntry,
  updateEntry,
  type ApiClash,
  type ApiRoutineEntry,
  type ApiRoutineOverview,
  type ApiSectionRoutine,
  type ApiWarning,
} from "@/api/services/routineService";
import { isApiError } from "@/api/services/identityService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormDescription from "@/components/common/Form/FormDescription";
import FormItem from "@/components/common/Form/FormItem";
import FormMessage from "@/components/common/Form/FormMessage";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectGroup } from "@/components/common/Select/SelectGroup";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectLabel } from "@/components/common/Select/SelectLabel";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { FieldLabel, FormTextField } from "@/components/FormFields/FormTextField";
import { useDebounced } from "@/hooks/useDebounced";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconChevronDown, IconCopy, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { FormProvider, useForm, type Path } from "react-hook-form";
import { toast } from "react-toastify";
import { ACTIVITY, entrySchema, NONE, toEntryBody, type EntryValues } from "../schema";
import { byWeekOrder, classPeriods, DAY_NAMES, entryWhat, span } from "../utils";
import { ClashNotes } from "./ClashNotes";

export type EntryTarget =
  | { mode: "add"; weekday: number; periodId: string }
  | { mode: "edit"; entry: ApiRoutineEntry };

type EntryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: ApiSectionRoutine;
  overview: ApiRoutineOverview["items"];
  target: EntryTarget;
  /** Edit mode: open "Repeat on other days" for this class. */
  onRepeat?: (entry: ApiRoutineEntry) => void;
};

type Option = { value: string; label: string; hint?: string; disabled?: boolean };

/** Add or edit one class. Clashes are checked as you choose, before Save. */
export function EntryDialog({ open, onOpenChange, data, overview, target, onRepeat }: EntryDialogProps) {
  const schedule = data.schedule!;
  const section = data.section;
  const entry = target.mode === "edit" ? target.entry : null;
  const [moreOpen, setMoreOpen] = useState(
    !!entry && (!!entry.group_label || !!entry.note || entry.combined_with.length > 0)
  );
  const [serverClashes, setServerClashes] = useState<ApiClash[]>([]);

  const form = useForm<EntryValues>({
    resolver: zodResolver(entrySchema),
    defaultValues: entry
      ? {
          weekday: String(entry.weekday),
          periodId: entry.bell_period_id,
          subjectId: entry.subject?.id ?? ACTIVITY,
          title: entry.subject ? "" : (entry.title ?? ""),
          teacherId: entry.teacher?.id ?? NONE,
          roomId: entry.room?.id ?? NONE,
          groupLabel: entry.group_label ?? "",
          note: entry.note ?? "",
          combineSectionIds: entry.combined_with.map((item) => item.class_section_id),
        }
      : {
          weekday: String(target.mode === "add" ? target.weekday : 0),
          periodId: target.mode === "add" ? target.periodId : "",
          subjectId: "",
          title: "",
          teacherId: NONE,
          roomId: NONE,
          groupLabel: "",
          note: "",
          combineSectionIds: [],
        },
  });
  const values = form.watch();

  // ------------------------------------------------------------ options

  const subjects = useInstituteSubjects();
  const teachers = useTeachers({ page_size: 100 });
  const rooms = useRooms();
  const usesRooms = (rooms.data?.items.length ?? 0) > 0;
  const availability = useAvailability(
    values.weekday && values.periodId
      ? {
          class_section_id: section.id,
          weekday: Number(values.weekday),
          bell_period_id: values.periodId,
          exclude_entry_id: entry?.id,
        }
      : null
  );
  const busyTeachers = useMemo(() => availability.data?.teachers ?? {}, [availability.data]);
  const busyRooms = availability.data?.rooms ?? {};

  const assignedFor = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s.teacher])),
    [data.subjects]
  );

  const subjectGroups = useMemo(() => {
    const own = data.subjects.map((s) => ({ value: s.id, label: s.name }));
    const ownIds = new Set(own.map((o) => o.value));
    const other = (subjects.data?.items ?? [])
      .filter((s) => !ownIds.has(s.id))
      .map((s) => ({ value: s.id, label: s.name_en }))
      .sort((a, b) => a.label.localeCompare(b.label));
    if (entry?.subject && !ownIds.has(entry.subject.id) && !other.some((o) => o.value === entry.subject!.id))
      other.unshift({ value: entry.subject.id, label: entry.subject.name });
    return { own, other };
  }, [data.subjects, subjects.data, entry]);

  const assigned = assignedFor.get(values.subjectId) ?? null;
  const teacherOptions: Option[] = useMemo(() => {
    const list = (teachers.data?.items ?? []).filter(
      (t) => t.employment_status !== "former" || t.id === entry?.teacher?.id
    );
    list.sort(
      (a, b) =>
        Number(b.id === assigned?.id) - Number(a.id === assigned?.id) ||
        a.name.localeCompare(b.name)
    );
    return list.map((t) => {
      const busy = busyTeachers[t.id];
      const hint = busy
        ? `Busy · ${busy}`
        : t.id === assigned?.id
          ? "Assigned to this subject"
          : t.employment_status === "leave"
            ? "On leave"
            : undefined;
      return { value: t.id, label: t.name, hint, disabled: !!busy };
    });
  }, [teachers.data, busyTeachers, assigned, entry]);

  const roomOptions: Option[] = (rooms.data?.items ?? [])
    .filter((r) => !r.archived || r.id === entry?.room?.id)
    .map((r) => {
      const busy = busyRooms[r.id];
      return {
        value: r.id,
        label: r.name,
        hint: busy
          ? `Busy · ${busy}`
          : r.capacity
            ? `${r.capacity} seats${r.capacity < section.student_count ? " · too small" : ""}`
            : undefined,
        disabled: !!busy,
      };
    });

  const combineOptions = overview.filter(
    (item) =>
      item.class_section_id !== section.id &&
      item.routine?.bell_schedule_id === schedule.id
  );

  // Picking a subject fills in its assigned teacher, unless a teacher was chosen by hand.
  const teacherChosenByHand = useRef(!!entry?.teacher);
  const onSubjectChange = (subjectId: string) => {
    form.setValue("subjectId", subjectId, { shouldValidate: true });
    const teacher = assignedFor.get(subjectId);
    if (!teacherChosenByHand.current)
      form.setValue("teacherId", teacher && !busyTeachers[teacher.id] ? teacher.id : NONE);
  };

  // ------------------------------------------------------------ live check

  const ready =
    !!values.weekday &&
    !!values.periodId &&
    !!values.subjectId &&
    (values.subjectId !== ACTIVITY || values.title.trim().length > 0);
  const body = ready ? toEntryBody(values) : null;
  const debounced = useDebounced(body, 300);
  const check = useQuery({
    queryKey: ["routine", "check", section.id, entry?.id, debounced],
    queryFn: () =>
      checkEntry({ ...debounced!, class_section_id: section.id, exclude_entry_id: entry?.id }),
    enabled: !!debounced,
    staleTime: 0,
    retry: false,
  });
  const clashes = serverClashes.length ? serverClashes : (check.data?.clashes ?? []);
  const warnings: ApiWarning[] = check.data?.warnings ?? [];
  const settling = JSON.stringify(body) !== JSON.stringify(debounced);

  // ------------------------------------------------------------ save / remove

  const save = useSchoolMutation({
    mutationFn: (v: EntryValues) =>
      entry ? updateEntry(entry.id, toEntryBody(v)) : createEntry(section.id, toEntryBody(v)),
    invalidate: [routineKeys.all],
    success: (result) =>
      `${entryWhat(result.entry)} ${entry ? "updated" : "added"} for ${DAY_NAMES[result.entry.weekday]}, ${result.entry.period_label}`,
    onSuccess: (result) => {
      if (result.warnings.length)
        toast.warning(result.warnings.map((w) => w.message).join(" "));
      onOpenChange(false);
    },
    onError: (err) => {
      if (isApiError(err) && err.error === ("routine_clash" as typeof err.error)) {
        setServerClashes((err.details.clashes as ApiClash[]) ?? []);
        return true;
      }
      reportError(err, form, {
        bell_period_id: "periodId",
        subject_id: "subjectId",
        teacher_profile_id: "teacherId",
        room_id: "roomId",
        group_label: "groupLabel",
        combine_section_ids: "combineSectionIds",
      });
      return true;
    },
  });

  const remove = useSchoolMutation({
    mutationFn: (onlyThis: boolean) => deleteEntry(entry!.id, onlyThis),
    invalidate: [routineKeys.all],
    success: (_, onlyThis) =>
      onlyThis ? `Removed from ${section.label}` : `${entryWhat(entry!)} removed`,
    onSuccess: () => onOpenChange(false),
  });

  const blocked = clashes.length > 0 && !settling;
  const periods = classPeriods(schedule.periods);
  const period = schedule.periods.find((p) => p.id === values.periodId);

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={entry ? `Edit ${entryWhat(entry)}` : "Add a class"}
      description={
        <>
          {section.label}
          {values.weekday && period
            ? ` · ${DAY_NAMES[Number(values.weekday)]}, ${period.label} (${span(period.starts_at, period.ends_at)})`
            : ""}
        </>
      }
      onSubmit={form.handleSubmit((v) => save.mutate(v))}
      footer={
        <>
          {entry && (
            <div className="mr-auto flex flex-wrap gap-2">
              {entry.combined_with.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(true)}
                >
                  Remove from {section.label} only
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="text-destructive hover:text-destructive"
                disabled={remove.isPending}
                onClick={() => remove.mutate(false)}
              >
                <IconTrash />
                {entry.combined_with.length ? "Remove everywhere" : "Remove"}
              </Button>
              {onRepeat && (
                <Button type="button" variant="ghost" size="lg" onClick={() => onRepeat(entry)}>
                  <IconCopy />
                  Repeat on other days
                </Button>
              )}
            </div>
          )}
          <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={save.isPending || blocked}
            title={blocked ? "Fix the clash first" : undefined}
          >
            {save.isPending ? "Saving…" : entry ? "Save changes" : "Add class"}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5" onChange={() => setServerClashes([])}>
          <div className="grid gap-5 sm:grid-cols-2">
            <PickField
              form={form}
              name="weekday"
              label="Day"
              onPicked={() => setServerClashes([])}
              options={[...schedule.weekdays]
                .sort(byWeekOrder)
                .map((d) => ({ value: String(d), label: DAY_NAMES[d] }))}
            />
            <PickField
              form={form}
              name="periodId"
              label="Period"
              onPicked={() => setServerClashes([])}
              options={periods.map((p) => ({
                value: p.id,
                label: `${p.label} · ${span(p.starts_at, p.ends_at)}`,
              }))}
            />
          </div>

          <FormField
            control={form.control}
            name="subjectId"
            render={({ field }) => (
              <FormItem>
                <FieldLabel label="Subject" required />
                <Select value={field.value} onValueChange={onSubjectChange}>
                  <FormControl>
                    <SelectTrigger className="w-full data-[size=default]:h-11">
                      <SelectValue placeholder="Choose a subject" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {subjectGroups.own.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>{section.label}’s subjects</SelectLabel>
                        {subjectGroups.own.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    <SelectGroup>
                      <SelectLabel>Not a subject</SelectLabel>
                      <SelectItem value={ACTIVITY}>
                        Activity (Assembly, Library, Games…)
                      </SelectItem>
                    </SelectGroup>
                    {subjectGroups.other.length > 0 && (
                      <SelectGroup>
                        <SelectLabel>Other subjects of the school</SelectLabel>
                        {subjectGroups.other.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
                <FormMessage className="text-xs" />
              </FormItem>
            )}
          />

          {values.subjectId === ACTIVITY && (
            <FormTextField<EntryValues>
              name="title"
              label="Activity name"
              placeholder="e.g. Assembly"
              required
            />
          )}

          <div className={usesRooms ? "grid gap-5 sm:grid-cols-2" : "grid gap-5"}>
            <PickField
              form={form}
              name="teacherId"
              label="Teacher"
              onPicked={() => {
                teacherChosenByHand.current = true;
                setServerClashes([]);
              }}
              options={[{ value: NONE, label: "No teacher yet" }, ...teacherOptions]}
              description={
                assigned && values.teacherId !== assigned.id
                  ? `${assigned.name} is assigned to this subject.`
                  : "Busy teachers are greyed out."
              }
            />
            {usesRooms && (
              <PickField
                form={form}
                name="roomId"
                label="Room"
                onPicked={() => setServerClashes([])}
                options={[{ value: NONE, label: "No room" }, ...roomOptions]}
                description={`${section.student_count} students in ${section.label}.`}
              />
            )}
          </div>

          <div>
            <Button
              type="button"
              variant="link"
              className="dark:text-ring h-auto px-0"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              <IconChevronDown className={moreOpen ? "rotate-180 transition" : "transition"} />
              Groups, combined classes and notes
            </Button>
            {moreOpen && (
              <div className="mt-3 grid gap-5 rounded-lg border p-4">
                <FormTextField<EntryValues>
                  name="groupLabel"
                  label="Group name"
                  placeholder="e.g. Biology group"
                  description="For classes that run side by side in this section: give each a different group name."
                />
                <FormField
                  control={form.control}
                  name="combineSectionIds"
                  render={({ field }) => (
                    <FormItem>
                      <FieldLabel label="Taught together with" />
                      {combineOptions.length === 0 ? (
                        <FormDescription className="text-xs">
                          Other sections on {schedule.name} can share this class (one teacher, one
                          room). None have a routine on these bell times yet.
                        </FormDescription>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {combineOptions.map((item) => (
                            <CheckboxField
                              key={item.class_section_id}
                              label={item.label}
                              checked={field.value.includes(item.class_section_id)}
                              onCheckedChange={(checked) => {
                                setServerClashes([]);
                                field.onChange(
                                  checked
                                    ? [...field.value, item.class_section_id]
                                    : field.value.filter((id) => id !== item.class_section_id)
                                );
                              }}
                            />
                          ))}
                        </div>
                      )}
                      <FormMessage className="text-xs" />
                    </FormItem>
                  )}
                />
                <FormTextField<EntryValues>
                  name="note"
                  label="Note on the routine"
                  placeholder="e.g. Practical in the science lab"
                />
              </div>
            )}
          </div>

          <ClashNotes
            clashes={clashes}
            warnings={warnings}
            checking={!!body && (settling || check.isFetching)}
            checked={!!debounced && check.isSuccess}
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}

type PickFieldProps = {
  form: ReturnType<typeof useForm<EntryValues>>;
  name: Path<EntryValues>;
  label: string;
  options: Option[];
  description?: string;
  onPicked?: () => void;
};

/** A select whose options can be disabled with a reason ("Busy · Class 10 B · English"). */
function PickField({ form, name, label, options, description, onPicked }: PickFieldProps) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start">
          <FieldLabel label={label} />
          <Select
            value={String(field.value ?? "")}
            onValueChange={(value) => {
              field.onChange(value);
              onPicked?.();
            }}
          >
            <FormControl>
              <SelectTrigger className="w-full data-[size=default]:h-11">
                <SelectValue placeholder="Choose" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="truncate">{option.label}</span>
                    {option.hint && (
                      <span className="text-muted-foreground truncate text-xs">{option.hint}</span>
                    )}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {description && <FormDescription className="text-xs">{description}</FormDescription>}
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}
