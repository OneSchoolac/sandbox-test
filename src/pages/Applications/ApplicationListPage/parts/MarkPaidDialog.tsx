import { useSchoolMutation } from "@/api/hooks/useSchool";
import {
  bulkApplicationFee,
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
import { DialogShell } from "@/components/DialogShell";
import { useState } from "react";
import { FEE_METHODS } from "../../shared/utils";

type MarkPaidDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applicationIds: string[];
  /** "3 applications" or an application number. */
  target: string;
  onDone?: () => void;
};

/**
 * Record the form fee as paid at the office for one or many applications
 * (pilot D10). Applications already marked paid keep their existing record.
 */
export function MarkPaidDialog({
  open,
  onOpenChange,
  applicationIds,
  target,
  onDone,
}: MarkPaidDialogProps) {
  const single = applicationIds.length === 1;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<FeeMethod>("cash");
  const [receipt, setReceipt] = useState("");
  const save = useSchoolMutation({
    mutationFn: () =>
      bulkApplicationFee(applicationIds, {
        amount: amount ? Number(amount) : null,
        method,
        receipt_no: single ? receipt.trim() || null : null,
      }),
    invalidate: [["admissions"]],
    success: (result) =>
      [
        `${result.updated} marked paid`,
        result.already_paid > 0 && `${result.already_paid} already paid`,
      ]
        .filter(Boolean)
        .join(" · "),
    onSuccess: () => {
      onOpenChange(false);
      onDone?.();
    },
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title="Mark fee paid"
      description={`For ${target}. Use this when the form fee was paid at the office.${
        single ? "" : " Applications already marked paid are left unchanged."
      }`}
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Mark paid"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="bulk-fee-amount">
            Amount (৳){single ? "" : " each"}
          </Label>
          <Input
            id="bulk-fee-amount"
            type="number"
            min={0}
            max={100000}
            placeholder="Optional"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="bulk-fee-method">Paid by</Label>
          <Select
            value={method}
            onValueChange={(value) => setMethod(value as FeeMethod)}
          >
            <SelectTrigger id="bulk-fee-method" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FEE_METHODS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {single && (
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="bulk-fee-receipt">Receipt or transaction no.</Label>
            <Input
              id="bulk-fee-receipt"
              value={receipt}
              maxLength={80}
              placeholder="Optional"
              onChange={(event) => setReceipt(event.target.value)}
            />
          </div>
        )}
      </div>
    </DialogShell>
  );
}
