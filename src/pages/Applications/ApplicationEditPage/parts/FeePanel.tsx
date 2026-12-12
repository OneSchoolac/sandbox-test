import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  recordApplicationFee,
  type ApplicationFee,
  type FeeMethod,
} from "@/api/services/admissionsService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { StatusBadge } from "@/components/StatusBadge";
import { formatTaka } from "@/utils/currency";
import { formatDhaka } from "@/utils/dhakaTime";
import { useState } from "react";
import { Panel } from "./Panel";

const METHODS: { value: FeeMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "bkash", label: "bKash" },
  { value: "nagad", label: "Nagad" },
  { value: "bank", label: "Bank" },
  { value: "other", label: "Other" },
];

type FeePanelProps = {
  applicationId: string;
  fee: ApplicationFee;
  /** The form's fee, used as the default amount. */
  formFee?: number;
  writable: boolean;
};

/** Form fee paid at the office (pilot D10). No payment gateway; an unpaid
 * fee never blocks review. */
export function FeePanel({
  applicationId,
  fee,
  formFee,
  writable,
}: FeePanelProps) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(formFee ? String(formFee) : "");
  const [method, setMethod] = useState<FeeMethod>("cash");
  const [receipt, setReceipt] = useState("");
  const save = useSchoolMutation({
    mutationFn: (paid: boolean) =>
      recordApplicationFee(
        applicationId,
        paid
          ? {
              paid,
              amount: amount ? Number(amount) : null,
              method,
              receipt_no: receipt.trim() || null,
            }
          : { paid }
      ),
    invalidate: [["admissions"]],
    success: (_, paid) => (paid ? "Fee recorded" : "Fee marked unpaid"),
    onSuccess: () => setEditing(false),
  });

  return (
    <Panel title="Form fee">
      {fee.paid ? (
        <div className="grid gap-2 text-sm">
          <StatusBadge tone="success" className="w-fit">
            Paid
          </StatusBadge>
          <p>
            {[
              fee.amount !== null && formatTaka(Number(fee.amount)),
              METHODS.find((item) => item.value === fee.method)?.label,
              fee.receipt_no && `Receipt ${fee.receipt_no}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="text-muted-foreground text-xs">
            Recorded {formatDhaka(fee.paid_at)}
          </p>
          {writable && (
            <Button
              size="sm"
              variant="ghost"
              className="w-fit"
              disabled={save.isPending}
              onClick={() => save.mutate(false)}
            >
              Mark unpaid
            </Button>
          )}
        </div>
      ) : editing ? (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            save.mutate(true);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="fee-amount">Amount (৳)</Label>
              <Input
                id="fee-amount"
                type="number"
                min={0}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="fee-method">Paid by</Label>
              <Select
                value={method}
                onValueChange={(value) => setMethod(value as FeeMethod)}
              >
                <SelectTrigger id="fee-method" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {METHODS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="fee-receipt">Receipt or transaction no.</Label>
              <Input
                id="fee-receipt"
                value={receipt}
                maxLength={80}
                onChange={(event) => setReceipt(event.target.value)}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={save.isPending}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-muted-foreground">
            Not paid{formFee ? ` (form fee ${formatTaka(formFee)})` : ""}
          </span>
          {writable && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditing(true)}
            >
              Record payment
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}
