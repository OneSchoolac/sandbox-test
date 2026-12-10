import { zodResolver } from "@hookform/resolvers/zod";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { Controller, FormProvider, useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { reportError } from "@/api/errors";
import {
  useDeleteTemplate,
  useSaveTemplateItems,
  useTemplate,
  useTemplateStatus,
} from "@/api/hooks/useHolidayTemplates";
import type { HolidayTemplate } from "@/api/services/holidayTemplateService";
import type { EntryKind } from "@/api/services/calendarService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import Checkbox from "@/components/common/Checkbox";
import { Input } from "@/components/common/Input";
import { DateInput } from "@/components/FormFields/FormDateField";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/pages/Academic/shared/ConfirmDialog";
import { kindMeta } from "@/pages/Academic/shared/calendar/utils";
import { useDialogState } from "@/pages/Academic/shared/useDialogState";
import { TemplateDialog } from "../HolidayTemplatesPage/components/TemplateDialog";
import { levelLabel } from "../shared";

const route = getRouteApi("/holiday-templates/$templateId");

/** Kinds a national list uses; make-up days are a school's own decision. */
const KINDS = (["holiday", "vacation", "closure", "short_day", "staff_day", "event", "deadline"] as EntryKind[]).map(
  (value) => ({ value, label: kindMeta[value].label })
);

const itemsSchema = z.object({
  items: z.array(
    z
      .object({
        kind: z.string().min(1),
        title: z.string().trim().min(1, "Name it").max(120),
        title_bn: z.string().max(120),
        starts_on: z.string().min(1, "Pick a date"),
        ends_on: z.string().min(1, "Pick a date"),
        is_tentative: z.boolean(),
      })
      .refine((i) => i.starts_on <= i.ends_on, { path: ["ends_on"], message: "Ends before it starts" })
  ),
});
type ItemsValues = z.infer<typeof itemsSchema>;

const toValues = (t: HolidayTemplate): ItemsValues => ({
  items: (t.items ?? []).map((i) => ({
    kind: i.kind,
    title: i.title,
    title_bn: i.title_bn ?? "",
    starts_on: i.starts_on,
    ends_on: i.ends_on,
    is_tentative: i.is_tentative,
  })),
});

type Dialog = { kind: "edit" } | { kind: "delete" } | { kind: "unpublish" };

/** One national holiday list: details, dates, publish (Owner, D1). */
export default function HolidayTemplatePage() {
  const { templateId } = route.useParams();
  const template = useTemplate(templateId);
  return (
    <Page>
      <QueryState query={template} label="the holiday list" loadingClassName="h-96">
        {template.data && <Editor key={template.data.updated_at} template={template.data} />}
      </QueryState>
    </Page>
  );
}

function Editor({ template }: { template: HolidayTemplate }) {
  const navigate = useNavigate();
  const dialogs = useDialogState<Dialog>();
  const form = useForm<ItemsValues>({ resolver: zodResolver(itemsSchema), defaultValues: toValues(template) });
  const rows = useFieldArray({ control: form.control, name: "items" });
  const save = useSaveTemplateItems(template.id, {
    onSuccess: (saved) => form.reset(toValues(saved)),
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });
  const status = useTemplateStatus(template.id);
  const remove = useDeleteTemplate({ onSuccess: () => navigate({ to: "/holiday-templates" }) });
  const published = template.status === "published";
  const dirty = form.formState.isDirty;

  const submit = form.handleSubmit((v) =>
    save.mutate(
      v.items.map((i) => ({
        kind: i.kind as EntryKind,
        title: i.title.trim(),
        title_bn: i.title_bn.trim() || null,
        starts_on: i.starts_on,
        ends_on: i.ends_on,
        is_tentative: i.is_tentative,
      }))
    )
  );

  return (
    <>
      <nav className="text-muted-foreground text-sm" aria-label="Breadcrumb">
        <Link to="/holiday-templates" className="hover:underline">
          Holiday lists
        </Link>
        {" › "}
        <span className="text-foreground font-medium">{template.name}</span>
      </nav>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {template.name}
            <StatusBadge tone={published ? "success" : "neutral"}>{published ? "Published" : "Draft"}</StatusBadge>
          </span>
        }
        description={`${template.year} · ${levelLabel(template.level)}${template.reference ? ` · Ref ${template.reference}` : ""} · used by ${template.schools ?? 0} schools`}
        actions={
          <>
            <Button variant="outline" size="lg" onClick={() => dialogs.openDialog({ kind: "edit" })}>
              <IconPencil />
              Details
            </Button>
            {published ? (
              <Button variant="outline" size="lg" onClick={() => dialogs.openDialog({ kind: "unpublish" })}>
                Unpublish
              </Button>
            ) : (
              <>
                <Button variant="ghost" size="lg" onClick={() => dialogs.openDialog({ kind: "delete" })}>
                  <IconTrash />
                  Delete
                </Button>
                <Button
                  size="lg"
                  disabled={dirty || !template.item_count || status.isPending}
                  title={dirty ? "Save the dates first" : undefined}
                  onClick={() => status.mutate(true)}
                >
                  Publish to schools
                </Button>
              </>
            )}
          </>
        }
      />
      {published && (
        <p className="text-muted-foreground -mt-2 text-sm">
          Schools see this list now. Changes here reach only schools that import after the change; dates
          already imported stay as the school has them.
        </p>
      )}

      <Card className="gap-0 p-0">
        <FormProvider {...form}>
          <form onSubmit={submit}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead className="text-muted-foreground border-b text-left text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-2 py-3 font-medium">Title</th>
                    <th className="px-2 py-3 font-medium">Title in Bangla</th>
                    <th className="px-2 py-3 font-medium">From</th>
                    <th className="px-2 py-3 font-medium">To</th>
                    <th className="px-2 py-3 font-medium">Tentative</th>
                    <th className="px-4 py-3">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.fields.map((field, index) => {
                    const err = form.formState.errors.items?.[index];
                    return (
                      <tr key={field.id} className="align-top">
                        <td className="px-4 py-2">
                          <Controller
                            control={form.control}
                            name={`items.${index}.kind`}
                            render={({ field: f }) => (
                              <Select value={f.value} onValueChange={f.onChange}>
                                <SelectTrigger className="w-36" aria-label={`Type, row ${index + 1}`}>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {KINDS.map((k) => (
                                    <SelectItem key={k.value} value={k.value}>
                                      {k.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <Input aria-label={`Title, row ${index + 1}`} {...form.register(`items.${index}.title`)} />
                          {err?.title && <p className="text-destructive mt-1 text-xs">{err.title.message}</p>}
                        </td>
                        <td className="px-2 py-2">
                          <Input
                            lang="bn"
                            aria-label={`Title in Bangla, row ${index + 1}`}
                            {...form.register(`items.${index}.title_bn`)}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <Controller
                            control={form.control}
                            name={`items.${index}.starts_on`}
                            render={({ field: f }) => (
                              <DateInput
                                aria-label={`From, row ${index + 1}`}
                                value={f.value ?? ""}
                                onChange={f.onChange}
                                onBlur={f.onBlur}
                                ref={f.ref}
                                className="h-9 min-w-36"
                              />
                            )}
                          />
                        </td>
                        <td className="px-2 py-2">
                          <Controller
                            control={form.control}
                            name={`items.${index}.ends_on`}
                            render={({ field: f }) => (
                              <DateInput
                                aria-label={`To, row ${index + 1}`}
                                value={f.value ?? ""}
                                onChange={f.onChange}
                                onBlur={f.onBlur}
                                ref={f.ref}
                                className="h-9 min-w-36"
                              />
                            )}
                          />
                          {err?.ends_on && <p className="text-destructive mt-1 text-xs">{err.ends_on.message}</p>}
                        </td>
                        <td className="px-2 py-2">
                          <Controller
                            control={form.control}
                            name={`items.${index}.is_tentative`}
                            render={({ field: f }) => (
                              <Checkbox
                                className="mt-2.5"
                                aria-label={`Tentative, row ${index + 1}`}
                                checked={f.value}
                                onCheckedChange={(on) => f.onChange(on === true)}
                              />
                            )}
                          />
                        </td>
                        <td className="px-4 py-2 text-right">
                          <Button type="button" variant="ghost" size="icon" onClick={() => rows.remove(index)}>
                            <IconTrash />
                            <span className="sr-only">Remove row {index + 1}</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {rows.fields.length === 0 && (
              <p className="text-muted-foreground p-8 text-center text-sm">No dates yet.</p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  rows.append({
                    kind: "holiday",
                    title: "",
                    title_bn: "",
                    starts_on: `${template.year}-01-01`,
                    ends_on: `${template.year}-01-01`,
                    is_tentative: false,
                  })
                }
              >
                <IconPlus />
                Add date
              </Button>
              <div className="flex items-center gap-3">
                {dirty && <span className="text-muted-foreground text-sm">Unsaved changes</span>}
                <Button type="submit" disabled={!dirty || save.isPending}>
                  {save.isPending ? "Saving…" : "Save dates"}
                </Button>
              </div>
            </div>
          </form>
        </FormProvider>
      </Card>

      {dialogs.dialog?.kind === "edit" && (
        <TemplateDialog key={dialogs.session} template={template} {...dialogs.shared} />
      )}
      {dialogs.dialog?.kind === "delete" && (
        <ConfirmDialog
          {...dialogs.shared}
          title={`Delete ${template.name}?`}
          description="The draft list and its dates are removed. This can't be undone."
          confirmLabel="Delete list"
          onConfirm={() => remove.mutate(template.id)}
        />
      )}
      {dialogs.dialog?.kind === "unpublish" && (
        <ConfirmDialog
          {...dialogs.shared}
          title={`Unpublish ${template.name}?`}
          description="Schools stop seeing it for import. Dates they already imported stay in their calendars."
          confirmLabel="Unpublish"
          onConfirm={() => status.mutate(false)}
        />
      )}
    </>
  );
}
