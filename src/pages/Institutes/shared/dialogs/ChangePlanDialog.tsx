import { useInstituteBilling } from "@/api/hooks/usePlatform";
import { getPlanQuote } from "@/api/services/platformService";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import RadioGroup from "@/components/common/RadioGroup";
import { DialogShell } from "@/components/DialogShell";
import { RadioField } from "@/components/RadioField";
import { toneTextClass } from "@/lib/tones";
import { formatTaka } from "@/utils/currency";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { paidPlans, planMeta, type PaidPlan } from "../plans";
import { formatDate, useChangePlan, useInstitute } from "../store";
import type { DialogStateProps } from "./context";

type When = "renewal" | "now";

// Figma 01.13 · Change plan. Pro-rating rules: docs/adr/0003.
export function ChangePlanDialog({
  instituteId,
  open,
  onOpenChange,
}: DialogStateProps & { instituteId: string }) {
  const { record } = useInstitute(instituteId);
  const billing = useInstituteBilling(instituteId).data;
  const change = useChangePlan(instituteId);
  const current = record?.institute.plan;
  const isPaid = (paidPlans as readonly string[]).includes(current ?? "");
  // A trial started from Add institute already names the plan it converts to.
  const scheduled = billing?.subscription?.scheduled_plan as PaidPlan | undefined;
  const [plan, setPlan] = useState<PaidPlan>(
    isPaid ? (current as PaidPlan) : (scheduled ?? "standard")
  );
  // Without a paid period there is no renewal to wait for (ADR-0003).
  const [when, setWhen] = useState<When>(isPaid ? "renewal" : "now");

  const quote = useQuery({
    queryKey: ["platform", "institutes", "detail", instituteId, "quote", plan],
    queryFn: () => getPlanQuote(instituteId, plan),
    enabled: !!record && plan !== current,
  });

  if (!record) return null;
  const { institute } = record;
  const renewalDate = quote.data?.renewal_date
    ? formatDate(quote.data.renewal_date)
    : institute.renewalDate;

  const options: ChoiceOption<PaidPlan>[] = paidPlans.map((value) => ({
    value,
    title: `${planMeta[value].label}${value === current ? " · Current" : ""}`,
    meta: `${formatTaka(planMeta[value].price ?? 0)} / year`,
    description: planMeta[value].summary,
  }));

  const nowDescription = (() => {
    if (plan === current) return "Already on this plan.";
    if (quote.isPending) return "Working out the amount…";
    if (quote.isError) return "Couldn’t work out the amount. You can still continue.";
    const q = quote.data;
    if (q.kind === "first_year") {
      return `Starts a new year today. ${formatTaka(q.amount)} is invoiced, due today.`;
    }
    if (q.kind === "upgrade") {
      return `${formatTaka(q.amount)} for the ${q.days_left} days left is invoiced, due today.`;
    }
    if (q.kind === "downgrade") {
      return `${formatTaka(q.amount)} for the ${q.days_left} days left is added to the institute’s credit.`;
    }
    return "Nothing to pay or credit.";
  })();

  const onConfirm = () =>
    change.mutate(
      { plan, when },
      { onSuccess: () => onOpenChange(false) }
    );

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Change plan"
      description={`${institute.name} is on the ${planMeta[institute.plan].label} plan.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="lg"
            disabled={plan === current || change.isPending}
            onClick={onConfirm}
          >
            {change.isPending ? "Changing…" : "Change plan"}
          </Button>
        </>
      }
    >
      <div className="grid gap-6">
        <ChoiceCards
          aria-label="Plan"
          value={plan}
          onValueChange={setPlan}
          options={options}
          indicator
          className="sm:grid-cols-3"
        />
        <div className="grid gap-3">
          <span className="text-sm font-semibold">When should it change?</span>
          <RadioGroup
            value={when}
            onValueChange={(value) => setWhen(value as When)}
            className="gap-4"
          >
            <RadioField
              value="renewal"
              disabled={!isPaid}
              label={
                isPaid
                  ? `At next renewal (${renewalDate})`
                  : "At next renewal (not on a paid plan yet)"
              }
              description="Nothing to pay now. The new price applies from the renewal date."
            />
            <RadioField
              value="now"
              label="Right away"
              description={
                <span
                  className={
                    quote.data?.kind === "downgrade"
                      ? toneTextClass.success
                      : undefined
                  }
                >
                  {nowDescription}
                </span>
              }
            />
          </RadioGroup>
        </div>
      </div>
    </DialogShell>
  );
}
