import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/coming-soon")({
  validateSearch: (search: Record<string, unknown>) => ({
    module: typeof search.module === "string" ? search.module : "This module",
  }),
  component: ComingSoonPage,
});

function ComingSoonPage() {
  const { module } = Route.useSearch();
  return <main className="flex flex-1 items-center justify-center p-6">
    <section className="bg-card w-full max-w-lg rounded-xl border p-8 text-center shadow-xs">
      <h1 className="text-2xl font-semibold">{module} is coming soon</h1>
      <p className="text-muted-foreground mt-2 text-sm">This section is not available yet.</p>
    </section>
  </main>;
}
