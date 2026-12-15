import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { QueryState } from "@/components/QueryState";
import { useState } from "react";
import { useInsights } from "./useInsights";

/** Subjects shown before "See more", so the card stays level with its neighbours. */
const INITIAL_ROWS = 6;

export function ResultCard() {
  const query = useInsights();
  const result = query.data?.result;
  const [expanded, setExpanded] = useState(false);
  const subjects = result?.subjects ?? [];
  const visible = expanded ? subjects : subjects.slice(0, INITIAL_ROWS);
  const hidden = subjects.length - INITIAL_ROWS;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{result?.name ?? "Latest published results"}</CardTitle>
      </CardHeader>
      <CardContent>
        <QueryState query={query} label="results">
          {!result ? (
            <p className="text-muted-foreground">
              No results have been published.
            </p>
          ) : !subjects.length ? (
            <p className="text-muted-foreground">No recorded marks.</p>
          ) : (
            <>
              <p className="text-muted-foreground mb-4 text-sm">
                Pass rate per subject among entered marks. Absent and exempt
                entries are excluded.
              </p>
              <ul className="space-y-3">
                {visible.map((s) => (
                  <li key={s.name} className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">{s.name}</span>
                    <span className="text-muted-foreground shrink-0 tabular-nums">
                      {s.entered
                        ? `${Math.round((s.passed * 100) / s.entered)}% passed`
                        : "No entered marks"}
                      {s.absent ? ` · ${s.absent} absent` : ""}
                    </span>
                  </li>
                ))}
              </ul>
              {hidden > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-3 -ml-2"
                  aria-expanded={expanded}
                  onClick={() => setExpanded((value) => !value)}
                >
                  {expanded ? "Show fewer" : `See ${hidden} more subjects`}
                </Button>
              )}
            </>
          )}
        </QueryState>
      </CardContent>
    </Card>
  );
}
