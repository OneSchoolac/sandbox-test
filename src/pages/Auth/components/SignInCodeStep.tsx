import {
  isApiError,
  resendTwoFactor,
  type Channel,
  type CodeRequired,
} from "@/api/services/identityService";
import { useLocale } from "@/hooks/useLocale";
import { useState } from "react";
import { authErrorText } from "../errors";
import type { LoginCopy } from "../LoginPage/copy";
import { VerifyStep } from "./VerifyStep";

type SignInCodeStepProps = {
  challenge: CodeRequired;
  copy: LoginCopy["code"];
  onSubmit: (challengeId: string, code: string) => Promise<void>;
  /** Back to the form; `error` is set when the challenge died (expired, locked). */
  onBack: (error?: string) => void;
};

// PRD identity/01 §Sign-in code step. Owner, Admin and Teacher get it on every
// sign-in; there is no "trust this device".
export function SignInCodeStep({
  challenge: initial,
  copy,
  onSubmit,
  onBack,
}: SignInCodeStepProps) {
  const locale = useLocale();
  const [challenge, setChallenge] = useState(initial);

  const errorText = (err: unknown) => {
    if (!isApiError(err)) return authErrorText("network", locale);
    // These end the challenge: back to the password form with the reason.
    if (err.error === "challenge_expired" || err.error === "account_locked") {
      onBack(
        authErrorText(err.error, locale, {
          n: Math.ceil((err.retryAfter ?? 0) / 60),
        })
      );
    }
    return authErrorText(err.error, locale);
  };

  const resend = async (channel: Channel) => {
    const next = await resendTwoFactor({
      challenge_id: challenge.challenge_id,
      channel,
    });
    setChallenge({ ...challenge, ...next, channel });
  };

  const otherChannel: Channel = challenge.channel === "sms" ? "email" : "sms";

  return (
    <VerifyStep
      key={challenge.challenge_id}
      title={copy.title}
      description={
        <>
          {copy.subtitle.split("{sent_to}")[0]}
          <span className="text-foreground font-semibold">
            {challenge.sent_to}
          </span>
          {copy.subtitle.split("{sent_to}")[1]}
        </>
      }
      submitLabel={copy.submit}
      resendLabels={copy.resend}
      onSubmit={(code) => onSubmit(challenge.challenge_id, code)}
      onResend={() => resend(challenge.channel)}
      errorText={errorText}
      onBack={() => onBack()}
      backLabel={copy.back}
      footer={
        challenge.channels.includes(otherChannel) && (
          <button
            type="button"
            onClick={() => resend(otherChannel).catch(errorText)}
            className="text-ring font-semibold hover:underline"
          >
            {otherChannel === "email" ? copy.byEmail : copy.bySms}
          </button>
        )
      }
    />
  );
}
