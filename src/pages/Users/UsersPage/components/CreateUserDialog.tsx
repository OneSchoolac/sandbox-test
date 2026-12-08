import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards } from "@/components/ChoiceCards";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { Input } from "@/components/common/Input";
import { createAccount } from "@/components/UserAccounts/store";
import { roleMeta, type AccountRole } from "@/components/UserAccounts/type";
import { AuthContext } from "@/context/AuthProvider";
import { toBdMobile } from "@/lib/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconCopy, IconLoader2, IconUserPlus } from "@tabler/icons-react";
import { useContext, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { seatLine, seatsLeft } from "../utils";
import { createUserSchema, type CreateUserValues } from "../schema";

type CreateUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  apiBase: string;
};

const ROLES: AccountRole[] = [
  "admin",
  "teacher",
  "staff",
  "student",
  "guardian",
];

// PRD identity/06 §Create user (A12.01). POST /users sends a set-password link
// (or a join link when the person already has an account; the UI doesn't say).
export function CreateUserDialog({
  open,
  onOpenChange,
  apiBase,
}: CreateUserDialogProps) {
  const { me } = useContext(AuthContext);
  const [error, setError] = useState<string>();
  const [inviteUrl, setInviteUrl] = useState<string>();
  const seats = me?.seats;
  const guardianOn = me?.features?.guardianDashboard ?? true;

  const firstOpen =
    ROLES.find((role) => role !== "guardian" && seatsLeft(seats, role) !== 0) ??
    "teacher";
  const form = useForm<CreateUserValues>({
    resolver: zodResolver(createUserSchema),
    mode: "onTouched",
    defaultValues: {
      role: firstOpen,
      name: "",
      email: "",
      mobile: "",
      title: "",
      sendLink: true,
    },
  });
  const role = form.watch("role");
  const { isSubmitting } = form.formState;

  const options = useMemo(
    () =>
      ROLES.filter((r) => r !== "guardian" || guardianOn).map((r) => {
        const full = seatsLeft(seats, r) === 0;
        // PRD-OPEN: guardians link to student profiles, which the academic
        // module adds; until then the role can't be created here.
        const needsProfiles = r === "guardian";
        return {
          value: r,
          title: roleMeta[r].label,
          description: full
            ? "Limit reached"
            : needsProfiles
              ? "Needs student profiles"
              : seatLine(seats, r),
          disabled: full || needsProfiles,
        };
      }),
    [seats, guardianOn]
  );

  const onSubmit = async (values: CreateUserValues) => {
    setError(undefined);
    try {
      const created = await createAccount(apiBase, {
        role: values.role,
        name: values.name.trim() || undefined,
        email: values.email.trim().toLowerCase(),
        phone: values.mobile
          ? (toBdMobile(values.mobile) ?? undefined)
          : undefined,
        title: values.title.trim() || undefined,
        send_link: values.sendLink,
      });
      const to = created.sent_to?.join(" and ") ?? created.email;
      if (created.invite_url) {
        setInviteUrl(created.invite_url);
        toast.success("Account created. Hand over the link below.");
      } else {
        toast.success(`Account created. Invite sent to ${to}.`);
        onOpenChange(false);
      }
    } catch (err) {
      if (isApiError(err) && err.error === "email_taken") {
        form.setError("email", {
          message: "This email is already used by another account.",
        });
      } else if (isApiError(err) && err.error === "seat_limit_reached") {
        setError(
          `No ${roleMeta[values.role].label.toLowerCase()} seats left on your plan.`
        );
      } else if (isApiError(err) && err.fields) {
        for (const [field, message] of Object.entries(err.fields)) {
          const name = field === "phone" ? "mobile" : field;
          if (name in values)
            form.setError(name as keyof CreateUserValues, { message });
          else setError(message);
        }
      } else {
        setError("Couldn't create the account. Try again.");
      }
    }
  };

  if (inviteUrl) {
    return (
      <DialogShell
        open={open}
        onOpenChange={onOpenChange}
        size="md"
        icon={IconUserPlus}
        title="Account created"
        description="Share this set-password link in person. It works once, for 24 hours, and won't be shown again."
        footer={
          <Button size="lg" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        }
      >
        <div className="flex gap-2">
          <Input
            readOnly
            value={inviteUrl}
            className="font-mono text-xs"
            aria-label="Set-password link"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() =>
              navigator.clipboard
                .writeText(inviteUrl)
                .then(() => toast.success("Link copied"))
                .catch(() =>
                  toast.error("Copy failed. Select the link instead.")
                )
            }
          >
            <IconCopy />
            <span className="sr-only">Copy link</span>
          </Button>
        </div>
      </DialogShell>
    );
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      icon={IconUserPlus}
      title="Create user"
      description="They sign in on the OneSchool login page with this email and the password they set."
      onSubmit={form.handleSubmit(onSubmit)}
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
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            Create account
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="flex flex-col gap-5">
          <div className="grid gap-2">
            <p className="text-sm font-semibold">Role</p>
            <ChoiceCards
              aria-label="Role"
              value={role}
              onValueChange={(value) =>
                form.setValue("role", value, { shouldValidate: true })
              }
              options={options}
              className="grid-cols-2 sm:grid-cols-3"
            />
          </div>
          {(role === "admin" || role === "staff") && (
            <FormTextField<CreateUserValues>
              name="title"
              label={role === "staff" ? "Duty" : "Title (optional)"}
              maxLength={80}
              placeholder={role === "staff" ? "Admission desk" : "Principal"}
            />
          )}
          {/* PRD-OPEN: teachers and students link to their academic profile and
              take the name from it; until those profiles exist, type the name. */}
          <FormTextField<CreateUserValues>
            name="name"
            label="Full name"
            maxLength={80}
            autoComplete="off"
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormTextField<CreateUserValues>
              name="email"
              label="Sign-in email"
              type="email"
              inputMode="email"
              autoComplete="off"
              description={`Tip: a role prefix like "${role}." helps your office recognise accounts.`}
            />
            <FormTextField<CreateUserValues>
              name="mobile"
              label="Mobile"
              type="tel"
              prefix="+880"
              placeholder="1XXX-XXXXXX"
              autoComplete="off"
            />
          </div>
          <CheckboxField
            checked={form.watch("sendLink")}
            onCheckedChange={(checked) => form.setValue("sendLink", checked)}
            label="Send a set-password link by SMS and email"
            description="The link works for 24 hours. You never see their password."
          />
          {error && (
            <p
              role="alert"
              className="text-destructive bg-destructive/10 rounded-md p-3 text-sm"
            >
              {error}
            </p>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
