import { useAddStudentNote, useStudentNotes } from "@/api/hooks/useSchool";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import Checkbox from "@/components/common/Checkbox";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { Textarea } from "@/components/common/Textarea";
import { format } from "date-fns";
import { useState } from "react";

export function StudentNotes({ studentId, canWrite }: { studentId: string; canWrite: boolean }) {
  const notes = useStudentNotes(studentId);
  const addNote = useAddStudentNote();
  const [body, setBody] = useState("");
  const [shared, setShared] = useState(false);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    addNote.mutate({ studentId, body: text, visibleToGuardians: shared }, { onSuccess: () => { setBody(""); setShared(false); } });
  };

  return <Card className="shadow-xs">
    <CardHeader><CardTitle>Notes</CardTitle><CardDescription>Internal notes about this student</CardDescription></CardHeader>
    <CardContent className="space-y-6">
      {canWrite ? <form onSubmit={submit} className="space-y-3">
        <label htmlFor="student-note" className="text-sm font-medium">Add a note</label>
        <Textarea id="student-note" value={body} maxLength={4000} onChange={(event) => setBody(event.target.value)} placeholder="Write a note for school staff…" />
        <label className="flex min-h-11 items-center gap-2 text-sm"><Checkbox checked={shared} onCheckedChange={(v) => setShared(v === true)} />Share with guardians</label>
        <div className="flex items-center justify-between gap-3"><span className="text-muted-foreground text-xs">{body.length}/4000</span><Button type="submit" disabled={!body.trim() || addNote.isPending}>{addNote.isPending ? "Saving…" : "Save note"}</Button></div>
      </form> : null}
      {notes.isPending ? <p className="text-muted-foreground text-sm">Loading notes…</p> : null}
      {notes.isError ? <p role="alert" className="text-destructive text-sm">Notes could not be loaded.</p> : null}
      {notes.data?.items.length ? <ul className="divide-y">{notes.data.items.map((note) => <li key={note.created_at} className="py-4 first:pt-0 last:pb-0">
        <p className="whitespace-pre-wrap text-sm">{note.body}</p>{note.visible_to_guardians ? <Badge variant="secondary" className="mt-2">Shared with guardians</Badge> : null}<time className="text-muted-foreground mt-2 block text-xs" dateTime={note.created_at}>{format(new Date(note.created_at), "d MMM yyyy, h:mm a")}</time>
      </li>)}</ul> : null}
      {!notes.isPending && !notes.isError && !notes.data?.items.length ? <p className="text-muted-foreground text-sm">No notes yet.</p> : null}
    </CardContent>
  </Card>;
}
