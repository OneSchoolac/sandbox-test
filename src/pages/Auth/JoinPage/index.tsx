import { homeFor } from "@/api/hooks/useMe";
import {
  acceptInvite,
  inspectInvite,
  isApiError,
} from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { Skeleton } from "@/components/common/skeleton";
import { AuthContext } from "@/context/AuthProvider";
import { maskEmail } from "@/lib/identity";
import { IconLoader2 } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useContext, useState } from "react";
import { toast } from "react-toastify";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert } from "../components/FormAlert";

const route = getRouteApi("/join");

const roleLabel = (role: string | null) =>
  role ? role.charAt(0).toUpperCase() + role.slice(1) : "member";

// PRD identity/03 §Accept join link: an existing account adds a school.
// Rendered in the public shell even when signed in.
export default function JoinPage() {
  const { token = "" } = route.useSearch();
  const navigate = useNavigate();
  const { me, logout, switchTo } = useContext(AuthContext);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const invite = useQuery({
    queryKey: ["invite", token],
    queryFn: () => inspectInvite(token),
    retry: false,
    enabled: !!token,
  });
  const here = `/join?token=${encodeURIComponent(token)}`;

  if (token && invite.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy>
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }
  if (!token || invite.isError || invite.data?.kind !== "join") {
    const institute =
      isApiError(invite.error) &&
      (invite.error.details.institute_name as string | undefined);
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

  const info = invite.data;
  const institute = info.institute_name ?? "A school";

  if (!me) {
    return (
      <div>
        <AuthHeader
          title={`${institute} added you as a ${roleLabel(info.role)}`}
          description={`Sign in as ${info.email_masked} to accept. You'll keep one login for all your schools.`}
        />
        <Button asChild size="lg" className="h-11 w-full">
          <Link to="/login" search={{ redirect: here }}>
            Sign in to accept
          </Link>
        </Button>
      </div>
    );
  }

  // The API has the final say (403 for another account); the mask is a hint.
  if (maskEmail(me.user.email) !== info.email_masked) {
    return (
      <div>
        <AuthHeader
          title="This invite is for another account"
          description={`It was sent to ${info.email_masked}. You're signed in as ${me.user.email}.`}
        />
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            className="h-11 w-full"
            onClick={async () => {
              await logout();
              navigate({ to: "/login", search: { redirect: here } });
            }}
          >
            Sign out and continue
          </Button>
          <Button asChild variant="ghost" size="lg" className="h-11 w-full">
            <Link to={homeFor(me)}>Cancel</Link>
          </Button>
        </div>
      </div>
    );
  }

  const accept = async () => {
    setPending(true);
    setError(undefined);
    try {
      const result = await acceptInvite({ token });
      if (result.membership_id) await switchTo(result.membership_id);
      toast.success(`${institute} added. You're now viewing it.`);
      navigate({ to: "/" });
    } catch (err) {
      setError(
        isApiError(err) && err.status === 403
          ? "This invite is for another account."
          : "This invite has expired or was already used."
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div>
      <AuthHeader
        title={`Add ${institute} to your account?`}
        description={[roleLabel(info.role), info.scope]
          .filter(Boolean)
          .join(" · ")}
      />
      <p className="text-muted-foreground mb-6 text-sm">
        You can switch between schools from the top bar.
      </p>
      {error && <FormAlert className="mb-4">{error}</FormAlert>}
      <div className="flex flex-col gap-3">
        <Button
          size="lg"
          className="h-11 w-full"
          onClick={accept}
          disabled={pending}
        >
          {pending && <IconLoader2 className="animate-spin" />}
          Accept
        </Button>
        <Button asChild variant="ghost" size="lg" className="h-11 w-full">
          <Link to={homeFor(me)}>Not now</Link>
        </Button>
      </div>
    </div>
  );
}
