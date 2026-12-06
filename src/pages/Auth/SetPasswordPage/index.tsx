import { homeFor } from "@/api/hooks/useMe";
import {
  acceptInvite,
  inspectInvite,
  isApiError,
  resetPassword,
  type InviteInfo,
} from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { Skeleton } from "@/components/common/skeleton";
import { NewPasswordFields } from "@/components/FormFields/NewPasswordFields";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { AuthContext } from "@/context/AuthProvider";
import { initialsOf } from "@/lib/identity";
import { newPasswordSchema, type NewPasswordValues } from "@/lib/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import {
  getRouteApi,
  Link,
  Navigate,
  useNavigate,
} from "@tanstack/react-router";
import { useContext, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert } from "../components/FormAlert";

const route = getRouteApi("/set-password");

const WEAK =
  "This password is too common or contains your email. Choose another.";

// PRD identity/03 §Accept invite (new account) and PRD 02 §Reset from an
// admin-sent link. Both arrive as /set-password?token=…; inspect tells which.
export default function SetPasswordPage() {
  const { token = "" } = route.useSearch();
  const invite = useQuery({
    queryKey: ["invite", token],
    queryFn: () => inspectInvite(token),
    retry: false,
    enabled: !!token,
  });

  if (!token) return <Expired />;
  if (invite.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }
  if (invite.isError) {
    const institute = isApiError(invite.error)
      ? (invite.error.details.institute_name as string | undefined)
      : undefined;
    return <Expired institute={institute} />;
  }
  if (invite.data.kind === "join") {
    return <Navigate to="/join" search={{ token }} />;
  }
  return <PasswordForm token={token} info={invite.data} />;
}

function Expired({ institute }: { institute?: string }) {
  return (
    <div>
      <AuthHeader
        title="This invite has expired"
        description={`Invites work for 24 hours and only once. Ask ${
          institute ? `${institute}'s` : "your school's"
        } office to send a new one.`}
      />
      <Button asChild size="lg" className="h-11 w-full">
        <Link to="/login">Go to sign in</Link>
      </Button>
    </div>
  );
}

function PasswordForm({ token, info }: { token: string; info: InviteInfo }) {
  const navigate = useNavigate();
  const { setMe } = useContext(AuthContext);
  const [error, setError] = useState<string>();
  const form = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    mode: "onTouched",
    defaultValues: { password: "", confirm: "" },
  });
  const { isSubmitting } = form.formState;
  const ready = newPasswordSchema.safeParse(form.watch()).success;
  const isReset = info.kind === "reset";
  const firstName = info.name.split(/\s+/)[0];

  const onSubmit = async ({ password }: NewPasswordValues) => {
    setError(undefined);
    try {
      if (isReset) {
        await resetPassword({ token, password });
        navigate({ to: "/login", search: { reset: 1 } });
        return;
      }
      const { me } = await acceptInvite({ token, password });
      setMe(me);
      toast.success("You're signed in.");
      navigate({ href: homeFor(me) });
    } catch (err) {
      if (isApiError(err) && err.error === "weak_password") {
        form.setError("password", { message: WEAK });
      } else if (isApiError(err) && err.status === 400) {
        setError(
          "This link has expired or was already used. Ask your school for a new one."
        );
      } else {
        setError("Can't reach OneSchool. Check your connection and try again.");
      }
    }
  };

  return (
    <div>
      {info.institute_name && (
        <div className="mb-6 flex items-center gap-3">
          <InitialsAvatar
            initials={initialsOf(info.institute_name)}
            tone="brand"
            shape="square"
            className="size-9 rounded-lg"
            fallbackClassName="rounded-lg"
          />
          <span className="font-semibold">{info.institute_name}</span>
        </div>
      )}
      <AuthHeader
        title={
          isReset ? "Set a new password" : `Welcome to OneSchool, ${firstName}`
        }
        description={
          isReset
            ? `Choose a new password for ${info.email_masked}. Every device signed in to it is signed out.`
            : `Set a password for ${info.email_masked}. You'll use it with this email to sign in.`
        }
      />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <NewPasswordFields />
          {error && <FormAlert>{error}</FormAlert>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={!ready || isSubmitting}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {isReset ? "Update password" : "Set password and sign in"}
          </Button>
        </form>
      </FormProvider>
    </div>
  );
}
