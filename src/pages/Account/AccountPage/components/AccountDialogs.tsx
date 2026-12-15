import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconDeviceDesktop, IconTrash } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { setPhoto, signOutOthers, useAccount } from "../store";
import type { DialogProps } from "../type";

// Figma 05.04 · Profile "Remove" → remove photo.
export function RemovePhotoDialog({ open, onOpenChange }: DialogProps) {
  const { t } = useTranslation("account");
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconTrash}
      iconTone="danger"
      title={t("dialogs.removePhotoTitle")}
      description={t("dialogs.removePhotoHint")}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            {t("actions.cancel", { ns: "common" })}
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={() => {
              setPhoto(undefined)
                .then(() => toast.success(t("dialogs.photoRemoved")))
                .catch(() => toast.error(t("dialogs.photoRemoveFailed")));
              onOpenChange(false);
            }}
          >
            {t("dialogs.removePhoto")}
          </Button>
        </>
      }
    />
  );
}

// Figma 05.07 · "Sign out all others" → confirm.
export function SignOutOthersDialog({ open, onOpenChange }: DialogProps) {
  const { sessions } = useAccount();
  const { t } = useTranslation("account");
  const others = sessions
    .filter((session) => !session.current)
    .map((session) => session.device);
  const list =
    others.length > 1
      ? `${others.slice(0, -1).join(", ")} ${t("dialogs.and")} ${others.at(-1)}`
      : others[0];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconDeviceDesktop}
      iconTone="warning"
      title={t("dialogs.signOutOthersTitle")}
      description={t("dialogs.signOutOthersHint", { devices: list })}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            {t("actions.cancel", { ns: "common" })}
          </Button>
          <Button
            size="lg"
            onClick={() => {
              signOutOthers()
                .then(() =>
                  toast.success(
                    t("dialogs.signedOutOthers", { count: others.length })
                  )
                )
                .catch(() =>
                  toast.error(t("dialogs.signOutOthersFailed"))
                );
              onOpenChange(false);
            }}
          >
            {t("dialogs.signThemOut")}
          </Button>
        </>
      }
    />
  );
}
