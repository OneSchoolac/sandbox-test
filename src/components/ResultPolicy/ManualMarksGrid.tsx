import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  getManualChoices,
  getManualGrid,
  saveManualGrid,
} from "@/api/services/finalResultService";
import type { ManualGridChoice } from "@/api/services/finalResultService";
import Button from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { useTranslation } from "react-i18next";

/** One mark per student, with the roster and limits supplied by the API. */
export function ManualMarksGrid({ yearId }: { yearId: string }) {
  const { t } = useTranslation("resultPolicy");
  const cache = useQueryClient();
  const choices = useQuery({
    queryKey: ["manual-choices", yearId],
    queryFn: () => getManualChoices(yearId),
  });
  const [selected, setSelected] = useState<ManualGridChoice | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const grid = useQuery({
    queryKey: ["manual-grid", yearId, selected],
    queryFn: () => getManualGrid(yearId, selected!),
    enabled: !!selected,
  });
  useEffect(() => {
    if (grid.data)
      setDraft(
        Object.fromEntries(
          grid.data.items.map((item) => [
            item.student_id,
            item.marks == null ? "" : String(item.marks),
          ])
        )
      );
  }, [grid.data]);
  const save = useMutation({
    mutationFn: () =>
      saveManualGrid(
        yearId,
        selected!,
        (grid.data?.items ?? []).map((item) => ({
          student_id: item.student_id,
          marks:
            draft[item.student_id] === ""
              ? null
              : Number(draft[item.student_id]),
        }))
      ),
    onSuccess: () => {
      void cache.invalidateQueries({ queryKey: ["manual-grid", yearId] });
      void cache.invalidateQueries({ queryKey: ["final-cards", yearId] });
      void cache.invalidateQueries({ queryKey: ["final-sheet", yearId] });
      toast.success(t("manual.saved"));
    },
    onError: () => toast.error(t("manual.saveFailed")),
  });
  if (!choices.data?.items.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">{t("manual.title")}</h2>
      <select
        className="mt-3 w-full rounded-md border border-input bg-background p-2 text-sm"
        value={selected ? choices.data.items.indexOf(selected) : ""}
        onChange={(event) =>
          setSelected(choices.data.items[Number(event.target.value)] ?? null)
        }
      >
        <option value="">{t("manual.choose")}</option>
        {choices.data.items.map((choice, index) => (
          <option
            key={`${choice.section_id}:${choice.component_key}:${choice.subject_id}`}
            value={index}
          >
            {choice.section_name} · {choice.label}
            {choice.subject_name ? ` · ${choice.subject_name}` : ""}
          </option>
        ))}
      </select>
      {selected && grid.data && (
        <div className="mt-4 overflow-x-auto">
          <p className="text-sm text-muted-foreground">
            {t(selected.counted ? "manual.counted" : "manual.reportOnly")}
          </p>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr>
                <th className="p-2 text-left">{t("final.student")}</th>
                <th className="p-2 text-left">
                  {t("manual.mark", { max: selected.max_marks })}
                </th>
              </tr>
            </thead>
            <tbody>
              {grid.data.items.map((item) => (
                <tr key={item.student_id} className="border-t border-border">
                  <td className="p-2">
                    {item.roll_number}. {item.name}
                  </td>
                  <td className="p-2">
                    <Input
                      type="number"
                      min={0}
                      max={selected.max_marks}
                      className="w-24"
                      value={draft[item.student_id] ?? ""}
                      onChange={(event) =>
                        setDraft((old) => ({
                          ...old,
                          [item.student_id]: event.target.value,
                        }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button
            className="mt-3"
            disabled={
              save.isPending ||
              Object.values(draft).some(
                (value) =>
                  value !== "" &&
                  (!Number.isInteger(Number(value)) ||
                    Number(value) < 0 ||
                    Number(value) > selected.max_marks)
              )
            }
            onClick={() => save.mutate()}
          >
            {t("manual.save")}
          </Button>
        </div>
      )}
    </section>
  );
}
