import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import Checkbox from "@/components/common/Checkbox";
import { Label } from "@/components/common/Label";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { useId } from "react";
import { toast } from "react-toastify";
import { quietHourOptions, summaryTimeOptions } from "../data";
import {
  setAllNotifications,
  setNotification,
  setQuietHours,
  setSummaryTime,
  useAccount,
} from "../store";

const checkboxClassName =
  "dark:data-[state=checked]:border-ring dark:data-[state=checked]:bg-ring size-4.5";

function SettingSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="font-semibold">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          className="w-full data-[size=default]:h-11 sm:w-64"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// Figma 05.02 · Notifications: every change saves at once with a toast.
export function NotificationsTab() {
  const { notifications, summaryTime, quietHours } = useAccount();
  const anyOn = notifications.some((item) => item.email || item.sms);

  const toggle = (
    id: string,
    label: string,
    channel: "email" | "sms",
    on: boolean
  ) => {
    setNotification(id, channel, on)
      .then(() =>
        toast.success(
          `${label}: ${channel === "sms" ? "SMS" : "email"} ${on ? "on" : "off"}`
        )
      )
      .catch(() => toast.error("Couldn't save that setting."));
  };

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">Notifications</CardTitle>
        <CardDescription>
          Choose what reaches you, and how. Saved as soon as you change it.
        </CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            className="font-semibold"
            onClick={() => {
              setAllNotifications(!anyOn);
              toast.success(
                anyOn
                  ? "All notifications turned off"
                  : "All notifications turned on"
              );
            }}
          >
            {anyOn ? "Turn all off" : "Turn all on"}
          </Button>
        </CardAction>
      </CardHeader>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b">
            <tr className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              <th className="h-11 px-6 text-left">Alert</th>
              <th className="w-24 px-3 text-center">Email</th>
              <th className="w-24 px-6 text-center">SMS</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {notifications.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-3.5">
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-muted-foreground text-xs">
                    {item.description}
                  </p>
                </td>
                {(["email", "sms"] as const).map((channel) => (
                  <td key={channel} className="px-3 text-center last:pr-6">
                    <Checkbox
                      checked={item[channel]}
                      onCheckedChange={(on) =>
                        toggle(item.id, item.label, channel, on === true)
                      }
                      aria-label={`${item.label} by ${channel === "sms" ? "SMS" : "email"}`}
                      className={checkboxClassName}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-5 border-t px-6 py-5">
        <SettingSelect
          label="Daily summary time"
          value={summaryTime}
          options={summaryTimeOptions}
          onChange={(value) => {
            setSummaryTime(value);
            toast.success(`Daily summary at ${value}`);
          }}
        />
        <SettingSelect
          label="Quiet hours (no SMS)"
          value={quietHours}
          options={quietHourOptions}
          onChange={(value) => {
            setQuietHours(value);
            const label = quietHourOptions.find(
              (option) => option.value === value
            )?.label;
            toast.success(
              value === "none" ? "Quiet hours off" : `Quiet hours: ${label}`
            );
          }}
        />
      </div>
    </Card>
  );
}
