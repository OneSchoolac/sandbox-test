import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { cn } from "@/lib/utils";
import { toneClass, type Tone } from "@/lib/tones";
import { IconKey, IconPencil, IconSend } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import type {
  Institute,
  InstituteProfile,
  InstituteStatus,
} from "../../InstitutesPage/type";
import { useInstituteDialogs } from "../../shared/dialogs/context";
import { planMeta } from "../../shared/plans";
import type { InstituteTab } from "../type";

const statusMeta: Record<InstituteStatus, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  trial: { label: "Trial", tone: "warning" },
  suspended: { label: "Suspended", tone: "danger" },
};

const tabLabels: Record<InstituteTab, string> = {
  overview: "Overview",
  users: "Users & activity",
  departments: "Departments",
  admission: "Admission",
  payments: "Payments",
  features: "Features & forms",
  settings: "Settings",
  documents: "Documents",
};

type InstituteHeaderProps = {
  institute: Institute;
  profile: InstituteProfile;
  tab: InstituteTab;
};

// Figma 01.1.00 · header card + tab bar (shared by every tab).
export function InstituteHeader({
  institute,
  profile,
  tab,
}: InstituteHeaderProps) {
  const { openDialog } = useInstituteDialogs();
  const status = statusMeta[institute.status];
  const plan = planMeta[institute.plan];
  const instituteId = institute.id;

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <div className="flex flex-col gap-5 px-6 py-6 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-5">
          {profile.logoUrl ? (
            <img
              src={profile.logoUrl}
              alt=""
              className="size-16 shrink-0 rounded-xl border object-cover"
            />
          ) : (
            <span
              className={cn(
                "flex size-16 shrink-0 items-center justify-center rounded-xl text-xl font-semibold",
                toneClass[institute.avatarTone]
              )}
            >
              {institute.initials}
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-extrabold tracking-tight">
                {institute.name}
              </h1>
              <StatusBadge tone={status.tone} dot>
                {status.label}
              </StatusBadge>
              <StatusBadge tone={plan.tone === "neutral" ? "brand" : plan.tone}>
                {plan.label} plan
              </StatusBadge>
            </div>
            <dl className="text-muted-foreground flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <div>
                <dt className="sr-only">EIIN</dt>
                <dd>EIIN {institute.eiin}</dd>
              </div>
              <div>
                <dt className="sr-only">Address</dt>
                <dd>{profile.address.split(",").slice(-2).join(",").trim()}</dd>
              </div>
              <div>
                <dt className="sr-only">Principal</dt>
                <dd>Principal: {profile.principal}</dd>
              </div>
              <div>
                <dt className="sr-only">Admin email</dt>
                <dd>{profile.adminEmail}</dd>
              </div>
              <div>
                <dt className="sr-only">Phone</dt>
                <dd>+880 {profile.phone}</dd>
              </div>
              <div>
                <dt className="sr-only">Joined</dt>
                <dd>On OneSchool since {profile.joined}</dd>
              </div>
            </dl>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="lg"
            className="px-4"
            onClick={() => openDialog({ kind: "notice", instituteId })}
          >
            <IconSend />
            Send notice
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="px-4"
            onClick={() => openDialog({ kind: "reset", instituteId })}
          >
            <IconKey />
            Reset password
          </Button>
          <Button
            size="lg"
            className="px-4"
            onClick={() => openDialog({ kind: "edit", instituteId })}
          >
            <IconPencil />
            Edit info
          </Button>
        </div>
      </div>

      <nav
        aria-label="Institute sections"
        className="flex gap-7 overflow-x-auto border-t px-6"
      >
        {(Object.keys(tabLabels) as InstituteTab[]).map((key) => (
          <Link
            key={key}
            to="/institutes/$instituteId"
            params={{ instituteId }}
            search={key === "overview" ? {} : { tab: key }}
            aria-current={key === tab ? "page" : undefined}
            className={cn(
              "text-muted-foreground hover:text-foreground -mb-px shrink-0 border-b-2 border-transparent py-3.5 text-sm font-semibold whitespace-nowrap outline-none focus-visible:underline",
              key === tab && "border-ring text-ring hover:text-ring"
            )}
          >
            {tabLabels[key]}
          </Link>
        ))}
      </nav>
    </Card>
  );
}
