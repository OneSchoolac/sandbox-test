import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconPencil } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import { useMarks } from "@/api/hooks/useAssessments";
import { createMarkChangeRequest, type MarkChangePart, type StudentMarkRow } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { Textarea } from "@/components/common/Textarea";
import { DialogShell } from "@/components/DialogShell";
import { sortByRoll } from "@/lib/rollSort";
import { toneTextClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { partLabel, resultWorkflowKeys, valueLabel } from "./labels";

type Props = {
  examId: string;
  sectionId: string;
  subjectId: string;
  title: string;
  studentId?: string;
  onClose: () => void;
};

function currentValue(row: StudentMarkRow | undefined, part: MarkChangePart) {
  if (!row) return null;
  if (part === "entry_status") return row.entry_status === "entered" ? "Present" : row.entry_status === "pending" ? "—" : valueLabel(row.entry_status);
  if (row.entry_status !== "entered") return valueLabel(row.entry_status === "pending" ? null : row.entry_status);
  return valueLabel(part === "total" ? row.marks_obtained : row.parts?.[part] ?? null);
}

/** A teacher asks the admin to change one locked mark (ARD 0005 B6). The
 * mark changes only when the admin approves. */
export function RequestChangeDialog({ examId, sectionId, subjectId, title, studentId, onClose }: Props) {
  const client = useQueryClient();
  const sheet = useMarks(examId, sectionId, subjectId);
  const paper = sheet.data?.exam_subject;
  // Rows the teacher can't edit directly: the whole paper once locked, or the
  // rows outside a partial reopen.
  const students = sortByRoll((sheet.data?.items ?? []).filter((row) => !row.editable), (row) => row.roll_number);
  const parts: MarkChangePart[] = paper
    ? [...(paper.split ? (["written", "mcq", "practical"] as const).filter((part) => Number(paper.parts[part].full_marks) > 0) : (["total"] as const)), "entry_status"]
    : [];
  const [student, setStudent] = useState(studentId ?? "");
  const [part, setPart] = useState<MarkChangePart | "">("");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const chosenPart = part || parts[0] || "total";
  const row = students.find((item) => item.student_id === student);
  const max = paper ? (chosenPart === "total" ? Number(paper.full_marks) : chosenPart === "entry_status" ? null : Number(paper.parts[chosenPart].full_marks)) : null;
  const numeric = chosenPart !== "entry_status" || (value !== "absent" && value !== "exempt");
  const invalidValue = value === "" || (numeric && (Number.isNaN(Number(value)) || Number(value) < 0 || (max !== null && Number(value) > max)));
  const pending = row?.pending_change_parts.includes(chosenPart);

  const request = useMutation({
    mutationFn: () => createMarkChangeRequest(examId, sectionId, subjectId, {
      student_id: student, part: chosenPart, reason: reason.trim(),
      proposed_value: value === "absent" || value === "exempt" ? value : Number(value),
    }),
    onSuccess: async () => {
      toast.success("Change requested. The admin was notified.");
      await Promise.all(resultWorkflowKeys.map((queryKey) => client.invalidateQueries({ queryKey })));
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return <DialogShell open onOpenChange={(next) => !next && onClose()} icon={IconPencil} title="Request a mark change" description={`${title}. The mark changes only when the admin approves; you'll get a notification either way.`}
    onSubmit={(event) => { event.preventDefault(); setTried(true); if (student && !invalidValue && reason.trim() && !pending) request.mutate(); }}
    footer={<><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={request.isPending || sheet.isPending}>Send request</Button></>}>
    {sheet.isPending ? <p className="text-muted-foreground text-sm">Loading students…</p> : sheet.isError ? <p role="alert" className="text-destructive text-sm">{errorMessage(sheet.error)}</p> : students.length === 0
      ? <p className="text-muted-foreground text-sm">Every row of this paper is still editable: change the marks on the sheet instead.</p>
      : <div className="grid gap-4">
        <div className="grid gap-2">
          <Label>Student</Label>
          <Select value={student} onValueChange={setStudent}>
            <SelectTrigger className="w-full" aria-invalid={tried && !student}><SelectValue placeholder="Choose a student" /></SelectTrigger>
            <SelectContent>{students.map((item) => <SelectItem key={item.student_id} value={item.student_id}>Roll {item.roll_number ?? "—"} · {item.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label>What to change</Label>
            <Select value={chosenPart} onValueChange={(next) => { setPart(next as MarkChangePart); setValue(""); }}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{parts.map((item) => <SelectItem key={item} value={item}>{partLabel[item]}{item !== "entry_status" && paper ? ` (out of ${item === "total" ? Number(paper.full_marks) : Number(paper.parts[item].full_marks)})` : ""}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="change-value">New value {row && <span className="text-muted-foreground font-normal">(now {currentValue(row, chosenPart)})</span>}</Label>
            {chosenPart === "entry_status"
              ? <Select value={value} onValueChange={setValue}>
                <SelectTrigger id="change-value" className="w-full" aria-invalid={tried && value === ""}><SelectValue placeholder="Choose" /></SelectTrigger>
                <SelectContent><SelectItem value="absent">Absent</SelectItem><SelectItem value="exempt">Exempt</SelectItem></SelectContent>
              </Select>
              : <Input id="change-value" type="number" min={0} max={max ?? undefined} step="0.5" value={value} onChange={(event) => setValue(event.target.value)} aria-invalid={tried && invalidValue} />}
          </div>
        </div>
        {pending && <p className={cn("text-sm", toneTextClass.warning)}>A change to this mark is already waiting for the admin.</p>}
        {tried && invalidValue && <p className="text-destructive text-sm">{max !== null ? `Enter a mark from 0 to ${max}.` : "Choose a value."}</p>}
        <div className="grid gap-2">
          <Label htmlFor="change-reason">Reason</Label>
          <Textarea id="change-reason" value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Page 3 of the script was not counted." aria-invalid={tried && !reason.trim()} />
        </div>
      </div>}
  </DialogShell>;
}
