import { cn } from "@/lib/utils";

type PaperProps = React.ComponentProps<"article"> & {
  /** Rubber stamp in the top corner, e.g. "Draft". */
  stamp?: { label: string; detail?: string } | null;
};

/**
 * A sheet of paper: warm surface, faint ruling, serif ink, optional rubber
 * stamp. Marked `data-print-root`, so Print outputs just this sheet.
 */
export function Paper({ stamp, className, children, ...props }: PaperProps) {
  return (
    <article
      data-slot="paper"
      data-print-root
      className={cn(
        "bg-paper text-paper-foreground ring-paper-line relative isolate mx-auto w-full overflow-hidden rounded-[3px] font-serif shadow-lg ring-1",
        "bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_27px,var(--paper-ruled)_27px,var(--paper-ruled)_28px)]",
        className
      )}
      {...props}
    >
      {stamp && (
        <div
          aria-hidden
          className="border-paper-stamp text-paper-stamp pointer-events-none absolute top-6 right-6 z-10 rotate-[-8deg] rounded-md border-[3px] border-double px-3 py-1 text-center font-sans uppercase opacity-75 mix-blend-multiply select-none dark:mix-blend-normal"
        >
          <div className="text-lg leading-none font-black tracking-[0.2em]">
            {stamp.label}
          </div>
          {stamp.detail && (
            <div className="mt-0.5 text-[10px] font-semibold tracking-widest">
              {stamp.detail}
            </div>
          )}
        </div>
      )}
      {children}
    </article>
  );
}

type PaperHeaderProps = {
  school: string;
  title: string;
  lines: { label: string; value: React.ReactNode }[];
};

/** Letterhead: school name, title, and the label/value lines under it. */
export function PaperHeader({ school, title, lines }: PaperHeaderProps) {
  return (
    <header className="border-paper-line border-b-2 border-double px-6 pt-7 pb-4 text-center sm:px-10">
      <p className="text-paper-muted text-xs font-semibold tracking-[0.25em] uppercase">
        {school}
      </p>
      <h2 className="mt-1 text-2xl font-bold tracking-wide sm:text-3xl">
        {title}
      </h2>
      <dl className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm">
        {lines.map((line) => (
          <div key={line.label} className="flex gap-1.5">
            <dt className="text-paper-muted">{line.label}:</dt>
            <dd className="font-semibold">{line.value}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/** Signature lines at the foot of the sheet. */
export function PaperSignatures({ names }: { names: { role: string; name?: string }[] }) {
  return (
    <footer className="grid grid-cols-2 gap-10 px-6 pt-10 pb-6 text-sm sm:px-10">
      {names.map((item) => (
        <div key={item.role} className="text-center">
          <div className="border-paper-foreground/60 mx-auto h-6 max-w-56 border-b border-dashed" />
          <p className="mt-1 font-semibold">{item.role}</p>
          {item.name && <p className="text-paper-muted text-xs">{item.name}</p>}
        </div>
      ))}
    </footer>
  );
}
