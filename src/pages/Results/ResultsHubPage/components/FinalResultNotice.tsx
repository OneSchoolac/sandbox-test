import { useClassPolicy } from "@/api/hooks/useResultPolicy";
import type { ExamClass, ExamDetail } from "@/api/services/assessmentsService";
import { getFinalCards } from "@/api/services/finalResultService";
import Button from "@/components/common/Button";
import { componentName } from "@/components/ResultPolicy/policyText";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/**
 * An exam sheet holds that exam's marks only. When the class's result policy
 * combines it with other marks, say so and lead to the final result.
 */
export function FinalResultNotice({
  exam,
  klass,
  onView,
}: {
  exam: ExamDetail;
  klass: ExamClass;
  onView: () => void;
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  const yearId = exam.academic_year_id;
  const policy = useClassPolicy(undefined, yearId, klass.class_level_id);
  const cards = useQuery({
    queryKey: ["final-cards", yearId],
    queryFn: () => getFinalCards(yearId),
  });
  const components = policy.data?.effective.components ?? [];
  const isThisExam = (c: (typeof components)[number]) =>
    c.kind === "exam" &&
    (c.exam_id ? c.exam_id === exam.id : c.exam_type === exam.exam_type);
  // This exam alone is the whole final result: nothing to point out.
  if (!components.some((c) => !isThisExam(c))) return null;
  const parts = components
    .filter((c) => !(c.kind === "manual" && !c.counted))
    .map((c) => {
      const name = componentName(c, t, bn, []);
      return c.mode === "weight" ? `${name} (${c.weight}%)` : name;
    })
    .join(" + ");
  const status = cards.data?.items.find(
    (card) => card.class_level_id === klass.class_level_id,
  )?.status;
  return (
    <div
      role="note"
      className={cn(
        "mt-4 flex flex-wrap items-center gap-3 rounded-xl p-4 text-sm",
        toneSurfaceClass.warning,
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {t("examNotice.title", { exam: exam.name })}
        </p>
        <p>
          {t("examNotice.body", { class: klass.class_level_name, parts })}{" "}
          {status && t(`examNotice.${status}`)}
        </p>
      </div>
      <Button variant="outline" onClick={onView}>
        {t("examNotice.view")}
      </Button>
    </div>
  );
}
