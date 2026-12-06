import Button from "@/components/common/Button";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { IconEye } from "@tabler/icons-react";
import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { stopImpersonation, type Impersonation } from "./store";

// docs/auth/08 §Visibility: on every screen while viewing as a user; it can't
// be dismissed. Ends by Stop or after 30 minutes.
export function ImpersonationBanner({ session }: { session: Impersonation }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, session.expiresAt - now);
  const minutesLeft = Math.ceil(left / 60_000);

  const stop = (expired = false) => {
    const returnTo = stopImpersonation();
    // No data from the target user may stay on screen.
    queryClient.clear();
    navigate({ href: returnTo ?? "/institutes" });
    toast.info(
      expired
        ? "View as user ended after 30 minutes."
        : `Stopped viewing as ${session.target.name}.`
    );
  };

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });
  useEffect(() => {
    const timer = setTimeout(
      () => stopRef.current(true),
      session.expiresAt - Date.now()
    );
    return () => clearTimeout(timer);
  }, [session.expiresAt]);

  return (
    <div
      role="status"
      className="bg-ring flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm text-white md:px-10"
    >
      <IconEye className="size-4.5 shrink-0" />
      <p className="min-w-0 flex-1">
        <span className="font-semibold">Viewing as {session.target.name}</span>{" "}
        · {session.target.roleLabel} · {session.target.instituteName} · ends{" "}
        {format(session.expiresAt, "HH:mm")}{" "}
        <span className="opacity-80">({minutesLeft} min left)</span>
      </p>
      <Button
        size="sm"
        variant="secondary"
        className="h-7 font-semibold"
        onClick={() => stop()}
      >
        Stop
      </Button>
    </div>
  );
}
