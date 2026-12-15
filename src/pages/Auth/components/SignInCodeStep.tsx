import {
  isApiError,
  resendTwoFactor,
  type Channel,
  type CodeRequired,
} from "@/api/services/identityService";
import { useState } from "react";
import { authErrorText } from "../errors";
import type authEn from "@/i18n/locales/en/auth";

type LoginCopy = typeof authEn.login;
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
  const [challenge, setChallenge] = useState(initial);

  const errorText = (err: unknown) => {
    if (!isApiError(err)) return authErrorText("network");
    // These end the challenge: back to the password form with the reason.
    if (err.error === "challenge_expired" || err.error === "account_locked") {
      onBack(
        authErrorText(err.error, {
          n: Math.ceil((err.retryAfter ?? 0) / 60),
        })
      );
    }
    return authErrorText(err.error);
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
