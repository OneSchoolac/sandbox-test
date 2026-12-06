import { IconAlertTriangle, IconRefresh } from "@tabler/icons-react";
import { errorMessage } from "@/api/errors";
import Button from "@/components/common/Button";
import { Skeleton } from "@/components/common/skeleton";
import { cn } from "@/lib/utils";

type QueryLike = {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
  isFetching?: boolean;
};

type QueryStateProps = {
  query: QueryLike;
  /** What failed to load, e.g. "institutes". */
  label: string;
  /** Skeleton height while loading. */
  loadingClassName?: string;
  className?: string;
  children: React.ReactNode;
};

/**
 * Loading skeleton, inline error with Retry, or the content. Failed reads never
 * toast (docs/adr/0006 §Toasts): the block sits where the data would be.
 */
export function QueryState({
  query,
  label,
  loadingClassName = "h-40",
  className,
  children,
}: QueryStateProps) {
  if (query.isPending) {
    return (
      <Skeleton
        aria-label={`Loading ${label}`}
        className={cn("w-full rounded-xl", loadingClassName, className)}
      />
    );
  }
  if (query.isError) {
    return (
      <div
        role="alert"
        className={cn(
          "bg-card text-card-foreground flex flex-col items-center gap-3 rounded-xl border p-6 text-center",
          className
        )}
      >
        <IconAlertTriangle className="text-destructive size-6" aria-hidden />
        <div>
          <p className="font-medium">Couldn’t load {label}</p>
          <p className="text-muted-foreground mt-1 text-sm">
            {errorMessage(query.error)}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          <IconRefresh />
          Retry
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}
