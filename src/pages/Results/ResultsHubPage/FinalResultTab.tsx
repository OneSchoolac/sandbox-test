import {
  getFinalCards,
  getFinalSheet,
  publishFinal,
} from "@/api/services/finalResultService";
import Button from "@/components/common/Button";
import { componentName } from "@/components/ResultPolicy/policyText";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { useAuth } from "@/hooks/useAuth";
import { toneTextClass } from "@/lib/tones";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

export function FinalResultTab({
  yearId,
  preview = false,
  initialLevelId = null,
}: {
  yearId: string;
  preview?: boolean;
  initialLevelId?: string | null;
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  const { can } = useAuth();
  const cache = useQueryClient();
  const cards = useQuery({
    queryKey: ["final-cards", yearId],
    queryFn: () => getFinalCards(yearId),
  });
  const [levelId, setLevelId] = useState<string | null>(initialLevelId);
  const [confirm, setConfirm] = useState(false);
  const selected =
    cards.data?.items.find((item) => item.class_level_id === levelId) ??
    cards.data?.items[0];
  const sheet = useQuery({
    queryKey: ["final-sheet", yearId, selected?.class_level_id],
    queryFn: () => getFinalSheet(yearId, selected!.class_level_id),
    enabled: !!selected,
  });
  const publish = useMutation({
    mutationFn: () => publishFinal(yearId, selected!.class_level_id),
    onSuccess: () => {
      setConfirm(false);
      void cache.invalidateQueries({ queryKey: ["final-cards", yearId] });
      void cache.invalidateQueries({ queryKey: ["final-sheet", yearId] });
      toast.success(t("final.published"));
    },
    onError: () => toast.error(t("final.publishFailed")),
  });
  // "Half-yearly 28.05 / 30": the component's own name and what it is out of.
  const componentLabel = (key: string, value: number) => {
    const component = sheet.data?.components.find((c) => c.key === key);
    if (!component) {
      const name = key === "attendance" ? t("sections.attendance") : key;
      return `${name} ${value}`;
    }
    const name = componentName(component, t, bn, []);
    const outOf =
      component.mode === "weight" ? component.weight : component.scale_to;
    return outOf ? `${name} ${value} / ${outOf}` : `${name} ${value}`;
  };
  return (
    <QueryState query={cards} label={t("final.title")} loadingClassName="h-64">
      <div className="grid gap-5">
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {cards.data?.items.map((card) => (
            <button
              key={card.class_level_id}
              type="button"
              onClick={() => setLevelId(card.class_level_id)}
              aria-pressed={card.class_level_id === selected?.class_level_id}
              className="rounded-xl border bg-card p-4 text-left aria-pressed:ring-2 aria-pressed:ring-ring"
            >
              <strong>{card.class_level_name}</strong>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(`final.status.${card.status}`)}
              </p>
              {card.missing.map((item) => (
                <p
                  key={item}
                  className={`mt-1 text-sm ${toneTextClass.warning}`}
                >
                  {item}
                </p>
              ))}
            </button>
          ))}
        </div>
        {preview && (
          <p className="text-sm text-muted-foreground">
            Calculated using the saved policy for this year. Choose a class to
            inspect each student’s components, grace marks, grade and position.
            Missing inputs are listed above. Published final results are fixed
            snapshots.
          </p>
        )}
        {selected && (
          <QueryState
            query={sheet}
            label={t("final.sheet")}
            loadingClassName="h-64"
          >
            {sheet.data && (
              <section className="rounded-xl border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {selected.class_level_name}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {t("final.summary", sheet.data.summary)}
                    </p>
                  </div>
                  {!preview &&
                    can("results:publish") &&
                    sheet.data.status === "ready" && (
                      <Button onClick={() => setConfirm(true)}>
                        {t("final.publish")}
                      </Button>
                    )}
                </div>
                {sheet.data.missing.length > 0 && (
                  <ul
                    className={`mt-4 list-inside list-disc text-sm ${toneTextClass.warning}`}
                  >
                    {sheet.data.missing.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="p-2">{t("final.student")}</th>
                        <th className="p-2">{t("final.subject")}</th>
                        <th className="p-2">{t("final.components")}</th>
                        <th className="p-2">{t("manual.reportOnly")}</th>
                        <th className="p-2">{t("final.mark")}</th>
                        <th className="p-2">{t("final.grade")}</th>
                        <th className="p-2">{t("final.position")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sheet.data.items.flatMap((student) =>
                        student.subjects.map((subject, index) => (
                          <tr
                            key={`${student.student_id}:${subject.key}`}
                            className="border-b align-top"
                          >
                            <td className="p-2">
                              {index === 0 && (
                                <>
                                  {student.name}
                                  {student.needs_approval && (
                                    <span
                                      className={`ml-2 ${toneTextClass.warning}`}
                                    >
                                      {t("final.approvalList")}
                                    </span>
                                  )}
                                  {student.attendance_percent != null && (
                                    <div className="text-xs text-muted-foreground">
                                      {t("final.attendance", {
                                        percent: student.attendance_percent,
                                        marks: student.attendance_marks ?? 0,
                                      })}
                                    </div>
                                  )}
                                </>
                              )}
                            </td>
                            <td className="p-2">{subject.name}</td>
                            <td className="p-2">
                              {Object.entries(subject.components).map(
                                ([key, value]) => (
                                  <span
                                    key={key}
                                    className="mr-2 whitespace-nowrap"
                                  >
                                    {componentLabel(key, value)}
                                  </span>
                                ),
                              )}
                            </td>
                            <td className="p-2">
                              {Object.entries({
                                ...(index === 0 ? student.report_only : {}),
                                ...subject.report_only,
                              }).map(([key, value]) => (
                                <span
                                  key={key}
                                  className="mr-2 whitespace-nowrap"
                                >
                                  {key}: {value ?? "—"}
                                </span>
                              ))}
                            </td>
                            <td className="p-2">
                              {subject.grace > 0 ? (
                                <span>
                                  {subject.raw_mark} + {subject.grace}{" "}
                                  {t("final.graceShort")} = {subject.final_mark}
                                  /{subject.full_marks}
                                </span>
                              ) : (
                                `${subject.final_mark}/${subject.full_marks}`
                              )}
                            </td>
                            <td className="p-2">{subject.grade}</td>
                            <td className="p-2">
                              {index === 0
                                ? (student.class_position ?? "—")
                                : ""}
                            </td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="mt-6 grid gap-5 lg:grid-cols-2">
                  <section>
                    <h3 className="font-semibold">{t("final.graceList")}</h3>
                    <ul className="mt-2 space-y-1 text-sm">
                      {sheet.data.items.flatMap((student) =>
                        student.subjects
                          .filter((subject) => subject.grace > 0)
                          .map((subject) => (
                            <li key={`${student.student_id}:${subject.key}`}>
                              {student.name} · {subject.name}:{" "}
                              {subject.raw_mark} + {subject.grace}{" "}
                              {t("final.graceShort")}
                            </li>
                          )),
                      )}
                    </ul>
                  </section>
                  <section>
                    <h3 className="font-semibold">{t("final.approvalList")}</h3>
                    <ul className="mt-2 space-y-1 text-sm">
                      {sheet.data.items
                        .filter((student) => student.needs_approval)
                        .map((student) => (
                          <li key={student.student_id}>
                            {student.name} ·{" "}
                            {student.reasons
                              ?.map((reason) =>
                                typeof reason === "string"
                                  ? reason
                                  : reason.code === "attendance_below_minimum"
                                    ? t("final.belowMinimum", {
                                        percent: reason.percent,
                                        minimum: reason.minimum_percent,
                                      })
                                    : reason.code,
                              )
                              .join(", ")}
                          </li>
                        ))}
                    </ul>
                  </section>
                </div>
              </section>
            )}
          </QueryState>
        )}
      </div>
      <DialogShell
        open={confirm}
        onOpenChange={setConfirm}
        title={t("final.confirmTitle")}
        description={t("final.confirmDescription")}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              {t("final.cancel")}
            </Button>
            <Button
              disabled={publish.isPending}
              onClick={() => publish.mutate()}
            >
              {t("final.publish")}
            </Button>
          </>
        }
      />
    </QueryState>
  );
}
