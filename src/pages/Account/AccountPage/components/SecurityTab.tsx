import { changePassword, isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardAction from "@/components/common/Card/CardAction";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardFooter from "@/components/common/Card/CardFooter";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { FormPasswordField } from "@/components/FormFields/FormPasswordField";
import { NewPasswordFields } from "@/components/FormFields/NewPasswordFields";
import { StatusBadge } from "@/components/StatusBadge";
import { newPasswordSchema } from "@/lib/password";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconDeviceDesktop,
  IconDeviceMobile,
  IconLoader2,
  IconShieldCheck,
} from "@tabler/icons-react";
import { AuthContext } from "@/context/AuthProvider";
import { maskEmail } from "@/lib/identity";
import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { useContext } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { passwordChanged, signOutSession, useAccount } from "../store";
import type { AccountDialog } from "../type";

const passwordSchema = newPasswordSchema
  .innerType()
  .extend({ current: z.string().min(1, "Enter your current password") })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "The two new passwords don't match.",
  })
  .refine((values) => values.password !== values.current, {
    path: ["password"],
    message: "Use a password you haven't used here",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

type OpenDialog = { openDialog: (dialog: AccountDialog) => void };

// Figma 05.01 / PRD identity/05 §Change password. Updating signs out every
// other device.
function ChangePasswordCard({ openDialog }: OpenDialog) {
  const { passwordChangedAt } = useAccount();
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    mode: "onTouched",
    defaultValues: { current: "", password: "", confirm: "" },
  });
  const { isSubmitting } = form.formState;
  const valid = passwordSchema.safeParse(form.watch()).success;

  const onSubmit = async (values: PasswordValues) => {
    try {
      await changePassword({
        current_password: values.current,
        new_password: values.password,
      });
      void passwordChanged();
      form.reset();
      toast.success("Password updated · other devices signed out");
    } catch (err) {
      if (isApiError(err) && err.error === "invalid_credentials") {
        form.setError("current", {
          message: "That isn't your current password.",
        });
      } else if (isApiError(err) && err.error === "weak_password") {
        form.setError("password", {
          message:
            "This password is too common or contains your email. Choose another.",
        });
      }
    }
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">Change password</CardTitle>
        <CardDescription>
          After you change it, your other devices are signed out.
          {passwordChangedAt &&
            ` Last changed ${formatDistanceToNow(new Date(passwordChangedAt), {
              addSuffix: true,
            })}.`}
        </CardDescription>
      </CardHeader>
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="grid max-w-lg gap-5 py-6">
            <div className="grid gap-2">
              <FormPasswordField<PasswordValues>
                name="current"
                label="Current password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => openDialog("forgotPassword")}
                className="text-ring justify-self-start text-sm font-semibold hover:underline"
              >
                Forgot current password?
              </button>
            </div>
            <NewPasswordFields />
          </CardContent>
          <CardFooter className="justify-end border-t py-4 [.border-t]:pt-4">
            <Button
              type="submit"
              size="lg"
              className="px-4"
              disabled={!valid || isSubmitting}
            >
              {isSubmitting && <IconLoader2 className="animate-spin" />}
              Update password
            </Button>
          </CardFooter>
        </form>
      </FormProvider>
    </Card>
  );
}

// PRD identity/05 §Sign-in code: mandatory for the Owner, so there is no switch
// (deviation from Figma 05.01's optional 2-step).
function SignInCodeCard() {
  const { me } = useContext(AuthContext);
  // Owner, Admin and Teacher only (me.user.sign_in_code); hidden otherwise.
  if (!me?.user.sign_in_code) return null;
  const phone = me.user.phone_masked;

  return (
    <Card className="flex-row items-start gap-4 px-6 py-5 shadow-xs">
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-lg",
          toneClass.brand
        )}
      >
        <IconShieldCheck className="size-5" />
      </span>
      <div className="grid flex-1 gap-1">
        <p className="font-semibold">Sign-in code</p>
        {phone ? (
          <p className="text-muted-foreground text-sm">
            Every time you sign in, we send a 6-digit code to {phone}. If your
            phone isn't with you, you can get it by email instead.
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            We send your sign-in code to {maskEmail(me.user.email)}.{" "}
            <Link
              to="/account"
              className="text-ring font-semibold hover:underline"
            >
              Add a mobile number in Profile
            </Link>{" "}
            to get it by SMS.
          </p>
        )}
      </div>
      <StatusBadge>Always on</StatusBadge>
    </Card>
  );
}

// Figma 05.03 / 05.07, merged into Security (P3).
function DevicesCard({ openDialog }: OpenDialog) {
  const { sessions } = useAccount();
  const others = sessions.filter((session) => !session.current);

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">Signed-in devices</CardTitle>
        <CardDescription>
          {sessions.length} device{sessions.length === 1 ? "" : "s"} signed in
          to this account
        </CardDescription>
        {others.length > 0 && (
          <CardAction>
            <Button
              variant="outline"
              className="text-destructive border-destructive/30 hover:text-destructive font-semibold"
              onClick={() => openDialog("signOutOthers")}
            >
              Sign out all others
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <ul className="divide-y">
        {sessions.map((session) => {
          const Icon =
            session.kind === "phone" ? IconDeviceMobile : IconDeviceDesktop;
          return (
            <li key={session.id} className="flex items-center gap-4 px-6 py-4">
              <span className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Icon className="text-muted-foreground size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {session.device}
                  {session.current && (
                    <StatusBadge tone="success">This device</StatusBadge>
                  )}
                </p>
                <p className="text-muted-foreground text-sm">
                  {[session.location, session.ip, session.lastActive]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              {!session.current && (
                <Button
                  variant="ghost"
                  onClick={() =>
                    signOutSession(session.id)
                      .then(() =>
                        toast.success(`Signed out of ${session.device}`)
                      )
                      .catch(() =>
                        toast.error("Couldn't sign that device out.")
                      )
                  }
                >
                  Sign out
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="text-muted-foreground border-t px-6 py-4 text-sm">
        Don't recognise a device? Sign it out, then change your password.
      </p>
    </Card>
  );
}

export function SecurityTab({ openDialog }: OpenDialog) {
  return (
    <div className="flex flex-col gap-6">
      <ChangePasswordCard openDialog={openDialog} />
      <SignInCodeCard />
      <DevicesCard openDialog={openDialog} />
    </div>
  );
}
