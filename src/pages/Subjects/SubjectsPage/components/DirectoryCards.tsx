import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { cn } from "@/lib/utils";
import { toneClass } from "@/lib/tones";
import { IconTrash } from "@tabler/icons-react";
import { levelBreakdownLabels } from "../data";
import { useSubjects } from "../store";
import type { SubjectLevel } from "../type";

export function DirectoryAtAGlanceCard() {
  const subjects = useSubjects();
  const inUse = subjects.filter((subject) => subject.usedBy > 0).length;

  return (
    <Card className="gap-4 py-6 shadow-xs">
      <CardHeader>
        <CardTitle className="text-base">Directory at a glance</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Subjects", value: subjects.length },
            { label: "In use", value: inUse },
          ].map((stat) => (
            <div key={stat.label} className="bg-muted/50 rounded-lg p-3.5">
              <p className="text-2xl font-bold tabular-nums">{stat.value}</p>
              <p className="text-muted-foreground text-xs">{stat.label}</p>
            </div>
          ))}
        </div>
        <dl className="flex flex-col gap-4 text-sm">
          {(Object.keys(levelBreakdownLabels) as SubjectLevel[]).map(
            (level) => (
              <div key={level} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">
                  {levelBreakdownLabels[level]}
                </dt>
                <dd className="font-semibold tabular-nums">
                  {subjects.filter((subject) => subject.level === level).length}
                </dd>
              </div>
            )
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

export function UnusedSubjectsCard({ onReview }: { onReview: () => void }) {
  const unused = useSubjects().filter((subject) => subject.usedBy === 0).length;

  return (
    <Card className="gap-3 py-6 shadow-xs">
      <CardHeader className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-md",
            toneClass.warning
          )}
        >
          <IconTrash className="size-4" />
        </span>
        <CardTitle className="text-base">Unused subjects</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          {unused === 0
            ? "Every subject is selected by at least one institute."
            : `${unused} subject${unused === 1 ? " isn’t" : "s aren’t"} selected by any institute. Removing them keeps admins’ subject lists short. A subject in use can’t be removed.`}
        </p>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          disabled={unused === 0}
          onClick={onReview}
        >
          Review unused
        </Button>
      </CardContent>
    </Card>
  );
}
