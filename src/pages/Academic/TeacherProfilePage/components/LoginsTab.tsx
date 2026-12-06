import { errorMessage } from "@/api/errors";
import { useTeacherLoginHistory } from "@/api/hooks/useSchool";
import {
  exportTeacherLoginHistory,
  type ApiTeacher,
  type TeacherLoginRow,
} from "@/api/services/schoolService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { FilterSelect } from "@/components/FilterSelect";
import { QueryState } from "@/components/QueryState";
import { toneTextClass } from "@/lib/tones";
import { describeDevice } from "@/lib/userAgent";
import { cn } from "@/lib/utils";
import { IconCalendar, IconDownload } from "@tabler/icons-react";
import { format, isToday, parseISO } from "date-fns";
import { useState } from "react";
import { toast } from "react-toastify";

const ranges = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

const thClassName =
  "text-muted-foreground h-10 px-3 text-left text-xs font-semibold tracking-wide uppercase first:pl-6 last:pr-6";
const tdClassName = "h-12 px-3 first:pl-6 last:pr-6 whitespace-nowrap";

const duration = (seconds: number) => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

/** "student.create" → "Student create". */
const actionLabel = (action: string) => {
  const text = action.replace(/[._]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Top actions of a session from the audit log, e.g. "Marks enter ×12, Student update". */
const whatTheyDid = (row: TeacherLoginRow) =>
  row.activity.actions
    .slice(0, 2)
    .map(
      (item) =>
        `${actionLabel(item.action)}${item.count > 1 ? ` ×${item.count}` : ""}`
    )
    .join(", ");

// Figma A03.06 · Login history (GET /teachers/{id}/login-history, + CSV export).
// The IP area needs a geo-IP lookup the API doesn't have, so the raw IP shows.
export function LoginsTab({ teacher }: { teacher: ApiTeacher }) {
  const [days, setDays] = useState("30");
  const history = useTeacherLoginHistory(teacher.id, Number(days));
  const rows = history.data ?? [];
  const [exporting, setExporting] = useState(false);

  const download = async () => {
    setExporting(true);
    try {
      await exportTeacherLoginHistory(teacher.id, Number(days));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 px-6 py-5">
        <CardTitle className="text-base">Login & logout history</CardTitle>
        <CardDescription>
          {ranges.find((range) => range.value === days)?.label} · {rows.length}{" "}
          sign-ins
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-2">
          <FilterSelect
            label="Range"
            hideLabel
            icon={IconCalendar}
            value={days}
            onValueChange={setDays}
            options={ranges}
          />
          {teacher.account && (
            <Button
              variant="outline"
              disabled={exporting || !rows.length}
              onClick={download}
            >
              <IconDownload />
              {exporting ? "Exporting…" : "Export"}
            </Button>
          )}
        </CardAction>
      </CardHeader>
      {!teacher.account ? (
        <p className="text-muted-foreground border-t px-6 py-8 text-center text-sm">
          {teacher.name} has no login yet.
        </p>
      ) : (
        <QueryState
          query={history}
          label="login history"
          loadingClassName="h-48 rounded-none"
        >
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-y">
                  <tr>
                    <th className={thClassName}>Date</th>
                    <th className={thClassName}>Login</th>
                    <th className={thClassName}>Logout</th>
                    <th className={thClassName}>Time spent</th>
                    <th className={thClassName}>What they did</th>
                    <th className={thClassName}>Device</th>
                    <th className={thClassName}>IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((row) => {
                    const login = parseISO(row.login_at);
                    const device = describeDevice(row.user_agent);
                    return (
                      <tr key={row.session_id}>
                        <td className={cn(tdClassName, "font-semibold")}>
                          {isToday(login)
                            ? `Today, ${format(login, "EEE d MMM")}`
                            : format(login, "EEE d MMM")}
                        </td>
                        <td className={cn(tdClassName, "tabular-nums")}>
                          {format(login, "HH:mm")}
                        </td>
                        <td className={cn(tdClassName, "tabular-nums")}>
                          {row.active ? (
                            <span
                              className={cn(
                                "font-semibold",
                                toneTextClass.success
                              )}
                            >
                              Active
                            </span>
                          ) : row.logout_at ? (
                            format(parseISO(row.logout_at), "HH:mm")
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={tdClassName}>
                          {duration(row.duration_s)}
                        </td>
                        <td
                          className={cn(tdClassName, "max-w-64 truncate")}
                          title={whatTheyDid(row) || undefined}
                        >
                          {row.activity.total ? (
                            whatTheyDid(row)
                          ) : (
                            <span className="text-muted-foreground">
                              Only viewed
                            </span>
                          )}
                        </td>
                        <td
                          className={cn(tdClassName, "text-muted-foreground")}
                        >
                          {device.device}
                        </td>
                        <td
                          className={cn(
                            tdClassName,
                            "text-muted-foreground tabular-nums"
                          )}
                        >
                          {row.ip ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted-foreground border-t px-6 py-8 text-center text-sm">
              No sign-ins in this range.
            </p>
          )}
        </QueryState>
      )}
    </Card>
  );
}
