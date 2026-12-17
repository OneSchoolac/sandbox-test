import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { reportError } from "@/api/errors";
import { useWaiveFines } from "@/api/hooks/useAttendance";
import type { WaiverInput } from "@/api/services/attendanceService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { formatCount, formatDateIn, formatTaka } from "@/i18n/format";
import { useAppLocale } from "@/i18n/locale";
import { waiverSchema, type WaiverTarget, type WaiverValues } from "./waiver";

type Props = {
  target: WaiverTarget;
  /** Teachers waive through `/me/attendance/fines/waivers`. */
  mine: boolean;
  onClose: () => void;
};

/** Waive fully or partly; a reason is always required (AT-A-13, AT-T-17). */
export function WaiverDialog({ target, mine, onClose }: Props) {
  const { t } = useTranslation("attendance");
  const locale = useAppLocale();
  const waive = useWaiveFines(mine);
  const schema = useMemo(
    () =>
      waiverSchema({
        amount: t("waiver.amountInvalid"),
        reason: t("waiver.reasonRequired"),
      }),
    [t],
  );
  const form = useForm<WaiverValues>({
    resolver: zodResolver(schema),
    defaultValues: { amount: "", reason: "" },
  });

  const owed = target.kind === "fine" ? target.fine.due : target.owed;
  const month =
    target.kind === "fine"
      ? ""
      : formatDateIn(`${target.month}-01`, "MMMM yyyy", locale);
  const title =
    target.kind === "fine"
      ? t("waiver.titleFine")
      : target.kind === "student"
        ? t("waiver.titleStudentMonth", { month })
        : t("waiver.titleSectionMonth", { month, section: target.label });

  const submit = form.handleSubmit(async (values) => {
    const body: WaiverInput = {
      reason: values.reason.trim(),
      ...(values.amount ? { amount: Number(values.amount) } : {}),
      ...(target.kind === "fine"
        ? { fine_id: target.fine.id }
        : target.kind === "student"
          ? { student_id: target.studentId, month: target.month }
          : { section_id: target.sectionId, month: target.month }),
    };
    try {
      const out = await waive.mutateAsync(body);
      if (out.count === 0) toast.info(t("waiver.nothing"));
      else
        toast.success(
          t("waiver.done", { count: out.count, n: formatCount(out.count, locale) }),
        );
      onClose();
    } catch (err) {
      reportError(err, form);
    }
  });

  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={t("waiver.description")}
      onSubmit={submit}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("waiver.cancel")}
          </Button>
          <Button type="submit" disabled={waive.isPending}>
            {waive.isPending ? t("waiver.submitting") : t("waiver.submit")}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="flex flex-col gap-4">
          <p className="text-muted-foreground text-sm">
            {t("waiver.owed", { amount: formatTaka(owed, locale) })}
          </p>
          <FormTextField<WaiverValues>
            name="amount"
            label={t("waiver.amount")}
            description={t("waiver.amountHint")}
            inputMode="numeric"
          />
          <FormTextareaField<WaiverValues>
            name="reason"
            label={t("waiver.reason")}
            placeholder={t("waiver.reasonPlaceholder")}
            required
          />
        </div>
      </FormProvider>
    </DialogShell>
  );
}
