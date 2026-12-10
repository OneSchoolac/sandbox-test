import { IconDownload } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { reportError } from "@/api/errors";
import { useImportTemplate, useYearTemplates } from "@/api/hooks/useCalendar";
import type { YearTemplate } from "@/api/services/calendarService";
import type { ApiAcademicYear } from "@/api/services/schoolService";
import Checkbox from "@/components/common/Checkbox";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import RadioGroup from "@/components/common/RadioGroup";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { RadioField } from "@/components/RadioField";
import { StatusBadge } from "@/components/StatusBadge";
import { AmendmentFields } from "@/pages/Academic/shared/calendar/AmendmentFields";
import { levelLabel } from "@/pages/HolidayTemplates/shared";
import {
  emptyAmendment,
  formatRange,
  kindMeta,
  toAmendment,
  type AmendmentValues,
} from "@/pages/Academic/shared/calendar/utils";

type ImportTemplateDialogProps = {
  year: ApiAcademicYear;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Values = { amendment: AmendmentValues };

const canTake = (item: YearTemplate["items"][number]) => !item.imported && !item.outside_year;

/**
 * Add dates from a national holiday list the Owner published (D1). Imported
 * entries are the school's from then on; importing again adds only what's new.
 */
export function ImportTemplateDialog({ year, open, onOpenChange }: ImportTemplateDialogProps) {
  const templates = useYearTemplates(year.id, open);
  const all = templates.data?.items ?? [];
  const suggested = all.filter((t) => t.suggested);
  const [showOther, setShowOther] = useState(false);
  // Lists for other levels stay one click away (or show when none fits the school).
  const list = showOther || suggested.length === 0 ? all : suggested;
  const others = all.length - suggested.length;
  const [templateId, setTemplateId] = useState<string>();
  const template = list.find((t) => t.id === templateId) ?? list[0];
  const [unticked, setUnticked] = useState<Set<string>>(new Set());
  const published = year.status === "published";
  const form = useForm<Values>({ defaultValues: { amendment: emptyAmendment } });
  const run = useImportTemplate(year.id, {
    onSuccess: () => onOpenChange(false),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });
  const chosen = template?.items.filter((i) => canTake(i) && !unticked.has(i.id)) ?? [];

  const toggle = (id: string, on: boolean) =>
    setUnticked((prev) => {
      const next = new Set(prev);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });

  const submit = form.handleSubmit((values) => {
    if (!template) return;
    if (published && !values.amendment.reason) {
      form.setError("amendment.reason", { message: "Say why the published calendar changes" });
      return;
    }
    run.mutate({
      template_id: template.id,
      item_ids: chosen.map((i) => i.id),
      ...(published ? { amendment: toAmendment(values.amendment) } : {}),
    });
  });

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={IconDownload}
      title="Import a government list"
      description={`National holidays the platform publishes, added to ${year.name} as government dates. You can edit them afterwards.`}
      footer={
        <>
          <Button variant="outline" size="lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="lg" disabled={!chosen.length || run.isPending} onClick={submit}>
            {run.isPending ? "Importing…" : `Import ${chosen.length} dates`}
          </Button>
        </>
      }
    >
      <QueryState query={templates} label="holiday lists" loadingClassName="h-40">
        {all.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No list has been published for {year.name} yet. Add the dates by hand, or check again later.
          </p>
        ) : (
          <FormProvider {...form}>
            <div className="grid gap-5">
              {list.length > 1 && (
                <RadioGroup
                  value={template?.id}
                  onValueChange={(id) => {
                    setTemplateId(id);
                    setUnticked(new Set());
                  }}
                  className="grid gap-2"
                  aria-label="List"
                >
                  {list.map((t) => (
                    <RadioField
                      key={t.id}
                      value={t.id}
                      label={`${t.name} · ${t.items.length} dates${t.suggested ? "" : ` · ${levelLabel(t.level)}`}`}
                    />
                  ))}
                </RadioGroup>
              )}
              {suggested.length > 0 && others > 0 && (
                <Button
                  variant="link"
                  size="sm"
                  className="justify-self-start px-0"
                  onClick={() => {
                    if (showOther && !template?.suggested) {
                      setTemplateId(undefined);
                      setUnticked(new Set());
                    }
                    setShowOther(!showOther);
                  }}
                >
                  {showOther ? "Only lists for this school's level" : `Show lists for other levels (${others})`}
                </Button>
              )}
              {template && (
                <ul className="divide-y rounded-lg border text-sm" aria-label={template.name}>
                  {template.items.map((item) => {
                    const id = `tpl-${item.id}`;
                    const note = item.imported ? "Already added" : item.outside_year ? "Outside the year" : null;
                    return (
                      <li key={item.id} className="flex items-center gap-3 px-3 py-2">
                        <Checkbox
                          id={id}
                          disabled={!canTake(item)}
                          checked={canTake(item) && !unticked.has(item.id)}
                          onCheckedChange={(on) => toggle(item.id, on === true)}
                        />
                        <Label htmlFor={id} className="min-w-0 flex-1 font-normal">
                          <span className="font-medium">{item.title}</span>{" "}
                          <span className="text-muted-foreground tabular-nums">
                            {formatRange(item.starts_on, item.ends_on)}
                          </span>
                        </Label>
                        {item.is_tentative && <StatusBadge tone="neutral">Tentative</StatusBadge>}
                        {note ? (
                          <span className="text-muted-foreground text-xs">{note}</span>
                        ) : (
                          <StatusBadge tone={kindMeta[item.kind].tone}>{kindMeta[item.kind].label}</StatusBadge>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {published && chosen.length > 0 && (
                <AmendmentFields<Values> revision={(year.revision ?? 0) + 1} />
              )}
            </div>
          </FormProvider>
        )}
      </QueryState>
    </DialogShell>
  );
}
