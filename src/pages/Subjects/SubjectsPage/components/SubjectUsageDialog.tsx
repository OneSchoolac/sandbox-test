import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { InitialsAvatar } from "@/components/InitialsAvatar";
import { SearchInput } from "@/components/SearchInput";
import { useSubjectUsage } from "@/api/hooks/usePlatform";
import { QueryState } from "@/components/QueryState";
import { formatDate, initialsOf } from "@/pages/Institutes/shared/store";
import { IconChevronRight } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type { Subject } from "../type";

type SubjectUsageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: Subject;
};

// Figma 03.06 · "Used by" number → institutes using the subject
// (GET /platform/subjects/{id}/usage).
export function SubjectUsageDialog({
  open,
  onOpenChange,
  subject,
}: SubjectUsageDialogProps) {
  const navigate = useNavigate();
  const usage = useSubjectUsage(subject.id ?? "");
  const [query, setQuery] = useState("");

  const users = useMemo(() => usage.data ?? [], [usage.data]);
  const visible = users.filter((institute) =>
    institute.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={subject.name}
      description={`Code ${subject.code} · used by ${subject.usedBy} institutes`}
      footer={
        <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      <div className="grid gap-3">
        <SearchInput
          placeholder="Search institutes"
          aria-label="Search institutes"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <QueryState query={usage} label="usage" loadingClassName="h-40">
        <ul className="divide-y">
          {visible.map((institute) => (
            <li key={institute.id}>
              <button
                type="button"
                onClick={() =>
                  navigate({
                    to: "/institutes/$instituteId",
                    params: { instituteId: institute.id },
                    search: { tab: "features" },
                  })
                }
                className="hover:bg-muted/50 focus-visible:ring-ring/50 flex w-full items-center gap-3 rounded-md px-2 py-3 text-left outline-none focus-visible:ring-[3px]"
              >
                <InitialsAvatar
                  initials={initialsOf(institute.name)}
                  shape="square"
                  className="size-8"
                />
                <span className="grid min-w-0 flex-1">
                  <span className="truncate text-sm font-semibold">
                    {institute.name}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {[institute.district, `since ${formatDate(institute.added_at, "MMM yyyy")}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <IconChevronRight className="text-muted-foreground size-4" />
              </button>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="text-muted-foreground px-2 py-6 text-center text-sm">
              {query
                ? `No institutes match “${query}”.`
                : "No institute uses this subject."}
            </li>
          )}
        </ul>
        </QueryState>
      </div>
    </DialogShell>
  );
}
