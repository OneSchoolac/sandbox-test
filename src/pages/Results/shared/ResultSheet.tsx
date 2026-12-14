import type {
  Tabulation,
  TabulationRow,
} from "@/api/services/assessmentsService";
import Button from "@/components/common/Button";
import { FilterSelect } from "@/components/FilterSelect";
import { FilterTabs } from "@/components/FilterTabs";
import { QueryState } from "@/components/QueryState";
import { SearchInput } from "@/components/SearchInput";
import { IconPrinter } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import {
  ReportCardDialog,
  ReportCardsPrint,
} from "../ResultsHubPage/components/ReportCards";
import { ResultAnalysis } from "../ResultsHubPage/components/ResultAnalysis";
import { TabulationTable } from "../ResultsHubPage/components/TabulationTable";
import {
  filterRows,
  outcomeCounts,
  type HubTab,
  type OutcomeFilter,
} from "../ResultsHubPage/utils";

type QueryLike = {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
  data?: Tabulation;
};

type Props = {
  query: QueryLike;
  tab: HubTab;
  onTab: (tab: HubTab) => void;
  /** Admins see the check log; class teachers don't. */
  checks?: React.ReactNode;
  /** Whole-class sheets can be narrowed to one section. */
  section?: { value: string; onChange: (value: string) => void };
  context: { exam: string; className: string; school?: string };
};

/**
 * The working area under a class or section: marks sheet, analysis and (for
 * admins) the check log, with search, an outcome filter that doubles as the
 * pass/fail count, report cards on click and a print-all button that says how
 * many cards it will print.
 */
export function ResultSheet({
  query,
  tab,
  onTab,
  checks,
  section,
  context,
}: Props) {
  const sheet = query.data;
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState<OutcomeFilter>("all");
  const [student, setStudent] = useState<TabulationRow | null>(null);
  const [printing, setPrinting] = useState(false);
  const all = useMemo(() => sheet?.items ?? [], [sheet?.items]);
  const counts = useMemo(() => outcomeCounts(all), [all]);
  const rows = useMemo(
    () => filterRows(all, search, tab === "sheet" ? outcome : "all"),
    [all, search, outcome, tab]
  );
  const sectionName = sheet?.sections.find(
    (item) => item.id === section?.value
  )?.name;

  const printAll = () => {
    setPrinting(true);
    // Print once the cards are on the page, then take them off again.
    requestAnimationFrame(() => {
      window.print();
      setPrinting(false);
    });
  };

  const tabs: { value: HubTab; label: string }[] = [
    { value: "sheet", label: "Marks sheet" },
    { value: "analysis", label: "Analysis" },
    ...(checks ? [{ value: "checks" as const, label: "Who checked" }] : []),
  ];

  return (
    <>
      <div className="flex flex-col gap-3 border-b px-4 py-4 sm:px-6 lg:flex-row lg:items-center">
        <FilterTabs value={tab} onValueChange={onTab} items={tabs} />
        {tab !== "checks" && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:ml-auto">
            {section && (sheet?.sections.length ?? 0) > 1 && (
              <FilterSelect
                label="Section"
                value={section.value || "all"}
                onValueChange={(value) =>
                  section.onChange(value === "all" ? "" : value)
                }
                options={[
                  { value: "all", label: "All sections", short: "All" },
                  ...(sheet?.sections ?? []).map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
              />
            )}
            <SearchInput
              className="min-w-0 sm:w-60"
              placeholder="Name, student ID or roll"
              aria-label="Find a student"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <Button
              variant="outline"
              disabled={!sheet || rows.length === 0}
              onClick={printAll}
            >
              <IconPrinter />
              Print {rows.length} report card{rows.length === 1 ? "" : "s"}
              {sectionName ? ` · ${sectionName}` : ""}
            </Button>
          </div>
        )}
      </div>
      {tab === "checks" ? (
        checks
      ) : (
        <QueryState
          query={query}
          label="marks sheet"
          loadingClassName="m-6 h-64"
        >
          {sheet && tab === "sheet" && all.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 px-4 pt-4 sm:px-6">
              <FilterTabs
                value={outcome}
                onValueChange={setOutcome}
                items={[
                  { value: "all", label: "Everyone", count: counts.all },
                  { value: "pass", label: "Passed", count: counts.pass },
                  { value: "fail", label: "Failed", count: counts.fail },
                  ...(counts.pending
                    ? [
                        {
                          value: "pending" as const,
                          label: "Incomplete",
                          count: counts.pending,
                        },
                      ]
                    : []),
                ]}
              />
              <p className="text-muted-foreground text-sm">
                Click a student to see and print their report card.
              </p>
            </div>
          )}
          {sheet && rows.length === 0 && (
            <p className="text-muted-foreground p-8 text-center text-sm">
              {search || outcome !== "all"
                ? "No students match."
                : "No students sit this exam in this class."}
            </p>
          )}
          {sheet &&
            rows.length > 0 &&
            (tab === "sheet" ? (
              <div className="mt-4 max-h-[70vh] overflow-auto border-t">
                <TabulationTable
                  sheet={sheet}
                  rows={rows}
                  onOpenStudent={setStudent}
                />
              </div>
            ) : (
              <ResultAnalysis
                sheet={sheet}
                rows={rows}
                onOpenStudent={setStudent}
              />
            ))}
        </QueryState>
      )}
      {sheet && student && (
        <ReportCardDialog
          sheet={sheet}
          row={student}
          context={context}
          onClose={() => setStudent(null)}
        />
      )}
      {sheet && printing && (
        <ReportCardsPrint sheet={sheet} rows={rows} context={context} />
      )}
    </>
  );
}
