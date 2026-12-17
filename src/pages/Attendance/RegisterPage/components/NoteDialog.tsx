import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import { Label } from "@/components/common/Label";
import { Textarea } from "@/components/common/Textarea";
import { DialogShell } from "@/components/DialogShell";

const MAX_NOTE = 200;

type NoteDialogProps = {
  open: boolean;
  name: string;
  note: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (note: string | null) => void;
};

/** A short note kept with the student's status (AT-T-05). Opened with a fresh `key` each time. */
export function NoteDialog({
  open,
  name,
  note,
  onOpenChange,
  onSave,
}: NoteDialogProps) {
  const { t } = useTranslation("attendance");
  const [text, setText] = useState(note ?? "");

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      title={t("register.noteTitle", { name })}
      description={t("register.noteHint")}
      size="sm"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text.trim() || null);
      }}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t("register.cancel")}
          </Button>
          <Button type="submit">{t("register.saveNote")}</Button>
        </>
      }
    >
      <div className="grid gap-2">
        <Label htmlFor="attendance-note" className="sr-only">
          {t("register.noteTitle", { name })}
        </Label>
        <Textarea
          id="attendance-note"
          value={text}
          maxLength={MAX_NOTE}
          rows={3}
          autoFocus
          placeholder={t("register.notePlaceholder")}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
    </DialogShell>
  );
}
