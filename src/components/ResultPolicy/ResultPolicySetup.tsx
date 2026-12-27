import { errorMessage } from "@/api/errors";
import {
  resultPolicyKeys,
  usePolicyOverview,
  usePolicyPresets,
} from "@/api/hooks/useResultPolicy";
import { isApiError } from "@/api/services/identityService";
import {
  copyPolicy,
  deleteClassPolicy,
  getClassPolicy,
  saveClassPolicy,
  saveDefaultPolicy,
  type PolicyClass,
  type PolicyDocument,
  type PolicyOverview,
  type PolicyOverride,
  type PolicySection,
} from "@/api/services/resultPolicyService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import Select from "@/components/common/Select";
import { SelectContent } from "@/components/common/Select/SelectContent";
import { SelectItem } from "@/components/common/Select/SelectItem";
import { SelectTrigger } from "@/components/common/Select/SelectTrigger";
import { SelectValue } from "@/components/common/Select/SelectValue";
import { DialogShell } from "@/components/DialogShell";
import { QueryState } from "@/components/QueryState";
import { StatusBadge } from "@/components/StatusBadge";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { IconCopy, IconEye, IconPencil, IconTrash } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { ClassPolicySheet } from "./ClassPolicySheet";
import { PolicyEditorSheet } from "./PolicyEditorSheet";
import { PolicySummary } from "./PolicySummary";
import { FinalResultTab } from "@/pages/Results/ResultsHubPage/FinalResultTab";

type Editor =
  | {
      session: number;
      open: boolean;
      kind: "default";
      initial: PolicyDocument;
      presetId?: string;
    }
  | {
      session: number;
      open: boolean;
      kind: "class";
      level: PolicyClass;
      initial: PolicyDocument;
      own: PolicySection[];
    };

type Dialog =
  | { kind: "presets" }
  | { kind: "copy" }
  | { kind: "remove"; level: PolicyClass }
  | { kind: "view"; level: PolicyClass }
  | null;

/**
 * Result policy settings (spec result-policy, #69): the institute default
 * per academic year, class overrides, presets and copy. Shared by the Admin
 * page and the Owner console (`instituteId`).
 */
export function ResultPolicySetup({ instituteId }: { instituteId?: string }) {
  const { t } = useTranslation("resultPolicy");
  const [yearId, setYearId] = useState<string | undefined>();
  const query = usePolicyOverview(instituteId, yearId);

  return (
    <QueryState
      query={query}
      label={t("page.loadLabel")}
      loadingClassName="h-64"
    >
      {query.data &&
        (query.data.year ? (
          <Setup
            data={query.data}
            instituteId={instituteId}
            onYear={setYearId}
          />
        ) : (
          <p className="text-muted-foreground text-sm">{t("noYear")}</p>
        ))}
    </QueryState>
  );
}

