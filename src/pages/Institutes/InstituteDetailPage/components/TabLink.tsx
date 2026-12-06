import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import type { InstituteTab } from "../type";

type TabLinkProps = {
  instituteId: string;
  tab: InstituteTab;
  children: React.ReactNode;
  className?: string;
};

/** Text link to another tab of the same institute ("View classes", "Payments", …). */
export function TabLink({
  instituteId,
  tab,
  children,
  className,
}: TabLinkProps) {
  return (
    <Link
      to="/institutes/$instituteId"
      params={{ instituteId }}
      search={tab === "overview" ? {} : { tab }}
      className={cn(
        "text-ring inline-flex items-center gap-1 text-sm font-semibold hover:underline",
        className
      )}
    >
      {children}
    </Link>
  );
}
