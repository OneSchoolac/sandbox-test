import { errorMessage } from "@/api/errors";
import {
  resultPolicyKeys,
  usePresetLibrary,
} from "@/api/hooks/useResultPolicy";
import { isApiError } from "@/api/services/identityService";
import {
  createPreset,
  updatePreset,
  type Preset,
  type PolicyDocument,
} from "@/api/services/resultPolicyService";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import CardContent from "@/components/common/Card/CardContent";
import { Input } from "@/components/common/Input";
import { Label } from "@/components/common/Label";
import { Switch } from "@/components/common/Switch";
import { DialogShell } from "@/components/DialogShell";
import Page from "@/components/Page";
import PageHeader from "@/components/Page/PageHeader";
import { QueryState } from "@/components/QueryState";
import { PolicyEditorSheet } from "@/components/ResultPolicy/PolicyEditorSheet";
import { PolicySummary } from "@/components/ResultPolicy/PolicySummary";
import { PLATFORM_DEFAULT } from "@/components/ResultPolicy/policyText";
import { StatusBadge } from "@/components/StatusBadge";
import { IconPencil, IconPlus } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";

type Names = { name_en: string; name_bn: string; is_active: boolean };

/** Owner › Result presets (spec result-policy stories 1–4, #69). */
export default function ResultPresetsPage() {
  const { t, i18n } = useTranslation("resultPolicy");
  const bn = i18n.resolvedLanguage === "bn";
  const queryClient = useQueryClient();
  const query = usePresetLibrary();
  const [names, setNames] = useState<{
    session: number;
    preset?: Preset;
  } | null>(null);
  const [rules, setRules] = useState<{
    session: number;
    open: boolean;
    preset: Preset;
  } | null>(null);
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: resultPolicyKeys.all });

  return (
    <Page>
      <PageHeader
        title={t("library.title")}
        description={t("library.description")}
        actions={
          <Button
            onClick={() => setNames({ session: (names?.session ?? 0) + 1 })}
          >
            <IconPlus className="size-4" />
            {t("library.add")}
          </Button>
        }
      />
      <QueryState
        query={query}
        label={t("library.loadLabel")}
        loadingClassName="h-64"
      >
        {query.data &&
          (query.data.items.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("library.empty")}
            </p>
          ) : (
            <div className="grid gap-4">
              {query.data.items.map((p) => (
                <Card key={p.id}>
                  <CardContent className="grid gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          {bn ? p.name_bn : p.name_en}
                        </span>
                        <span className="text-muted-foreground text-sm">
                          {bn ? p.name_en : p.name_bn}
                        </span>
                        <StatusBadge tone={p.is_active ? "success" : "neutral"}>
                          {p.is_active
                            ? t("library.active")
                            : t("library.inactive")}
                        </StatusBadge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setNames({
                              session: (names?.session ?? 0) + 1,
                              preset: p,
                            })
                          }
                        >
                          {t("library.edit")}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() =>
                            setRules({
                              session: (rules?.session ?? 0) + 1,
                              open: true,
                              preset: p,
                            })
                          }
                        >
                          <IconPencil className="size-4" />
                          {t("library.editRules")}
                        </Button>
                      </div>
                    </div>
                    <PolicySummary document={p.document} exams={[]} />
                  </CardContent>
                </Card>
              ))}
            </div>
          ))}
      </QueryState>

      {names && (
        <NamesDialog
          key={names.session}
          preset={names.preset}
          onClose={() => setNames(null)}
          onSave={async (values) => {
            const out = names.preset
              ? await updatePreset(names.preset.id, values)
              : await createPreset({ ...values, document: PLATFORM_DEFAULT });
            await refresh();
            setNames(null);
            toast.success(t("library.saved"));
            if (!names.preset)
              setRules({
                session: (rules?.session ?? 0) + 1,
                open: true,
                preset: out,
              });
          }}
        />
      )}
      {rules && (
        <PolicyEditorSheet
          key={rules.session}
          open={rules.open}
          onOpenChange={(open) => setRules({ ...rules, open })}
          yearName={bn ? rules.preset.name_bn : rules.preset.name_en}
          initial={rules.preset.document}
          exams={[]}
          subjects={[]}
          onSave={async (document) => {
            await updatePreset(rules.preset.id, {
              document: document as PolicyDocument,
            });
            await refresh();
          }}
        />
      )}
    </Page>
  );
}

function NamesDialog({
  preset,
  onClose,
  onSave,
}: {
  preset?: Preset;
  onClose: () => void;
  onSave: (values: Names) => Promise<void>;
}) {
  const { t } = useTranslation("resultPolicy");
  const [values, setValues] = useState<Names>({
    name_en: preset?.name_en ?? "",
    name_bn: preset?.name_bn ?? "",
    is_active: preset?.is_active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const field = (name: "name_en" | "name_bn", label: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={name} className="font-semibold">
        {label}
      </Label>
      <Input
        id={name}
        className="h-10"
        value={values[name]}
        onChange={(e) => setValues({ ...values, [name]: e.target.value })}
      />
      {errors[name] && (
        <p role="alert" className="text-destructive text-xs">
          {errors[name]}
        </p>
      )}
    </div>
  );
  return (
    <DialogShell
      open
      onOpenChange={(open) => !open && onClose()}
      title={preset ? t("library.editTitle") : t("library.newTitle")}
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
          await onSave(values);
        } catch (err) {
          if (isApiError(err) && err.fields) setErrors(err.fields);
          else toast.error(errorMessage(err));
        } finally {
          setSaving(false);
        }
      }}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("editor.cancel")}
          </Button>
          <Button type="submit" disabled={saving}>
            {t("editor.save")}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        {field("name_en", t("library.nameEn"))}
        {field("name_bn", t("library.nameBn"))}
        <div className="flex items-center gap-3">
          <Switch
            id="is_active"
            checked={values.is_active}
            onCheckedChange={(on) => setValues({ ...values, is_active: on })}
          />
          <Label htmlFor="is_active">{t("library.active")}</Label>
        </div>
      </div>
    </DialogShell>
  );
}
