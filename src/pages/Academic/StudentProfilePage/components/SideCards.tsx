import {
  schoolKeys,
  useAccount,
  useSchoolMutation,
} from "@/api/hooks/useSchool";
import type {
  ApiEnrollment,
  ApiGuardian,
  ApiResultRow,
  EnrollmentStatus,
} from "@/api/services/schoolService";
import {
  disableUser,
  enableUser,
  sendResetLink,
} from "@/api/services/usersService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass, type Tone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  IconArrowDown,
  IconArrowUp,
  IconBan,
  IconKey,
  IconUserCheck,
} from "@tabler/icons-react";
import { useState } from "react";
import { ConfirmDialog } from "../../shared/ConfirmDialog";
import { maskPhone } from "../../shared/school";
import { decisionTrail } from "./decisionTrail";
import { DecisionTrailBlock } from "./DecisionTrailBlock";

export type Placement = {
  enrollment: ApiEnrollment;
  yearName: string;
  label: string;
};

const endedLabel: Partial<Record<EnrollmentStatus, string>> = {
  transferred: "Transferred",
  withdrawn: "Withdrawn",
};

// Figma A02.04 · "Class & roll history" (GET /students/{id}/enrollments).
export function RollHistoryCard({
  placements,
  results,
  onEditRoll,
}: {
  placements: Placement[];
  /** The student's published results, to show what each year-end decision rested on. */
  results?: ApiResultRow[];
  onEditRoll?: (enrollment: ApiEnrollment) => void;
}) {
  return (
    <Card className="gap-2 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Class & roll history</CardTitle>
      </CardHeader>
      <CardContent>
        {placements.length ? (
          <ul className="divide-y">
            {placements.map((item, index) => {
              const roll = item.enrollment.roll_number;
              const previous = placements[index + 1]?.enrollment.roll_number;
              // Rank moved up when the roll number went down.
              const change = roll && previous ? previous - roll : null;
              const ended = endedLabel[item.enrollment.status];
              const trail = decisionTrail(item.enrollment, results);
              return (
                <li key={item.enrollment.id} className="grid gap-2 py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-muted-foreground text-xs">
                        {item.yearName}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium tabular-nums">
                        {roll ? `Roll ${roll}` : "No roll"}
                      </span>
                      {onEditRoll && item.enrollment.status === "enrolled" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditRoll(item.enrollment)}
                        >
                          {roll ? "Edit" : "Assign roll"}
                        </Button>
                      )}
                    </div>
                    {ended ? (
                      <StatusBadge tone="warning">{ended}</StatusBadge>
                    ) : index === placements.length - 1 ? (
                      <StatusBadge>Admitted</StatusBadge>
                    ) : change !== null && change !== 0 ? (
                      <StatusBadge
                        tone={change > 0 ? "success" : "danger"}
                        className="gap-0.5"
                        aria-label={`${change > 0 ? "Up" : "Down"} ${Math.abs(change)} places`}
                      >
                        {change > 0 ? (
                          <IconArrowUp className="size-3" />
                        ) : (
                          <IconArrowDown className="size-3" />
                        )}
                        {Math.abs(change)}
                      </StatusBadge>
                    ) : null}
                  </div>
                  {trail && (
                    // Newest first, so the placement above is where this year led.
                    <DecisionTrailBlock
                      trail={trail}
                      into={placements[index - 1]?.label ?? null}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Not placed in a class yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

const accountTone: Record<string, Tone> = {
  active: "success",
  invited: "warning",
  disabled: "danger",
};
const accountLabel: Record<string, string> = {
  active: "Active",
  invited: "Invited",
  disabled: "Disabled",
};

// Figma A02.04 · "Accounts & result checks". Login actions use /users; result
// checks are not logged by the API yet (ARD 0004 §5).
export function AccountsCard({
  membershipId,
  guardians,
  canManage,
}: {
  membershipId: string | null;
  guardians: ApiGuardian[];
  canManage: boolean;
}) {
  const account = useAccount(membershipId);
  const [confirmDisable, setConfirmDisable] = useState(false);
  const user = account.data;
  const invalidate = [schoolKeys.account(membershipId ?? ""), ["users"]];

  const reset = useSchoolMutation({
    mutationFn: (id: string) => sendResetLink("/users", id),
    invalidate,
    success: (result) =>
      `A password reset link was sent to ${result.sent_to.join(", ")}`,
  });
  const toggle = useSchoolMutation({
    mutationFn: ({ id, enable }: { id: string; enable: boolean }) =>
      enable ? enableUser("/users", id) : disableUser("/users", id),
    invalidate,
    success: (_, { enable }) =>
      enable ? "The account was enabled" : "The account was disabled",
  });

  const contacts = guardians.filter((item) => item.name);
  const guardianLogins = guardians.filter(
    (item) => !item.name && item.login_membership_id
  ).length;

  const rows = [
    {
      label: "Student account",
      value: !membershipId ? (
        "Not created"
      ) : user ? (
        <span
          className={cn(
            "font-semibold",
            toneTextClass[accountTone[user.status] ?? "neutral"]
          )}
        >
          {accountLabel[user.status] ?? user.status}
        </span>
      ) : account.isError ? (
        "Couldn’t load"
      ) : (
        "…"
      ),
    },
    ...(user ? [{ label: "Sign-in email", value: user.email }] : []),
    ...(user
      ? [
          {
            label: "Last sign-in",
            value: user.last_login_at
              ? new Date(user.last_login_at).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })
              : "Never",
          },
        ]
      : []),
    {
      label: "Guardian login",
      value: guardianLogins
        ? `${guardianLogins} linked`
        : "None · link in Users",
    },
  ];

  return (
    <Card className="gap-2 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Accounts & guardians</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">
        <dl className="divide-y text-sm">
          {rows.map((row) => (
            <div
              key={row.label}
              className="flex items-start justify-between gap-4 py-3"
            >
              <dt className="text-muted-foreground shrink-0">{row.label}</dt>
              <dd className="min-w-0 text-right font-medium break-words">
                {row.value}
              </dd>
            </div>
          ))}
          {contacts.map((contact) => (
            <div
              key={contact.id}
              className="flex items-start justify-between gap-4 py-3"
            >
              <dt className="text-muted-foreground shrink-0 capitalize">
                {contact.relation ?? "Guardian"}
              </dt>
              <dd className="min-w-0 text-right font-medium break-words">
                {contact.name}
                <span className="text-muted-foreground block text-xs font-normal">
                  {canManage
                    ? (contact.phone ?? "—")
                    : maskPhone(contact.phone)}
                  {contact.email ? ` · ${contact.email}` : ""}
                </span>
              </dd>
            </div>
          ))}
        </dl>
        {canManage && user && membershipId && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={user.status === "disabled" || reset.isPending}
              onClick={() => reset.mutate(membershipId)}
            >
              <IconKey />
              Reset student password
            </Button>
            {user.status === "disabled" ? (
              <Button
                variant="outline"
                disabled={toggle.isPending}
                onClick={() =>
                  toggle.mutate({ id: membershipId, enable: true })
                }
              >
                <IconUserCheck />
                Enable account
              </Button>
            ) : (
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive"
                disabled={toggle.isPending}
                onClick={() => setConfirmDisable(true)}
              >
                <IconBan />
                Disable account
              </Button>
            )}
          </div>
        )}
        {membershipId && (
          <ConfirmDialog
            open={confirmDisable}
            onOpenChange={setConfirmDisable}
            title="Disable the student’s login?"
            description="They won’t be able to sign in to the student dashboard. The student record, results and documents stay, and you can enable the login again."
            confirmLabel="Disable account"
            onConfirm={() => toggle.mutate({ id: membershipId, enable: false })}
          />
        )}
      </CardContent>
    </Card>
  );
}
