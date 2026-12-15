import type { ComponentType, ReactNode } from "react";

/** One card on the family overview: small heading, optional action. */
export function Section({
  id,
  icon: Icon,
  title,
  action,
  children,
}: {
  id: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="bg-card grid min-w-0 gap-3 rounded-xl border p-4 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id={id}
          className="text-muted-foreground flex items-center gap-2 text-xs font-semibold tracking-wide uppercase"
        >
          <Icon className="size-4" />
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
