import { useAcademicYears, usePreviewStudentPromotions, useApplyStudentPromotions, useSections } from "@/api/hooks/useSchool";
import type { ApiStudentRow, PromotionBatchBody } from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { useEffect, useState } from "react";

type Placement = { sectionId: string; roll: string };
type Props = { open: boolean; onOpenChange: (open: boolean) => void; sourceYearId: string; students: ApiStudentRow[] };

export function PromotionDialog({ open, onOpenChange, sourceYearId, students }: Props) {
  const years = useAcademicYears();
  const [targetYearId, setTargetYearId] = useState("");
  const [selected, setSelected] = useState<Record<string, Placement>>({});
  const sections = useSections(targetYearId || undefined, open && !!targetYearId);
  const preview = usePreviewStudentPromotions();
  const apply = useApplyStudentPromotions();
  const sourceYear = years.data?.items.find((year) => year.id === sourceYearId);
  const targetOptions = (years.data?.items ?? []).filter((year) => year.id !== sourceYearId && (!sourceYear || year.starts_on > sourceYear.starts_on));
  const sectionOptions = sections.data?.items ?? [];
  const selectedIds = Object.keys(selected);

  const { reset: resetPreview } = preview;
  const { reset: resetApply } = apply;
  useEffect(() => {
    if (!open) return;
    setSelected({});
    resetPreview();
    resetApply();
    setTargetYearId("");
  }, [open, resetApply, resetPreview]);

  const placements = selectedIds.map((studentId) => ({
    student_id: studentId,
    class_section_id: selected[studentId].sectionId,
    roll_number: selected[studentId].roll ? Number(selected[studentId].roll) : null,
    group_name: null,
  }));

  const toggle = (row: ApiStudentRow) => {
    preview.reset();
    setSelected((current) => {
      if (current[row.student.id]) {
        const next = { ...current };
        delete next[row.student.id];
        return next;
      }
      return { ...current, [row.student.id]: { sectionId: "", roll: "" } };
    });
  };

  const update = (id: string, patch: Partial<Placement>) => {
    preview.reset();
    setSelected((current) => ({ ...current, [id]: { ...current[id], ...patch } }));
  };

  const batch = (): PromotionBatchBody | null => {
    if (!sourceYearId || !targetYearId || !placements.length || placements.some((item) => !item.class_section_id || (item.roll_number !== null && (!Number.isInteger(item.roll_number) || item.roll_number < 1)))) return null;
    return { from_academic_year_id: sourceYearId, to_academic_year_id: targetYearId, placements };
  };

  const runPreview = () => {
    const body = batch();
    if (body) preview.mutate(body);
  };

  const runApply = () => {
    const body = batch();
    if (body) apply.mutate({ ...body, idempotency_key: crypto.randomUUID() }, { onSuccess: () => onOpenChange(false) });
  };

  return <DialogShell
    open={open}
    onOpenChange={onOpenChange}
    size="xl"
    title="Promote students"
    description="Choose destination placements. You can place individual students in a different class for special consideration."
    footer={<>
      <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
      {preview.data?.valid ? <Button type="button" disabled={apply.isPending} onClick={runApply}>{apply.isPending ? "Promoting…" : "Confirm promotion"}</Button> : <Button type="button" disabled={!batch() || preview.isPending} onClick={runPreview}>{preview.isPending ? "Checking…" : "Review placements"}</Button>}
    </>}
  >
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">From academic year
          <select className="bg-background h-10 rounded-md border px-3 font-normal" value={sourceYearId} disabled><option value="">{years.isPending ? "Loading…" : "Current year"}</option>{years.data?.items.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">To academic year
          <select className="bg-background h-10 rounded-md border px-3 font-normal" value={targetYearId} onChange={(event) => { setTargetYearId(event.target.value); setSelected({}); preview.reset(); }}><option value="">Choose a year</option>{targetOptions.map((year) => <option key={year.id} value={year.id}>{year.name}</option>)}</select>
        </label>
      </div>
      <p className="text-muted-foreground text-xs">Select students from the current roster page (up to 12). Assign each student to a destination section; repeat a class when needed.</p>
      {!sourceYearId ? <p className="text-destructive text-sm">Set up a current academic year before promoting students.</p> : null}
      {targetYearId && sections.isPending ? <p className="text-muted-foreground text-sm">Loading destination sections…</p> : null}
      {targetYearId && !sections.isPending && !sectionOptions.length ? <p className="text-destructive text-sm">Add sections to the destination academic year first.</p> : null}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-muted/50 text-muted-foreground text-xs"><tr><th className="w-10 px-3 py-2"></th><th className="px-3 py-2">Student</th><th className="px-3 py-2">Destination section</th><th className="w-24 px-3 py-2">New roll</th></tr></thead>
          <tbody>{students.map((row) => {
            const id = row.student.id;
            const placement = selected[id];
            const name = [row.student.given_name, row.student.middle_name, row.student.family_name].filter(Boolean).join(" ");
            return <tr key={id} className="border-t">
              <td className="px-3 py-2"><input type="checkbox" aria-label={"Select " + name} checked={!!placement} disabled={!targetYearId || !sectionOptions.length || (!placement && selectedIds.length >= 500)} onChange={() => toggle(row)} /></td>
              <td className="px-3 py-2"><span className="font-medium">{name}</span><span className="text-muted-foreground ml-2 text-xs">{row.student.admission_number}</span></td>
              <td className="px-3 py-2"><select className="bg-background h-9 w-full rounded-md border px-2" value={placement?.sectionId ?? ""} disabled={!placement} onChange={(event) => update(id, { sectionId: event.target.value })}><option value="">Choose section</option>{sectionOptions.map((section) => <option key={section.id} value={section.id}>{section.name}</option>)}</select></td>
              <td className="px-3 py-2"><input aria-label={"New roll for " + name} className="bg-background h-9 w-20 rounded-md border px-2" type="number" min="1" value={placement?.roll ?? ""} disabled={!placement} onChange={(event) => update(id, { roll: event.target.value })} /></td>
            </tr>;
          })}</tbody>
        </table>
        {!students.length ? <p className="text-muted-foreground p-4 text-sm">No active students on this roster page.</p> : null}
      </div>
      {preview.data ? <section aria-live="polite" className={preview.data.valid ? "rounded-lg border border-ring/30 bg-ring/5 p-4" : "rounded-lg border border-destructive/30 bg-destructive/5 p-4"}>
        <p className="text-sm font-semibold">{preview.data.valid ? "Ready to promote " + preview.data.valid_rows + " students" : "Review the placement issues below"}</p>
        {preview.data.errors.map((error) => <p key={error} className="mt-1 text-sm">{error}</p>)}
        {preview.data.rows.filter((row) => row.errors.length).map((row) => <p key={row.student_id} className="text-muted-foreground mt-1 text-xs">{students.find((student) => student.student.id === row.student_id)?.student.given_name}: {row.errors.join(" ")}</p>)}
      </section> : null}
    </div>
  </DialogShell>;
}
