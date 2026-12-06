type AuthHeaderProps = {
  title: string;
  description?: React.ReactNode;
};

/** Title block above every sign-in / sign-up step. */
export function AuthHeader({ title, description }: AuthHeaderProps) {
  return (
    <div className="mb-8 flex flex-col gap-2">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {title}
      </h1>
      {description && (
        <p className="text-muted-foreground text-sm">{description}</p>
      )}
    </div>
  );
}
