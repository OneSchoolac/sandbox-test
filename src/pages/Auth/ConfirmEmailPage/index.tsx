import { confirmEmail, isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { AuthContext } from "@/context/AuthProvider";
import { IconLoader2 } from "@tabler/icons-react";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useContext, useEffect, useRef, useState } from "react";
import { AuthHeader } from "../components/AuthHeader";

const route = getRouteApi("/confirm-email");

// The link from POST /me/email lands here, posts the token once, then opens
// /account?email_confirmed=1 (PRD identity/05 ¹ Email change).
export default function ConfirmEmailPage() {
  const { token = "" } = route.useSearch();
  const navigate = useNavigate();
  const { me } = useContext(AuthContext);
  const [failed, setFailed] = useState<string>();
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    confirmEmail(token)
      .then(() =>
        me
          ? navigate({ to: "/account", search: { email_confirmed: 1 } })
          : navigate({ to: "/login" })
      )
      .catch((err) =>
        setFailed(
          isApiError(err) && err.error === "email_taken"
            ? "Another account already uses that email."
            : "This link has expired or was already used. Ask for a new one from your Account page."
        )
      );
  }, [me, navigate, token]);

  if (!failed) {
    return (
      <div className="flex items-center gap-3" aria-busy>
        <IconLoader2 className="animate-spin" />
        Confirming your new sign-in email…
      </div>
    );
  }
  return (
    <div>
      <AuthHeader title="We couldn't change your email" description={failed} />
      <Button asChild size="lg" className="h-11 w-full">
        <Link to={me ? "/account" : "/login"}>
          {me ? "Back to your account" : "Go to sign in"}
        </Link>
      </Button>
    </div>
  );
}
