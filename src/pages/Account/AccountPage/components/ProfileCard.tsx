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
import { useContext, useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { profileSchema, roleLabels, type ProfileValues } from "../data";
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
      toast.success("Profile saved");
    } catch {
      toast.error("Couldn't save your profile. Try again.");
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
      toast.error("Choose a JPG or PNG image");
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      toast.error(`The photo must be ${MAX_PHOTO_MB} MB or smaller`);
      return;
    }
    setPhoto(file)
      .then(() => toast.success("Profile photo updated"))
      .catch((err) =>
        toast.error(
          (isApiError(err) && err.fields?.file) || "Couldn't upload the photo."
        )
      );
  };

  return (
    <Card className="gap-0 py-0 shadow-xs">
      <CardHeader className="gap-1 border-b py-5 [.border-b]:pb-5">
        <CardTitle className="text-base">Your account</CardTitle>
        <CardDescription>
          Shown to institute admins on notices you send
        </CardDescription>
      </CardHeader>

      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="flex flex-col gap-6 py-6">
            <div className="flex flex-wrap items-center gap-5">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Your profile photo"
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
                      {roleLabels[me.role]}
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
                      {photoUrl ? "Change photo" : "Upload photo"}
                    </Button>
                    {photoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={onRemovePhoto}
                      >
                        Remove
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
                    Square JPG or PNG, at least 400 × 400 px, up to{" "}
                    {MAX_PHOTO_MB} MB
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <FormTextField<ProfileValues>
                name="fullName"
                label="Full name"
                autoComplete="name"
                readOnly={!can("name")}
              />
              <div className="grid content-start gap-2">
                <div className="flex items-end gap-2">
                  <FormTextField<ProfileValues>
                    name="email"
                    label="Sign-in email"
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
                      Change
                    </Button>
                  )}
                </div>
                {pendingEmail ? (
                  <p
                    className={`text-xs ${toneTextClass.warning}`}
                    aria-live="polite"
                  >
                    Waiting for you to open the link sent to {pendingEmail}.
                    Until then, keep using {profile.email}.{" "}
                    <button
                      type="button"
                      onClick={cancelEmailChange}
                      className="font-semibold underline"
                    >
                      Cancel change
                    </button>
                  </p>
                ) : (
                  <p className="text-muted-foreground text-xs">
                    {can("email")
                      ? "You sign in with this email. Changing it sends a confirmation link."
                      : "Ask the school office to change your sign-in email."}
                  </p>
                )}
              </div>
              <FormTextField<ProfileValues>
                name="mobile"
                label="Mobile"
                type="tel"
                prefix="+880"
                autoComplete="tel-national"
                description="Sign-in codes and reset codes go here."
                readOnly={!can("phone")}
              />
              {isOwner && (
                <>
                  <FormTextField<ProfileValues>
                    name="company"
                    label="Company"
                    autoComplete="organization"
                  />
                  <FormTextField<ProfileValues>
                    name="address"
                    label="Office address"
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
                You have unsaved changes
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
              Discard
            </Button>
            <Button
              type="submit"
              size="lg"
              className="px-4"
              disabled={!isDirty || isSubmitting}
            >
              Save changes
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
            toast.success("Mobile number confirmed");
            void save(mobileToConfirm);
          }}
        />
      )}
    </Card>
  );
}
