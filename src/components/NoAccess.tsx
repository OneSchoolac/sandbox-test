import Button from "@/components/common/Button";
import { homeFor } from "@/api/hooks/useMe";
import { AuthContext } from "@/context/AuthProvider";
import { IconLock } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useContext } from "react";

/** Shown for unknown routes and for routes the user's role can't open. */
export function NoAccess() {
  const { me } = useContext(AuthContext);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center">
      <span className="bg-muted flex size-12 items-center justify-center rounded-full">
        <IconLock className="text-muted-foreground size-6" />
      </span>
      <div className="grid gap-1">
        <h1 className="text-xl font-semibold">
          You don't have access to this page
        </h1>
        <p className="text-muted-foreground text-sm">
          It doesn't exist, or your role at this school can't open it.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link to={homeFor(me)}>Go to your dashboard</Link>
      </Button>
    </div>
  );
}
