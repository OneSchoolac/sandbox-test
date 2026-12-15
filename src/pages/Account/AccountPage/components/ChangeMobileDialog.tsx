import {
  confirmPhoneChange,
  requestPhoneChange,
} from "@/api/services/accountService";
import { isApiError } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { OtpInput } from "@/components/OtpInput";
import { IconDeviceMobile, IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { e164Mobile } from "../store";
import type { DialogProps } from "../type";

type ChangeMobileDialogProps = DialogProps & {
  /** The new number without +880, e.g. "1819-345620". */
  mobile: string;
  onConfirmed: () => void;
};


// PRD identity/05 ² Mobile change: the new number is saved only after the code
// sent to it is entered (POST /me/phone → /me/phone/confirm).
export function ChangeMobileDialog({
  open,
  onOpenChange,
  mobile,
  onConfirmed,
}: ChangeMobileDialogProps) {
  const { t } = useTranslation("account");
  const codeErrors: Record<string, string> = {
    code_expired: t("dialogs.codeExpired"),
    code_attempts_exceeded: t("dialogs.codeAttempts"),
    rate_limited: t("dialogs.codeWait"),
  };
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const sent = useRef(false);

  const send = async () => {
    try {
      await requestPhoneChange(e164Mobile(mobile));
      return true;
    } catch (err) {
      setError(
        (isApiError(err) && (codeErrors[err.error] ?? err.fields?.phone)) ||
          t("dialogs.codeSendFailed")
      );
      return false;
    }
  };

  // The code goes out once, when the dialog opens.
  useEffect(() => {
    if (!open || sent.current) return;
    sent.current = true;
    void send();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const confirm = async (value = code) => {
    if (value.length !== 6) {
      setError(t("dialogs.enterCode"));
      return;
    }
    setPending(true);
    try {
      await confirmPhoneChange(value);
      onConfirmed();
      onOpenChange(false);
    } catch (err) {
      setError(
        (isApiError(err) && codeErrors[err.error]) || t("dialogs.wrongCode")
      );
      setCode("");
    } finally {
      setPending(false);
    }
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={IconDeviceMobile}
      title={t("dialogs.confirmMobile")}
      description={t("dialogs.confirmMobileHint", { mobile })}
      onSubmit={(event) => {
        event.preventDefault();
        void confirm();
      }}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            {t("actions.cancel", { ns: "common" })}
          </Button>
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <IconLoader2 className="animate-spin" />}
            {t("dialogs.confirmNumber")}
          </Button>
        </>
      }
    >
      <div className="grid gap-2">
        <OtpInput
          value={code}
          onChange={(value) => {
            setCode(value);
            setError(undefined);
            if (value.length === 6) void confirm(value);
          }}
          invalid={!!error}
          disabled={pending}
          autoFocus
        />
        {error && (
          <p role="alert" className="text-destructive text-center text-sm">
            {error}
          </p>
        )}
        <Button
          type="button"
          variant="link"
          className="text-ring mx-auto h-auto p-0"
          onClick={async () => {
            setError(undefined);
            if (await send()) toast.info(t("dialogs.newCodeSent", { mobile }));
          }}
        >
          {t("dialogs.sendNewCode")}
        </Button>
      </div>
    </DialogShell>
  );
}
