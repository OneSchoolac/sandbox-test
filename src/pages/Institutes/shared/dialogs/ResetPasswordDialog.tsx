import { errorMessage } from "@/api/errors";
import { platformKeys } from "@/api/hooks/usePlatform";
import { sendResetLink, signOutAll } from "@/api/services/usersService";
import { CheckboxField } from "@/components/CheckboxField";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { IconKey } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import { useInstitute } from "../store";
import type { DialogStateProps } from "./context";

// Figma 01.12 / 01.1.08 · Reset admin password?
// Uses the Users mirror endpoints (docs/auth/05 §Platform).
export function ResetPasswordDialog({
  instituteId,
  open,
  onOpenChange,
}: DialogStateProps & { instituteId: string }) {
  const { record } = useInstitute(instituteId);
  const queryClient = useQueryClient();
  const [signOutEverywhere, setSignOutEverywhere] = useState(true);

  const reset = useMutation({
    mutationFn: async (membershipId: string) => {
      const base = `/platform/institutes/${instituteId}/users`;
      const { sent_to } = await sendResetLink(base, membershipId);
      if (signOutEverywhere) await signOutAll(base, membershipId);
      return sent_to;
    },
    onSuccess: (sentTo) => {
      void queryClient.invalidateQueries({ queryKey: platformKeys.activity });
      toast.success(
        sentTo.length
          ? `Reset link sent to ${sentTo.join(" and ")}`
          : "Reset link sent"
      );
      onOpenChange(false);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  if (!record) return null;
  const { profile, detail } = record;
  const membershipId = detail.admin_membership_id;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconKey}
      iconTone="warning"
      title="Reset admin password?"
      description={
        membershipId
          ? `We’ll send a one-time reset link to ${profile.adminEmail}. The current password stops working once they set a new one.`
          : "This institute has no admin account yet. Add one from the Users tab."
      }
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
            disabled={!membershipId || reset.isPending}
            onClick={() => membershipId && reset.mutate(membershipId)}
          >
            {reset.isPending ? "Sending…" : "Send reset link"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <CheckboxField
          checked={signOutEverywhere}
          onCheckedChange={setSignOutEverywhere}
          label="Also sign the admin out of every device"
        />
        <p className="bg-muted/60 text-muted-foreground rounded-lg p-3 text-sm">
          The reset is recorded in this institute’s activity log with your name
          and time.
        </p>
      </div>
    </DialogShell>
  );
}
