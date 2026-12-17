import { errorMessage } from "@/api/errors";
import type {
  AttendanceRules,
  ClassRules,
  RuleFieldsInput,
  RuleVersion,
  RuleVersionInput,
} from "@/api/services/attendanceService";
import type {
  SectionPatch,
  SettingsSections,
} from "@/api/services/settingsService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import CardDescription from "@/components/common/Card/CardDescription";
import CardHeader from "@/components/common/Card/CardHeader";
import CardTitle from "@/components/common/Card/CardTitle";
import { DialogShell } from "@/components/DialogShell";
import { StatusBadge } from "@/components/StatusBadge";
import { toneSurfaceClass } from "@/lib/tones";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconChevronDown,
  IconHistory,
  IconPlus,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { AttendanceSettingsCard } from "./AttendanceSettingsCard";
import { RuleLine, RuleTimeline, type VersionActions } from "./RuleTimeline";
import { RuleVersionSheet } from "./RuleVersionSheet";
import { describeFines, describeRule, ruleDate } from "./ruleText";

type Props = {
  rules: AttendanceRules;
  /** The `attendance` settings section (value, override, default per field). */
  section: SettingsSections["attendance"];
  /** Omit the callbacks to show everything read-only. */
  onSaveSettings?: (patch: SectionPatch<"attendance">) => Promise<unknown>;
  onCreateRule?: (body: RuleVersionInput) => Promise<unknown>;
  onUpdateRule?: (versionId: string, body: RuleFieldsInput) => Promise<unknown>;
  onDeleteRule?: (versionId: string) => Promise<unknown>;
};

/** Which rule the editor Sheet is for: no class = the institute default. */
type EditorState = {
  session: number;
  open: boolean;
  classLevel?: { id: string; name: string };
  version?: RuleVersion;
};

/**
 * Attendance rules and settings (spec attendance slice 1). Shared by the Owner
 * console (institute Settings tab) and the Admin "Rules and settings" page.
 */
export function AttendanceSetup({
  rules,
  section,
  onSaveSettings,
  onCreateRule,
  onUpdateRule,
  onDeleteRule,
}: Props) {
  const { i18n } = useTranslation("attendance");
  const bn = i18n.resolvedLanguage === "bn";
  const [editor, setEditor] = useState<EditorState>({
    session: 0,
    open: false,
  });
  const [deleting, setDeleting] = useState<RuleVersion | null>(null);

  const classLabel = (id: string | null) => {
    const level = rules.classes.find((c) => c.id === id);
    return level ? (bn && level.name_bn) || level.name : undefined;
  };
  const openEditor = (
    classLevel?: EditorState["classLevel"],
    version?: RuleVersion
  ) =>
    setEditor((s) => ({
      session: s.session + 1,
      open: true,
      classLevel,
      version,
    }));
  const onAdd = onCreateRule ? openEditor : undefined;
  const actions: VersionActions | undefined =
    onUpdateRule && onDeleteRule
      ? {
          onEdit: (version) => {
            const name = classLabel(version.class_level_id);
            openEditor(
              version.class_level_id && name
                ? { id: version.class_level_id, name }
                : undefined,
              version
            );
          },
          onDelete: setDeleting,
        }
      : undefined;

  const save = async (body: RuleFieldsInput) => {
    if (editor.version && onUpdateRule)
      return onUpdateRule(editor.version.id, body);
    return onCreateRule?.({
      ...body,
      class_level_id: editor.classLevel?.id ?? null,
    });
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <div className="grid min-w-0 gap-6">
        <DefaultRuleCard
          rules={rules}
          actions={actions}
          onAdd={onAdd && (() => onAdd())}
        />
        <ClassesCard rules={rules} actions={actions} onAdd={onAdd} />
      </div>
      <AttendanceSettingsCard section={section} onSave={onSaveSettings} />

      {onCreateRule && (
        <RuleVersionSheet
          key={editor.session}
          open={editor.open}
          onOpenChange={(open) => setEditor((s) => ({ ...s, open }))}
          today={rules.today}
          classLabel={editor.classLevel?.name}
          version={editor.version}
          onSave={save}
        />
      )}
      {onDeleteRule && (
        <DeleteVersionDialog
          version={deleting}
          classLabel={
            deleting ? classLabel(deleting.class_level_id) : undefined
          }
          onClose={() => setDeleting(null)}
          onDelete={onDeleteRule}
        />
      )}
    </div>
  );
}

