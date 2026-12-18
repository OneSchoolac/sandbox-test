import { errorMessage } from "@/api/errors";
import type { MessageChannel } from "@/api/services/assessmentsService";
import {
  getStudentMarksheet,
  sendResultCopy,
} from "@/api/services/resultsService";
import Button from "@/components/common/Button";
import { ChipGroup } from "@/components/ChipGroup";
import { DialogShell } from "@/components/DialogShell";
import { Marksheet } from "@/components/Marksheet";
import { useDocumentLocale } from "@/components/Marksheet/useDocumentLocale";
import { useAppLocale } from "@/i18n/locale";
import {
  examLabel,
  marksheetFromPublished,
} from "@/components/Marksheet/utils";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { IconPrinter, IconSend } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

const CHANNELS: { value: MessageChannel; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "sms", label: "SMS" },
  { value: "whatsapp", label: "WhatsApp" },
];

const marksheetKey = (studentId: string, examId: string) =>
  ["results", "marksheet", studentId, examId] as const;

/**
 * One published marksheet (PRD 08 P8) for a student, their guardian or an
 * admin, with Print. Students and guardians can also send themselves a copy
 * (R5: to their own login email / phone).
 */
export function MarksheetDialog({
  studentId,
  examId,
  title,
  onClose,
}: {
  studentId: string;
  examId: string;
  title: string;
  onClose: () => void;
}) {
  const { me } = useAuth();
  const family = me?.role === "guardian" || me?.role === "student";
  const query = useQuery({
    queryKey: marksheetKey(studentId, examId),
    queryFn: () => getStudentMarksheet(studentId, examId),
  });
  const [channels, setChannels] = useState<MessageChannel[]>([]);
  const [sharing, setSharing] = useState(false);
  const send = useMutation({
    mutationFn: () => sendResultCopy(examId, studentId, channels),
    onSuccess: (result) => {
      if (result.sent.length)
        toast.success(`Copy sent by ${result.sent.join(", ")}.`);
      if (result.not_sent.length)
        toast.warn(
          `Not sent by ${result.not_sent.map((item) => item.channel).join(", ")}: ${result.not_sent.map((item) => item.reason.replace(/_/g, " ")).join(", ")}.`
        );
      setChannels([]);
      setSharing(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const data = query.data
    ? marksheetFromPublished(query.data, { school: me?.institute?.name })
    : null;
  const locale = useAppLocale();
  const documentLocale = useDocumentLocale(data?.documentLocale);
  return (
    <DialogShell
      open
      onOpenChange={(next) => !next && onClose()}
      size="xl"
      title={title}
      description={
        query.data
          ? examLabel(query.data.exam.name, query.data.exam.academic_year_name)
          : undefined
      }
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {family && query.data?.kind !== "final" && (
            <Button
              variant="outline"
              disabled={!data}
              aria-expanded={sharing}
              onClick={() => setSharing((value) => !value)}
            >
              <IconSend />
              Send me a copy
            </Button>
          )}
          <Button disabled={!data} onClick={() => window.print()}>
            <IconPrinter />
            Print
          </Button>
        </>
      }
    >
      <QueryState query={query} label="marksheet" loadingClassName="h-64">
        {data && (
          <div className="grid gap-5">
            {query.data?.kind === "final" &&
              query.data.result?.suggested_outcome && (
                <p className="rounded-lg border bg-muted/40 p-3 text-sm">
                  {{
                    en: {
                      promote: "Promoted",
                      promote_conditional: "Promoted on condition",
                      repeat: "Kept back",
                    },
                    bn: {
                      promote: "উত্তীর্ণ",
                      promote_conditional: "শর্তসাপেক্ষে উত্তীর্ণ",
                      repeat: "পুনরায় একই শ্রেণিতে",
                    },
                  }[locale][
                    query.data.result.suggested_outcome as
                      | "promote"
                      | "promote_conditional"
                      | "repeat"
                  ] ?? query.data.result.suggested_outcome}
                  {query.data.result.suggested_outcome ===
                    "promote_conditional" &&
                    ` · ${locale === "bn" ? query.data.result.condition_text_bn : query.data.result.condition_text_en || ""}`}
                </p>
              )}
            <Marksheet data={data} locale={locale} />
            <div
              data-print-root
              data-print-portrait
              className="hidden print:block"
            >
              <Marksheet
                data={data}
                locale={documentLocale}
                signatures
                className="p-2"
              />
            </div>
            {family && sharing && query.data?.kind !== "final" && (
              <div className="grid gap-3 rounded-lg border p-4 text-sm">
                <p className="font-medium">
                  Send a copy to your own email or phone
                </p>
                <ChipGroup
                  type="multiple"
                  aria-label="Send by"
                  value={channels}
                  onValueChange={setChannels}
                  options={CHANNELS}
                />
                <Button
                  className="w-fit"
                  disabled={!channels.length || send.isPending}
                  onClick={() => send.mutate()}
                >
                  <IconSend />
                  {send.isPending ? "Sending…" : "Send"}
                </Button>
              </div>
            )}
          </div>
        )}
      </QueryState>
    </DialogShell>
  );
}