function Setup({
  data,
  instituteId,
  onYear,
}: {
  data: PolicyOverview;
  instituteId?: string;
  onYear: (id: string) => void;
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  const queryClient = useQueryClient();
  const year = data.year!;
  const [editor, setEditor] = useState<Editor | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const exams = data.choices.exams;
  const levelName = (l: { name: string; name_bn: string | null }) =>
    (bn && l.name_bn) || l.name;
  const session = (editor?.session ?? 0) + 1;

  const store = (out: PolicyOverview) => {
    queryClient.setQueryData(
      resultPolicyKeys.overview(instituteId, year.id),
      out
    );
    onYear(year.id);
  };
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: resultPolicyKeys.all });
    await queryClient.invalidateQueries({ queryKey: ["final-cards", year.id] });
    await queryClient.invalidateQueries({ queryKey: ["final-sheet", year.id] });
  };

  const openDefault = (initial: PolicyDocument, presetId?: string) =>
    setEditor({ session, open: true, kind: "default", initial, presetId });

  const openClass = async (level: PolicyClass) => {
    try {
      const view = await getClassPolicy(year.id, level.id, instituteId);
      setEditor({
        session,
        open: true,
        kind: "class",
        level,
        initial: view.effective,
        own: Object.keys(view.override ?? {}) as PolicySection[],
      });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const copy = async () => {
    if (!data.copy_from) return;
    setBusy(true);
    try {
      store(await copyPolicy(year.id, data.copy_from.id, instituteId));
      await refresh();
      toast.success(t("copy.done", { source: data.copy_from.name }));
      setDialog(null);
    } catch (err) {
      const exams = isApiError(err) ? err.details.exams : undefined;
      toast.error(
        Array.isArray(exams)
          ? t("copy.needsExams", { target: year.name, exams: exams.join(", ") })
          : errorMessage(err)
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async (level: PolicyClass) => {
    setBusy(true);
    try {
      await deleteClassPolicy(year.id, level.id, instituteId);
      await refresh();
      toast.success(t("classes.removed", { name: levelName(level) }));
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1.5">
          <span className="text-sm font-semibold">{t("year.label")}</span>
          <Select value={year.id} onValueChange={onYear}>
            <SelectTrigger className="h-10 w-56" aria-label={t("year.label")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {data.years.map((y) => (
                <SelectItem key={y.id} value={y.id}>
                  {y.is_current ? t("year.current", { name: y.name }) : y.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {data.editable && data.copy_from && (
          <Button variant="outline" onClick={() => setDialog({ kind: "copy" })}>
            <IconCopy className="size-4" />
            {t("copy.button", { year: data.copy_from.name })}
          </Button>
        )}
      </div>

      {!data.editable && (
        <p
          className={cn(
            "rounded-lg px-4 py-3 text-sm",
            toneSurfaceClass.neutral
          )}
        >
          {t("readOnly")}
        </p>
      )}

      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1">
            <CardTitle>{t("default.title")}</CardTitle>
            <CardDescription>
              {t("default.description")}
              {data.default?.source_preset && (
                <>
                  {" "}
                  {t("default.fromPreset", {
                    name: bn
                      ? data.default.source_preset.name_bn
                      : data.default.source_preset.name_en,
                  })}
                </>
              )}
            </CardDescription>
          </div>
          {data.editable && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => setDialog({ kind: "presets" })}
              >
                {t("default.choosePreset")}
              </Button>
              <Button
                onClick={() =>
                  openDefault(data.default?.document ?? data.platform_default)
                }
              >
                <IconPencil className="size-4" />
                {data.default ? t("default.edit") : t("default.setUp")}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="grid gap-3">
          {!data.default && (
            <p className="text-muted-foreground text-sm">
              {t("default.notSet")}
            </p>
          )}
          <PolicySummary
            document={data.default?.document ?? data.platform_default}
            exams={exams}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("classes.title")}</CardTitle>
          <CardDescription>{t("classes.description")}</CardDescription>
        </CardHeader>
        <CardContent>
          {data.classes.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("classes.empty")}
            </p>
          ) : (
            <ul className="divide-border grid divide-y">
              {data.classes.map((level) => {
                const own = level.override_sections.length > 0;
                return (
                  <li
                    key={level.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3"
                  >
                    <div className="grid min-w-0 flex-1 gap-1">
                      <span className="font-semibold">{levelName(level)}</span>
                      <span className="flex flex-wrap items-center gap-2">
                        <StatusBadge tone={own ? "purple" : "brand"}>
                          {own
                            ? t("classes.ownPolicy")
                            : t("classes.usesDefault")}
                        </StatusBadge>
                        {own && (
                          <span className="text-muted-foreground text-xs">
                            {t("classes.ownSections", {
                              sections: level.override_sections
                                .map((s) => t(`sections.${s}`))
                                .join(", "),
                            })}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDialog({ kind: "view", level })}
                      >
                        <IconEye className="size-4" />
                        {t("classes.view")}
                      </Button>
                      {data.editable && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void openClass(level)}
                        >
                          <IconPencil className="size-4" />
                          {own ? t("classes.edit") : t("classes.add")}
                        </Button>
                      )}
                      {data.editable && own && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDialog({ kind: "remove", level })}
                        >
                          <IconTrash className="size-4" />
                          {t("classes.remove")}
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      {!instituteId && <Card><CardHeader><CardTitle>Verify calculated results</CardTitle><CardDescription>Review how this year&apos;s saved policy affects each class before publishing. Results appear when the exams used by the policy are published.</CardDescription></CardHeader><CardContent><FinalResultTab yearId={year.id} preview /></CardContent></Card>}

      {editor && (
        <PolicyEditorSheet
          key={editor.session}
          open={editor.open}
          onOpenChange={(open) => setEditor({ ...editor, open })}
          yearName={year.name}
          className_={
            editor.kind === "class" ? levelName(editor.level) : undefined
          }
          initial={editor.initial}
          ownSections={editor.kind === "class" ? editor.own : undefined}
          exams={
            editor.kind === "class"
              ? exams.filter((e) => e.class_level_ids.includes(editor.level.id))
              : exams
          }
          subjects={
            editor.kind === "class"
              ? data.choices.subjects.filter((s) =>
                  s.class_level_ids.includes(editor.level.id)
                )
              : data.choices.subjects
          }
          onSave={async (document) => {
            if (editor.kind === "default") {
              store(
                await saveDefaultPolicy(
                  year.id,
                  {
                    document: document as PolicyDocument,
                    ...(editor.presetId ? { preset_id: editor.presetId } : {}),
                  },
                  instituteId
                )
              );
            } else {
              await saveClassPolicy(
                year.id,
                editor.level.id,
                document as PolicyOverride,
                instituteId
              );
            }
            await refresh();
          }}
        />
      )}

      {dialog?.kind === "presets" && (
        <PresetsDialog
          instituteId={instituteId}
          onClose={() => setDialog(null)}
          onPick={(document, presetId) => {
            setDialog(null);
            openDefault(document, presetId);
          }}
        />
      )}

      {dialog?.kind === "copy" && data.copy_from && (
        <DialogShell
          open
          onOpenChange={(open) => !open && setDialog(null)}
          title={t("copy.title", { source: data.copy_from.name })}
          description={t("copy.body", {
            source: data.copy_from.name,
            target: year.name,
          })}
          icon={IconCopy}
          footer={
            <>
              <Button variant="outline" onClick={() => setDialog(null)}>
                {t("editor.cancel")}
              </Button>
              <Button disabled={busy} onClick={() => void copy()}>
                {t("copy.confirm")}
              </Button>
            </>
          }
        />
      )}

      {dialog?.kind === "remove" && (
        <DialogShell
          open
          onOpenChange={(open) => !open && setDialog(null)}
          title={t("classes.removeTitle", { name: levelName(dialog.level) })}
          description={t("classes.removeBody", {
            name: levelName(dialog.level),
          })}
          icon={IconTrash}
          iconTone="danger"
          footer={
            <>
              <Button variant="outline" onClick={() => setDialog(null)}>
                {t("editor.cancel")}
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => void remove(dialog.level)}
              >
                {t("classes.remove")}
              </Button>
            </>
          }
        />
      )}

      {dialog?.kind === "view" && (
        <ClassPolicySheet
          open
          onOpenChange={(open) => !open && setDialog(null)}
          instituteId={instituteId}
          yearId={year.id}
          yearName={year.name}
          classId={dialog.level.id}
          className_={levelName(dialog.level)}
          exams={exams}
        />
      )}
    </div>
  );
}

function PresetsDialog({
  instituteId,
  onClose,
  onPick,
}: {
  instituteId?: string;
  onClose: () => void;
  onPick: (document: PolicyDocument, presetId: string) => void;
}) {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  const query = usePolicyPresets(instituteId);
  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("presets.title")}
      description={t("presets.description")}
      size="lg"
      footer={
        <Button variant="outline" onClick={onClose}>
          {t("editor.cancel")}
        </Button>
      }
    >
      <QueryState
        query={query}
        label={t("page.loadLabel")}
        loadingClassName="h-40"
      >
        {query.data &&
          (query.data.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("presets.none")}</p>
          ) : (
            <ul className="grid gap-3">
              {query.data.items.map((p) => (
                <li key={p.id} className="grid gap-2 rounded-lg border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {bn ? p.name_bn : p.name_en}
                    </span>
                    <Button size="sm" onClick={() => onPick(p.document, p.id)}>
                      {t("presets.use")}
                    </Button>
                  </div>
                  <PolicySummary document={p.document} exams={[]} />
                </li>
              ))}
            </ul>
          ))}
      </QueryState>
    </DialogShell>
  );
}
