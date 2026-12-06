import { platformKeys } from "@/api/hooks/usePlatform";
import { queryClient } from "@/api/queryClient";
import type {
  ApiFormSummary,
  ApiPayment,
  InstitutesPage,
  Page,
} from "@/api/services/platformService";
import { getSubjectsSnapshot } from "@/pages/Subjects/SubjectsPage/store";
import type { ConsoleSearchResult } from "./type";

// Owner topbar (Figma 01.01 search, 01.02 notifications).
// Search reads whatever the Owner pages have already loaded into the React Query
// cache; a server-side search endpoint is out of scope for now (docs/adr/0001).

const MAX_RESULTS = 6;

const initialsOf = (name: string) =>
  name
    .replace(/^(Md\.|Dr\.)\s+/, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");

/** Every cached query under `prefix`, flattened. */
function cached<T>(prefix: readonly unknown[]): T[] {
  return queryClient
    .getQueriesData<T>({ queryKey: prefix })
    .map(([, data]) => data)
    .filter((data): data is T => data !== undefined);
}

function buildIndex(): ConsoleSearchResult[] {
  const results: ConsoleSearchResult[] = [];
  const seen = new Set<string>();
  const push = (item: ConsoleSearchResult) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    results.push(item);
  };

  for (const page of cached<InstitutesPage>([...platformKeys.institutes, "list"])) {
    for (const institute of page.items) {
      push({
        id: `institute-${institute.id}`,
        title: institute.name,
        subtitle: [institute.eiin && `EIIN ${institute.eiin}`, institute.district]
          .filter(Boolean)
          .join(" · "),
        kind: "Institute",
        initials: initialsOf(institute.name),
        tone: "brand",
        href: `/institutes/${institute.id}`,
      });
    }
  }
  for (const page of cached<Page<ApiPayment>>([...platformKeys.payments, "list"])) {
    for (const payment of page.items) {
      if (!payment.invoice) continue;
      push({
        id: `invoice-${payment.invoice}`,
        title: payment.invoice,
        subtitle: payment.institute,
        kind: "Invoice",
        initials: "IN",
        tone: "neutral",
        href: "/payments",
      });
    }
  }
  for (const list of cached<{ items: ApiFormSummary[] }>(platformKeys.forms)) {
    if (!Array.isArray(list?.items)) continue;
    for (const form of list.items) {
      if (form.status === "archived") continue;
      push({
        id: `form-${form.id}`,
        title: form.name,
        subtitle: `${form.fields_count} fields`,
        kind: "Form",
        initials: "AF",
        tone: "purple",
        href: "/admission-forms",
      });
    }
  }
  for (const subject of getSubjectsSnapshot()) {
    push({
      id: `subject-${subject.code}`,
      title: subject.name,
      subtitle: `Code ${subject.code}`,
      kind: "Subject",
      initials: subject.code.slice(0, 2),
      tone: "teal",
      href: "/subjects",
    });
  }
  return results;
}

/** Institutes, users, invoices, forms and subjects whose name or detail matches. */
export function searchOwnerConsole(query: string): ConsoleSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return buildIndex()
    .filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    )
    .slice(0, MAX_RESULTS);
}
