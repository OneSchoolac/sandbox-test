import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconDeviceDesktop, IconTrash } from "@tabler/icons-react";
import { toast } from "react-toastify";
import { setPhoto, signOutOthers, useAccount } from "../store";
import type { DialogProps } from "../type";

// Figma 05.04 · Profile "Remove" → remove photo.
export function RemovePhotoDialog({ open, onOpenChange }: DialogProps) {
  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconTrash}
      iconTone="danger"
      title="Remove profile photo?"
      description="Your initials show instead. You can upload a new photo any time."
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="lg"
            onClick={() => {
              setPhoto(undefined)
                .then(() => toast.success("Profile photo removed"))
                .catch(() => toast.error("Couldn't remove the photo."));
              onOpenChange(false);
            }}
          >
            Remove photo
          </Button>
        </>
      }
    />
  );
}

// Figma 05.07 · "Sign out all others" → confirm.
export function SignOutOthersDialog({ open, onOpenChange }: DialogProps) {
  const { sessions } = useAccount();
  const others = sessions
    .filter((session) => !session.current)
    .map((session) => session.device);
  const list =
    others.length > 1
      ? `${others.slice(0, -1).join(", ")} and ${others.at(-1)}`
      : others[0];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconDeviceDesktop}
      iconTone="warning"
      title="Sign out all other devices?"
      description={`${list} will need to sign in again.`}
      footer={
        <>
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="lg"
            onClick={() => {
              signOutOthers()
                .then(() =>
                  toast.success(
                    `Signed out ${others.length} other device${others.length === 1 ? "" : "s"}`
                  )
                )
                .catch(() =>
                  toast.error("Couldn't sign the other devices out.")
                );
              onOpenChange(false);
            }}
          >
            Sign them out
          </Button>
        </>
      }
    />
  );
}
