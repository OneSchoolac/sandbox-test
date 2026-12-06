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
import { toast } from "react-toastify";
import { e164Mobile } from "../store";
import type { DialogProps } from "../type";

type ChangeMobileDialogProps = DialogProps & {
  /** The new number without +880, e.g. "1819-345620". */
  mobile: string;
  onConfirmed: () => void;
};

const codeErrors: Record<string, string> = {
  code_expired: "That code has expired. Send a new one.",
  code_attempts_exceeded: "Too many wrong codes. Send a new one.",
  rate_limited: "Wait a moment before asking for another code.",
};

// PRD identity/05 ² Mobile change: the new number is saved only after the code
// sent to it is entered (POST /me/phone → /me/phone/confirm).
export function ChangeMobileDialog({
  open,
  onOpenChange,
  mobile,
  onConfirmed,
}: ChangeMobileDialogProps) {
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
          "Couldn't send a code to this number."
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
      setError("Enter the 6-digit code");
      return;
    }
    setPending(true);
    try {
      await confirmPhoneChange(value);
      onConfirmed();
      onOpenChange(false);
    } catch (err) {
      setError(
        (isApiError(err) && codeErrors[err.error]) || "That code isn't right."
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
      title="Confirm your new mobile"
      description={`Enter the code we sent to +880 ${mobile}. Until you do, your old number stays on file.`}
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
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <IconLoader2 className="animate-spin" />}
            Confirm number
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
            if (await send()) toast.info(`New code sent to +880 ${mobile}`);
          }}
        >
          Send a new code
        </Button>
      </div>
    </DialogShell>
  );
}
