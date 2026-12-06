import Button from "@/components/common/Button";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";

type DataTablePaginationProps = {
  /** 1-based current page. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Left-hand text, e.g. "Showing 1–8 of 136 institutes". */
  summary?: React.ReactNode;
  className?: string;
};

// 1 2 3 … 17 style list: first, last, and a window around the current page.
function getPageItems(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const start = Math.max(2, Math.min(page - 1, pageCount - 4));
  const end = Math.min(pageCount - 1, Math.max(page + 1, 4));
  const items: (number | "gap")[] = [1];

  if (start > 2) items.push("gap");
  for (let p = start; p <= end; p++) items.push(p);
  if (end < pageCount - 1) items.push("gap");
  items.push(pageCount);

  return items;
}

export function DataTablePagination({
  page,
  pageCount,
  onPageChange,
  summary,
  className,
}: DataTablePaginationProps) {
  const lastPage = Math.max(pageCount, 1);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t px-6 py-3.5 sm:flex-row sm:items-center",
        className
      )}
    >
      <p className="text-muted-foreground flex-1 text-sm">{summary}</p>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <Button
          variant="outline"
          className="mr-1"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
          Previous
        </Button>
        <div className="hidden items-center gap-1 sm:flex">
          {getPageItems(page, lastPage).map((item, index) =>
            item === "gap" ? (
              <span
                key={`gap-${index}`}
                className="text-muted-foreground flex size-9 items-center justify-center text-sm"
              >
                …
              </span>
            ) : (
              <Button
                key={item}
                variant={item === page ? "secondary" : "ghost"}
                size="icon"
                aria-current={item === page ? "page" : undefined}
                className={cn(
                  "font-semibold",
                  item !== page && "text-muted-foreground"
                )}
                onClick={() => onPageChange(item)}
              >
                {item}
              </Button>
            )
          )}
        </div>
        <Button
          variant="outline"
          className="ml-1"
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight />
        </Button>
      </nav>
    </div>
  );
}
