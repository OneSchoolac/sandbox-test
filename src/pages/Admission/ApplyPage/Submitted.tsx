import type { SubmitResult } from "@/api/services/admissionPublicService";
import Button from "@/components/common/Button";
import { useLocale } from "@/hooks/useLocale";
import { IconCircleCheck, IconPrinter, IconSearch } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { applyCopy } from "../shared/copy";

type SubmittedProps = {
  slug: string;
  result: SubmitResult;
  className?: string;
  onAnother: () => void;
};

/** Application number and what to do next (pilot D2). Printable. */
export function Submitted({
  slug,
  result,
  className,
  onAnother,
}: SubmittedProps) {
  const copy = applyCopy[useLocale()].done;

  return (
    <div className="grid gap-4">
      <section
        data-print-root
        className="bg-card grid justify-items-center gap-3 rounded-xl border p-6 text-center sm:p-8"
      >
        <IconCircleCheck className="text-ring size-12" />
        <h2 className="text-xl font-bold">{copy.title}</h2>
        <p className="text-muted-foreground text-sm">{copy.number}</p>
        <p className="bg-muted rounded-lg px-5 py-3 font-mono text-2xl font-bold tracking-wider sm:text-3xl">
          {result.application_number}
        </p>
        {className && <p className="font-semibold">{className}</p>}
        <p className="max-w-md text-sm">{copy.keep}</p>
        <p className="text-muted-foreground max-w-md text-sm">{copy.sms}</p>
      </section>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <Button variant="outline" size="lg" onClick={() => window.print()}>
          <IconPrinter />
          {copy.print}
        </Button>
        <Button variant="outline" size="lg" asChild>
          <Link to="/apply/$slug/status" params={{ slug }}>
            <IconSearch />
            {copy.status}
          </Link>
        </Button>
        <Button variant="ghost" size="lg" onClick={onAnother}>
          {copy.another}
        </Button>
      </div>
    </div>
  );
}