function DefaultRuleCard({
  rules,
  actions,
  onAdd,
}: {
  rules: AttendanceRules;
  actions?: VersionActions;
  onAdd?: () => void;
}) {
  const { t } = useTranslation("attendance");
  const { effective } = rules.institute;

  return (
    <Card className="min-w-0 gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">{t("rules.title")}</CardTitle>
        <CardDescription>{t("rules.description")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <RuleTimeline
          timeline={rules.institute}
          actions={actions}
          emptyCurrent={
            <>
              <StatusBadge tone="neutral" className="w-fit">
                {t("rules.platformDefault")}
              </StatusBadge>
              <RuleLine rule={effective} />
              <p className="text-muted-foreground text-sm">
                {t("rules.platformDefaultHint")}
              </p>
            </>
          }
        />
        {onAdd && (
          <Button variant="outline" className="w-fit" onClick={onAdd}>
            <IconPlus className="size-4" />
            {t("rules.addVersion")}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/** Every class with its rule today, planned change, fines source, warnings
 * and history (AT-O-04, AT-O-05, AT-O-08, AT-O-09, AT-A-02). */
function ClassesCard({
  rules,
  actions,
  onAdd,
}: {
  rules: AttendanceRules;
  actions?: VersionActions;
  onAdd?: (classLevel: { id: string; name: string }) => void;
}) {
  const { t } = useTranslation("attendance");

  return (
    <Card className="min-w-0 gap-4 py-6 shadow-xs">
      <CardHeader className="gap-1">
        <CardTitle className="text-base">{t("rules.classes.title")}</CardTitle>
        <CardDescription>{t("rules.classes.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        {rules.classes.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t("rules.classes.empty")}
          </p>
        ) : (
          <ul className="divide-y">
            {rules.classes.map((level) => (
              <ClassRow
                key={level.id}
                level={level}
                actions={actions}
                onAdd={onAdd}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ClassRow({
  level,
  actions,
  onAdd,
}: {
  level: ClassRules;
  actions?: VersionActions;
  onAdd?: (classLevel: { id: string; name: string }) => void;
}) {
  const { t, i18n } = useTranslation("attendance");
  const [open, setOpen] = useState(false);
  const bn = i18n.resolvedLanguage === "bn";
  const name = (bn && level.name_bn) || level.name;
  const own = level.effective.source === "class";
  const sourceLabel = {
    platform: t("rules.classes.followsPlatform"),
    institute: t("rules.classes.followsDefault"),
    class: t("rules.classes.ownRule"),
  } as const;
  const next = level.planned[0];
  const hasHistory =
    level.current !== null || level.planned.length > 0 || level.past.length > 0;
  const historyId = `class-rule-history-${level.id}`;

  return (
    <li className="grid gap-3 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid min-w-0 gap-1">
          <p className="font-semibold">{name}</p>
          <p className="text-sm">{describeRule(level.effective, t)}</p>
          <p className="text-muted-foreground text-sm">
            {own
              ? t("rules.classes.finesOwn")
              : t("rules.classes.finesDefault")}
            : {describeFines(level.effective, t)}
          </p>
          {next && (
            <p className="text-muted-foreground text-sm">
              <StatusBadge tone="brand" className="mr-2">
                {t("rules.planned")}
              </StatusBadge>
              {t("rules.from", { date: ruleDate(next.starts_on) })} ·{" "}
              {describeRule(next, t)}
            </p>
          )}
        </div>
        <StatusBadge tone={own ? "purple" : "neutral"}>
          {sourceLabel[level.effective.source]}
        </StatusBadge>
      </div>

      {level.fallback_sections.length > 0 && (
        <div
          role="status"
          className={cn(
            "flex gap-2 rounded-md border p-3 text-sm",
            toneSurfaceClass.warning
          )}
        >
          <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            {t("rules.classes.fallback", {
              count: level.fallback_sections.length,
              sections: level.fallback_sections
                .map((s) => (bn && s.name_bn) || s.name)
                .join(", "),
            })}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {hasHistory && (
          <Button
            variant="outline"
            size="sm"
            aria-expanded={open}
            aria-controls={historyId}
            onClick={() => setOpen((o) => !o)}
          >
            <IconHistory className="size-4" />
            {t("rules.classes.history")}
            <IconChevronDown
              className={cn(
                "size-4 transition-transform",
                open && "rotate-180"
              )}
            />
          </Button>
        )}
        {onAdd && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onAdd({ id: level.id, name })}
          >
            <IconPlus className="size-4" />
            {hasHistory ? t("rules.addVersion") : t("rules.classes.addOwn")}
          </Button>
        )}
      </div>

      {open && hasHistory && (
        <div id={historyId} className="bg-muted/40 rounded-md border p-4">
          <RuleTimeline
            timeline={level}
            actions={actions}
            emptyCurrent={
              <p className="text-muted-foreground text-sm">
                {t("rules.classes.noCurrent")}
              </p>
            }
          />
        </div>
      )}
    </li>
  );
}

function DeleteVersionDialog({
  version,
  classLabel,
  onClose,
  onDelete,
}: {
  version: RuleVersion | null;
  classLabel?: string;
  onClose: () => void;
  onDelete: (versionId: string) => Promise<unknown>;
}) {
  const { t } = useTranslation("attendance");
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (!version) return;
    setBusy(true);
    try {
      await onDelete(version.id);
      toast.success(t("rules.deleted"));
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogShell
      open={version !== null}
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      icon={IconAlertTriangle}
      iconTone="danger"
      title={t("rules.deleteTitle")}
      description={
        version
          ? t("rules.deleteDescription", {
              rule: `${classLabel ? `${classLabel}: ` : ""}${describeRule(version, t)}`,
              date: ruleDate(version.starts_on),
            })
          : undefined
      }
      footer={
        <>
          <Button variant="outline" size="lg" onClick={onClose}>
            {t("editor.cancel")}
          </Button>
          <Button
            variant="destructive"
            size="lg"
            disabled={busy}
            onClick={confirm}
          >
            {t("rules.delete")}
          </Button>
        </>
      }
    />
  );
}
