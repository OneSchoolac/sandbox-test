import Button from "@/components/common/Button";
import { useLocale } from "@/hooks/useLocale";
import { applyCopy } from "@/pages/Admission/shared/copy";
import { IconArrowRight, IconFileSearch } from "@tabler/icons-react";
import { Link, useMatch } from "@tanstack/react-router";

/** Header shortcut from the admission form to the application status check. */
export function ApplicationStatusButton() {
  const copy = applyCopy[useLocale()];
  // Only on the form itself; the status page needs no link to itself.
  const match = useMatch({ from: "/apply/$slug/", shouldThrow: false });
  if (!match) return null;

  return (
    <Button
      asChild
      size="sm"
      variant="outline"
      className="group border-ring/30 bg-ring/10 text-ring hover:border-ring/50 hover:bg-ring/15 hover:text-ring dark:border-ring/40 dark:bg-ring/15 dark:hover:bg-ring/25 h-9 rounded-full px-3 font-semibold sm:px-4"
    >
      <Link to="/apply/$slug/status" params={{ slug: match.params.slug }}>
        <IconFileSearch className="size-4" />
        <span className="sm:hidden">{copy.statusShort}</span>
        <span className="hidden sm:inline">{copy.done.status}</span>
        <IconArrowRight className="hidden size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none sm:block" />
      </Link>
    </Button>
  );
}
