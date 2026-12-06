type DataTableHeadingProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
};

/** Title block for a DataTable `toolbar` when the table is a titled section. */
export function DataTableHeading({
  title,
  description,
}: DataTableHeadingProps) {
  return (
    <div className="flex flex-1 flex-col gap-1">
      <h2 className="text-base font-semibold">{title}</h2>
      {description && (
        <p className="text-muted-foreground text-sm">{description}</p>
      )}
    </div>
  );
}

/** Plain footer line for tables that don't paginate ("Showing 13 of 148 subjects"). */
export function DataTableSummary({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground border-t px-6 py-3.5 text-sm">
      {children}
    </p>
  );
}
