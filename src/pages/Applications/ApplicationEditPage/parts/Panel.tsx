import { cn } from "@/lib/utils";

type PanelProps = {
  title: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
};

/** Titled block on the application detail page. */
export function Panel({ title, actions, className, children }: PanelProps) {
  return (
    <section
      className={cn("bg-card grid gap-4 rounded-xl border p-5", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}
