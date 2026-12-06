import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconLock } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { errorMessage } from "@/api/errors";
import { submitPaper } from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { resultWorkflowKeys } from "./labels";

type Props = {
  examId: string;
  sectionId: string;
  subjectId: string;
  /** "Mathematics · Class 1 A" */
  title: string;
  /** The teacher locks their own paper; an admin locks it for the teacher. */
  actor: "teacher" | "admin";
  reopened?: boolean;
  onClose: () => void;
};

/** Submit (lock) one paper. Every student needs a mark, absent or exempt. */
export function SubmitPaperDialog({ examId, sectionId, subjectId, title, actor, reopened = false, onClose }: Props) {
  const client = useQueryClient();
  const submit = useMutation({
    mutationFn: () => submitPaper(examId, sectionId, subjectId),
    onSuccess: async () => {
      toast.success(actor === "admin" ? `${title} locked. The teacher was notified.` : reopened ? "Corrections submitted. The paper is locked again." : "Paper submitted and locked.");
      await Promise.all(resultWorkflowKeys.map((queryKey) => client.invalidateQueries({ queryKey })));
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const description = actor === "admin"
    ? "Submits the paper on the teacher's behalf, for example when they have left or can't press Submit. Marks lock as they are now and the teacher gets a notification. After this, mark changes go through change requests."
    : reopened
      ? "Your corrections are saved. Submitting locks the paper again; after that a wrong mark needs a change request."
      : "Check every mark first. Submitting locks the paper; after that a wrong mark needs a change request that the admin approves.";

  return <DialogShell open onOpenChange={(next) => !next && onClose()} icon={IconLock} title={actor === "admin" ? `Lock ${title}?` : reopened ? "Submit corrections?" : `Submit ${title}?`}
    description={description}
    footer={<><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button disabled={submit.isPending} onClick={() => submit.mutate()}>{actor === "admin" ? "Lock paper" : "Submit and lock"}</Button></>} />;
}
