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
import { useTranslation } from "react-i18next";
import type account from "@/i18n/locales/en/account";
import { toast } from "react-toastify";
import { quietHourOptions, summaryTimeOptions } from "../data";
import {
  setAllNotifications,
  setNotification,
  setQuietHours,
  setSummaryTime,
  useAccount,
} from "../store";

type Copy = (typeof account)["notifications"];
type EventId = keyof Copy["events"];
type Time = keyof Copy["times"];
type Quiet = keyof Copy["quiet"];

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
  const { t } = useTranslation("account");
  const { notifications, summaryTime, quietHours } = useAccount();
  const label = (id: string) =>
    t(`notifications.events.${id as EventId}.label`);
  const channelName = (channel: "email" | "sms") =>
    t(`notifications.${channel}`);
  const times = summaryTimeOptions.map((o) => ({
    value: o.value,
    label: t(`notifications.times.${o.value.replace(":00 ", "") as Time}`),
  }));
  const quiets = quietHourOptions.map((o) => ({
    value: o.value,
    label: t(`notifications.quiet.${o.value as Quiet}`),
  }));
  const anyOn = notifications.some((item) => item.email || item.sms);

  const toggle = (id: string, channel: "email" | "sms", on: boolean) => {
    setNotification(id, channel, on)
      .then(() =>
        toast.success(
          t("notifications.saved", {
            alert: label(id),
            channel: channelName(channel),
            state: on ? t("notifications.on") : t("notifications.off"),
          })
        )
      )
      .catch(() => toast.error(t("notifications.saveFailed")));
  };

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">{t("notifications.title")}</CardTitle>
        <CardDescription>{t("notifications.hint")}</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            className="font-semibold"
            onClick={() => {
              setAllNotifications(!anyOn);
              toast.success(
                anyOn
                  ? t("notifications.turnedOff")
                  : t("notifications.turnedOn")
              );
            }}
          >
            {anyOn ? t("notifications.allOff") : t("notifications.allOn")}
          </Button>
        </CardAction>
      </CardHeader>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b">
            <tr className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              <th className="h-11 px-6 text-left">
                {t("notifications.alert")}
              </th>
              <th className="w-24 px-3 text-center">
                {t("notifications.email")}
              </th>
              <th className="w-24 px-6 text-center">
                {t("notifications.sms")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {notifications.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-3.5">
                  <p className="font-semibold">{label(item.id)}</p>
                  <p className="text-muted-foreground text-xs">
                    {t(
                      `notifications.events.${item.id as EventId}.description`
                    )}
                  </p>
                </td>
                {(["email", "sms"] as const).map((channel) => (
                  <td key={channel} className="px-3 text-center last:pr-6">
                    <Checkbox
                      checked={item[channel]}
                      onCheckedChange={(on) =>
                        toggle(item.id, channel, on === true)
                      }
                      aria-label={t("notifications.by", {
                        alert: label(item.id),
                        channel: channelName(channel),
                      })}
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
          label={t("notifications.summaryTime")}
          value={summaryTime}
          options={times}
          onChange={(value) => {
            setSummaryTime(value);
            toast.success(
              t("notifications.summaryAt", {
                time: times.find((o) => o.value === value)?.label ?? value,
              })
            );
          }}
        />
        <SettingSelect
          label={t("notifications.quietHours")}
          value={quietHours}
          options={quiets}
          onChange={(value) => {
            setQuietHours(value);
            const range = quiets.find(
              (option) => option.value === value
            )?.label;
            toast.success(
              value === "none"
                ? t("notifications.quietOff")
                : t("notifications.quietSet", { range })
            );
          }}
        />
      </div>
    </Card>
  );
}
