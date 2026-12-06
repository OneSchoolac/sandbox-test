import Button from "@/components/common/Button";
import { OtpInput } from "@/components/OtpInput";
import { IconArrowLeft, IconLoader2 } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { AuthHeader } from "./AuthHeader";

export const CODE_LENGTH = 6;
const RESEND_AFTER_SECONDS = 45;

type VerifyStepProps = {
  title: string;
  description: React.ReactNode;
  /** Throw to stay on the step; `errorText` turns the error into copy. */
  onSubmit: (code: string) => Promise<void>;
  onResend: () => Promise<void>;
  errorText: (error: unknown) => string;
  onBack: () => void;
  backLabel: string;
  submitLabel?: string;
  resendLabels?: { prompt: string; wait: string; action: string };
  /** Extra line under resend, e.g. "Send it by email instead". */
  footer?: React.ReactNode;
  /** Message to show on arrival, e.g. the code was rejected on a later step. */
  initialError?: string;
};

const defaultResend = {
  prompt: "Didn't get it?",
  wait: "New code in",
  action: "Send a new code",
};

/**
 * Code step shared by sign-in, password recovery and sign-up: title, 6 boxes
 * that submit on the last digit, a 45 s resend countdown and a back link.
 */
export function VerifyStep({
  title,
  description,
  onSubmit,
  onResend,
  errorText,
  onBack,
  backLabel,
  submitLabel = "Verify",
  resendLabels = defaultResend,
  footer,
  initialError,
}: VerifyStepProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState(initialError);
  const [pending, setPending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const submit = async (value: string) => {
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit code`);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await onSubmit(value);
    } catch (err) {
      setError(errorText(err));
      setCode("");
    } finally {
      setPending(false);
    }
  };

  const resend = async () => {
    setError(undefined);
    setCode("");
    try {
      await onResend();
      setSecondsLeft(RESEND_AFTER_SECONDS);
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <IconArrowLeft className="size-4" />
        {backLabel}
      </button>
      <AuthHeader title={title} description={description} />

      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          submit(code);
        }}
      >
        <div className="grid gap-2">
          <OtpInput
            value={code}
            onChange={(value) => {
              setCode(value);
              setError(undefined);
              if (value.length === CODE_LENGTH && !pending) submit(value);
            }}
            length={CODE_LENGTH}
            invalid={!!error}
            disabled={pending}
            autoFocus
          />
          {error && (
            <p role="alert" className="text-destructive text-center text-sm">
              {error}
            </p>
          )}
          {import.meta.env.DEV && (
            <p className="text-muted-foreground text-center text-xs">
              Dev: with USE_CONSOLE_SMS_EMAIL=true the code is in the API log
            </p>
          )}
        </div>

        <Button size="lg" className="h-11 w-full" disabled={pending}>
          {pending && <IconLoader2 className="animate-spin" />}
          {submitLabel}
        </Button>

        <div className="text-muted-foreground flex flex-col items-center gap-2 text-sm">
          <p>
            {resendLabels.prompt}{" "}
            {secondsLeft > 0 ? (
              <span className="tabular-nums">
                {resendLabels.wait} 0:{String(secondsLeft).padStart(2, "0")}
              </span>
            ) : (
              <button
                type="button"
                onClick={resend}
                className="text-ring font-semibold hover:underline"
              >
                {resendLabels.action}
              </button>
            )}
          </p>
          {/* Announced once, not every second. */}
          <span className="sr-only" aria-live="polite">
            {secondsLeft === RESEND_AFTER_SECONDS
              ? `You can ask for a new code in ${RESEND_AFTER_SECONDS} seconds.`
              : secondsLeft === 0
                ? "You can ask for a new code now."
                : ""}
          </span>
          {footer}
        </div>
      </form>
    </div>
  );
}
