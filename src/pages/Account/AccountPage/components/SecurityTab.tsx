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
import { dateLocale, localizedDigits } from "@/i18n/format";
import type { TFunction } from "i18next";
import { useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { passwordChanged, signOutSession, useAccount } from "../store";
import type { AccountDialog } from "../type";

const makePasswordSchema = (t: TFunction<"account">) =>
  newPasswordSchema
    .innerType()
    .extend({ current: z.string().min(1, t("security.enterCurrent")) })
    .refine((values) => values.password === values.confirm, {
      path: ["confirm"],
      message: t("security.mismatch"),
    })
    .refine((values) => values.password !== values.current, {
      path: ["password"],
      message: t("security.reused"),
    });

type PasswordValues = z.infer<ReturnType<typeof makePasswordSchema>>;

type OpenDialog = { openDialog: (dialog: AccountDialog) => void };

// Figma 05.01 / PRD identity/05 §Change password. Updating signs out every
// other device.
function ChangePasswordCard({ openDialog }: OpenDialog) {
  const { passwordChangedAt } = useAccount();
  const { t } = useTranslation("account");
  const passwordSchema = useMemo(() => makePasswordSchema(t), [t]);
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
      toast.success(t("security.passwordUpdated"));
    } catch (err) {
      if (isApiError(err) && err.error === "invalid_credentials") {
        form.setError("current", {
          message: t("security.wrongCurrent"),
        });
      } else if (isApiError(err) && err.error === "weak_password") {
        form.setError("password", {
          message: t("security.weakPassword"),
        });
      }
    }
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">
          {t("security.changePassword")}
        </CardTitle>
        <CardDescription>
          {t("security.changePasswordHint")}
          {passwordChangedAt &&
            ` ${t("security.lastChanged", {
              when: localizedDigits(
                formatDistanceToNow(new Date(passwordChangedAt), {
                  addSuffix: true,
                  locale: dateLocale(),
                })
              ),
            })}`}
        </CardDescription>
      </CardHeader>
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <CardContent className="grid max-w-lg gap-5 py-6">
            <div className="grid gap-2">
              <FormPasswordField<PasswordValues>
                name="current"
                label={t("security.currentPassword")}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => openDialog("forgotPassword")}
                className="text-ring justify-self-start text-sm font-semibold hover:underline"
              >
                {t("security.forgotCurrent")}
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
              {t("security.updatePassword")}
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
  const { t } = useTranslation("account");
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
        <p className="font-semibold">{t("security.signInCode")}</p>
        {phone ? (
          <p className="text-muted-foreground text-sm">
            {t("security.signInCodePhone", { phone })}
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            {t("security.signInCodeEmail", { email: maskEmail(me.user.email) })}{" "}
            <Link
              to="/account"
              className="text-ring font-semibold hover:underline"
            >
              {t("security.addMobile")}
            </Link>{" "}
            {t("security.toGetBySms")}
          </p>
        )}
      </div>
      <StatusBadge>{t("security.alwaysOn")}</StatusBadge>
    </Card>
  );
}

// Figma 05.03 / 05.07, merged into Security (P3).
function DevicesCard({ openDialog }: OpenDialog) {
  const { sessions } = useAccount();
  const { t } = useTranslation("account");
  const others = sessions.filter((session) => !session.current);

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">{t("security.devices")}</CardTitle>
        <CardDescription>
          {t("security.deviceCount", { count: sessions.length })}
        </CardDescription>
        {others.length > 0 && (
          <CardAction>
            <Button
              variant="outline"
              className="text-destructive border-destructive/30 hover:text-destructive font-semibold"
              onClick={() => openDialog("signOutOthers")}
            >
              {t("security.signOutOthers")}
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
                    <StatusBadge tone="success">
                      {t("security.thisDevice")}
                    </StatusBadge>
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
                        toast.success(
                          t("security.signedOutOf", { device: session.device })
                        )
                      )
                      .catch(() =>
                        toast.error(t("security.signOutFailed"))
                      )
                  }
                >
                  {t("security.signOut")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="text-muted-foreground border-t px-6 py-4 text-sm">
        {t("security.unknownDevice")}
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
