import Button from "@/components/common/Button";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { IconPlus } from "@tabler/icons-react";
import { useCallback, useState } from "react";
import {
  DirectoryAtAGlanceCard,
  UnusedSubjectsCard,
} from "./components/DirectoryCards";
import { RemoveSubjectDialog } from "./components/RemoveSubjectDialog";
import { SubjectFormDialog } from "./components/SubjectFormDialog";
import { SubjectsTable } from "./components/SubjectsTable";
import { SubjectUsageDialog } from "./components/SubjectUsageDialog";
import {
  useRemoveSubject,
  useSubjects,
} from "./store";
import type { SubjectsDialog, UsageFilter } from "./type";

// Figma "03 · Subjects Directory" (03.00 – 03.06).
export default function SubjectsPage() {
  const subjects = useSubjects();
  const removeSubject = useRemoveSubject();
  const [usage, setUsage] = useState<UsageFilter>("all");

  // One overlay at a time; the last one stays mounted while it animates out.
  const [dialog, setDialog] = useState<SubjectsDialog | null>(null);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const openDialog = useCallback((next: SubjectsDialog) => {
    setDialog(next);
    setSession((count) => count + 1);
    setOpen(true);
  }, []);
  const close = () => setOpen(false);
  const shared = { open, onOpenChange: setOpen };

  const subject =
    dialog && "id" in dialog
      ? subjects.find((item) => item.id === dialog.id)
      : undefined;

  return (
    <Page>
      <PageHeader
        title="Subjects Directory"
        description="The master subject list. Institute admins pick their subjects from here; anything no institute uses can be removed."
        actions={
          <>
            {/* CSV import (03.05) is not in the current plan (docs/adr/0001). */}
            <Button
              size="lg"
              className="px-4"
              onClick={() => openDialog({ kind: "add" })}
            >
              <IconPlus />
              Add subject
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <SubjectsTable
          usage={usage}
          onUsageChange={setUsage}
          openDialog={openDialog}
        />
        <div className="flex flex-col gap-6">
          <DirectoryAtAGlanceCard />
          <UnusedSubjectsCard onReview={() => setUsage("unused")} />
        </div>
      </div>

      {dialog?.kind === "add" && (
        <SubjectFormDialog key={session} {...shared} />
      )}
      {dialog?.kind === "edit" && subject && (
        <SubjectFormDialog key={session} {...shared} subject={subject} />
      )}
      {dialog?.kind === "remove" && subject && (
        <RemoveSubjectDialog
          key={session}
          {...shared}
          subject={subject}
          removing={removeSubject.isPending}
          onRemove={() =>
            removeSubject.mutate(subject, { onSuccess: () => close() })
          }
        />
      )}
      {dialog?.kind === "usage" && subject && (
        <SubjectUsageDialog key={session} {...shared} subject={subject} />
      )}
    </Page>
  );
}
