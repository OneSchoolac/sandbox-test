import Sheet from "@/components/common/Sheet";
import { SheetContent } from "@/components/common/Sheet/SheetContent";
import { SheetDescription } from "@/components/common/Sheet/SheetDescription";
import SheetHeader from "@/components/common/Sheet/SheetHeader";
import { SheetTitle } from "@/components/common/Sheet/SheetTitle";
import { FilterSelect } from "@/components/FilterSelect";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { format } from "date-fns";
import { useState } from "react";
import { useLoginHistory } from "./store";
import type { UserAccount } from "./type";

const ranges = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

type LoginHistorySheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: UserAccount;
  instituteName: string;
  apiBase: string;
};

// PRD identity/06 §Login history: GET …/users/{id}/login-history.
export function LoginHistorySheet({
  open,
  onOpenChange,
  account,
  instituteName,
  apiBase,
}: LoginHistorySheetProps) {
  const [days, setDays] = useState("30");
  const records = useLoginHistory(apiBase, account, Number(days));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="gap-1 border-b p-6">
          <SheetTitle className="text-lg">{account.name}</SheetTitle>
          <SheetDescription>
            Sign-ins at {instituteName},{" "}
            {ranges.find((range) => range.value === days)?.label.toLowerCase()}
          </SheetDescription>
          <FilterSelect
            label="Range"
            hideLabel
            value={days}
            onValueChange={setDays}
            options={ranges}
            className="mt-3 w-fit"
          />
        </SheetHeader>

        {records.length === 0 ? (
          <p className="text-muted-foreground p-6 text-sm">
            No sign-ins in this period.
          </p>
        ) : (
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
            {records.map((record) => (
              <li key={record.id} className="grid gap-1 px-6 py-4">
                <p className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    {format(new Date(record.at), "EEE, d MMM")}
                  </span>
                  {record.span ? (
                    <span className="text-sm tabular-nums">{record.span}</span>
                  ) : (
                    <span
                      className={`text-sm font-semibold ${toneTextClass.success}`}
                    >
                      Signed in now
                    </span>
                  )}
                </p>
                <p className="text-muted-foreground text-sm">
                  {[record.device, record.location].filter(Boolean).join(" · ")}
                </p>
                {(record.endReason || record.supportReason) && (
                  <p className="flex flex-wrap items-center gap-2 text-xs">
                    {record.supportReason && (
                      <StatusBadge tone="purple" title={record.supportReason}>
                        by OneSchool support
                      </StatusBadge>
                    )}
                    {record.endReason && (
                      <span className="text-muted-foreground">
                        {record.endReason}
                      </span>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </SheetContent>
    </Sheet>
  );
}
