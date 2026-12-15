import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardFooter from "@/components/common/Card/CardFooter";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { StatusBadge } from "@/components/StatusBadge";
import { toneTextClass } from "@/lib/tones";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconUpload } from "@tabler/icons-react";
import { isApiError } from "@/api/services/identityService";
import { AuthContext } from "@/context/AuthProvider";
import { initialsOf } from "@/lib/identity";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { makeProfileSchema, type ProfileValues } from "../data";
import { cancelEmailChange, saveProfile, setPhoto, useAccount } from "../store";
import { ChangeMobileDialog } from "./ChangeMobileDialog";

const MAX_PHOTO_MB = 2;

type ProfileCardProps = {
  onRemovePhoto: () => void;
  onChangeEmail: () => void;
  /** Lets the page guard tab and route changes while edits are unsaved. */
  onDirtyChange: (dirty: boolean) => void;
};

// Figma 05.00 · Profile / PRD identity/05 §Your account card. Data from
// GET /me/profile; fields outside `editable` are read-only for this role.
export function ProfileCard({
  onRemovePhoto,
  onChangeEmail,
  onDirtyChange,
}: ProfileCardProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation("account");
  const profileSchema = useMemo(() => makeProfileSchema(t), [t]);
  const { me } = useContext(AuthContext);
  const { photoUrl, profile, pendingEmail, editable, loading } = useAccount();
  const [mobileToConfirm, setMobileToConfirm] = useState<ProfileValues>();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  });
  const { isDirty, isSubmitting } = form.formState;
  const can = (field: string) => editable.includes(field);
  const isOwner = can("company");

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  // The profile arrives after the first render; fill the form once it does.
  useEffect(() => {
    if (!loading && !form.formState.isDirty) form.reset(profile);
  }, [form, loading, profile]);

  // The sign-in email changes only through its confirmation link.
  useEffect(() => {
    form.resetField("email", { defaultValue: profile.email });
  }, [form, profile.email]);

  const save = async (values: ProfileValues) => {
    try {
      await saveProfile(values, editable);
      form.reset(values);
      toast.success(t("profile.saved"));
    } catch {
      toast.error(t("profile.saveFailed"));
    }
  };

  const onSubmit = async (values: ProfileValues) => {
    // A new mobile is a recovery channel: confirm it with a code first.
    if (can("phone") && values.mobile !== profile.mobile)
      setMobileToConfirm(values);
    else await save(values);
  };

  const onPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) {
      toast.error(t("profile.photoType"));
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      toast.error(t("profile.photoSize", { mb: MAX_PHOTO_MB }));
      return;
    }
    setPhoto(file)
      .then(() => toast.success(t("profile.photoUpdated")))
      .catch((err) =>
        toast.error(
          (isApiError(err) && err.fields?.file) || t("profile.photoFailed")
        )
      );
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">{t("profile.title")}</CardTitle>
        <CardDescription>{t("profile.hint")}</CardDescription>
      </CardHeader>

      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="flex flex-col gap-6 py-6">
            <div className="flex flex-wrap items-center gap-5">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={t("profile.photoAlt")}
                  className="size-18 rounded-full object-cover"
                />
              ) : (
                <InitialsAvatar
                  initials={initialsOf(profile.fullName || "?")}
                  tone="inverse"
                  className="size-18"
                  fallbackClassName="text-2xl"
                />
              )}
              <div className="flex flex-col gap-2">
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {profile.fullName}
                  {me && (
                    <StatusBadge tone="brand">
                      {t(`roleLabels.${me.role}`)}
                    </StatusBadge>
                  )}
                </p>
                {can("photo") && (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileRef.current?.click()}
                    >
                      <IconUpload />
                      {photoUrl ? t("profile.changePhoto") : t("profile.uploadPhoto")}
                    </Button>
                    {photoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={onRemovePhoto}
                      >
                        {t("profile.remove")}
                      </Button>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg"
                      className="sr-only"
                      tabIndex={-1}
                      onChange={(event) => {
                        onPhoto(event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </div>
                )}
                {can("photo") && (
                  <p className="text-muted-foreground text-xs">
                    {t("profile.photoHint", { mb: MAX_PHOTO_MB })}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormTextField<ProfileValues>
                name="fullName"
                label={t("profile.fullName")}
                autoComplete="name"
                readOnly={!can("name")}
              />
              <div className="grid content-start gap-2">
                <div className="flex items-end gap-2">
                  <FormTextField<ProfileValues>
                    name="email"
                    label={t("profile.signInEmail")}
                    type="email"
                    readOnly
                    className="min-w-0 flex-1"
                  />
                  {can("email") && (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11"
                      onClick={onChangeEmail}
                    >
                      {t("profile.change")}
                    </Button>
                  )}
                </div>
                {pendingEmail ? (
                  <p
                    className={`text-xs ${toneTextClass.warning}`}
                    aria-live="polite"
                  >
                    {t("profile.pendingEmail", {
                      pending: pendingEmail,
                      current: profile.email,
                    })}{" "}
                    <button
                      type="button"
                      onClick={cancelEmailChange}
                      className="font-semibold underline"
                    >
                      {t("profile.cancelChange")}
                    </button>
                  </p>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    {can("email")
                      ? t("profile.emailHint")
                      : t("profile.emailLocked")}
                  </p>
                )}
              </div>
              <FormTextField<ProfileValues>
                name="mobile"
                label={t("profile.mobile")}
                type="tel"
                prefix="+880"
                autoComplete="tel-national"
                description={t("profile.mobileHint")}
                readOnly={!can("phone")}
              />
              {isOwner && (
                <>
                  <FormTextField<ProfileValues>
                    name="company"
                    label={t("profile.company")}
                    autoComplete="organization"
                  />
                  <FormTextField<ProfileValues>
                    name="address"
                    label={t("profile.officeAddress")}
                    autoComplete="street-address"
                  />
                </>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex-wrap items-center justify-end gap-3 border-t py-4 [.border-t]:pt-4">
            {isDirty && (
              <p
                className={`mr-auto text-sm font-medium ${toneTextClass.warning}`}
                aria-live="polite"
              >
                {t("profile.unsaved")}
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="px-4"
              disabled={!isDirty || isSubmitting}
              onClick={() => form.reset()}
            >
              {t("profile.discard")}
            </Button>
            <Button
              type="submit"
              size="lg"
              className="px-4"
              disabled={!isDirty || isSubmitting}
            >
              {t("profile.saveChanges")}
            </Button>
          </CardFooter>
        </form>
      </FormProvider>

      {mobileToConfirm && (
        <ChangeMobileDialog
          open
          onOpenChange={(open) => !open && setMobileToConfirm(undefined)}
          mobile={mobileToConfirm.mobile}
          onConfirmed={() => {
            toast.success(t("profile.mobileConfirmed"));
            void save(mobileToConfirm);
          }}
        />
      )}
    </Card>
  );
}
