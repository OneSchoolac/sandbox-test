import { useAddStudentDocument, useStudentDocuments } from "@/api/hooks/useSchool";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { IconDownload, IconFileText, IconUpload } from "@tabler/icons-react";
import { format } from "date-fns";
import { useRef } from "react";

export function StudentDocuments({ studentId, canManage }: { studentId: string; canManage: boolean }) {
  const documents = useStudentDocuments(studentId);
  const upload = useAddStudentDocument(studentId);
  const input = useRef<HTMLInputElement>(null);

  return <Card className="gap-2 py-6 shadow-xs">
    <CardHeader><CardTitle className="text-base">Documents</CardTitle>{canManage ? <CardAction>
      <Button variant="link" className="h-auto p-0" disabled={upload.isPending} onClick={() => input.current?.click()}><IconUpload />{upload.isPending ? "Uploading…" : "Upload"}</Button>
      <input ref={input} type="file" accept=".pdf,image/png,image/jpeg" className="sr-only" tabIndex={-1} aria-label="Upload a student document" onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) upload.mutate(file);
        event.target.value = "";
      }} />
    </CardAction> : null}</CardHeader>
    <CardContent>
      {documents.isPending ? <p className="text-muted-foreground text-sm">Loading documents…</p> : null}
      {documents.isError ? <p role="alert" className="text-destructive text-sm">Documents could not be loaded.</p> : null}
      {documents.data?.items.length ? <ul className="grid gap-1">{documents.data.items.map((doc) => {
        const label = doc.label || doc.name;
        return <li key={doc.file_id} className="flex items-center gap-3 py-2">
          <span className="bg-ring/10 text-ring flex size-9 shrink-0 items-center justify-center rounded-md"><IconFileText className="size-4" /></span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{label}</p><p className="text-muted-foreground truncate text-xs">{doc.name} · {format(new Date(doc.added_at), "d MMM yyyy")}</p></div>
          <Button asChild variant="ghost" size="icon" className="size-8"><a href={doc.url} target="_blank" rel="noreferrer" download={doc.name}><IconDownload /><span className="sr-only">Download {label}</span></a></Button>
        </li>;
      })}</ul> : null}
      {!documents.isPending && !documents.isError && !documents.data?.items.length ? <p className="text-muted-foreground text-sm">No documents uploaded.</p> : null}
    </CardContent>
  </Card>;
}
