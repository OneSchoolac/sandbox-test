import {
  forgotPassword,
  isApiError,
  verifyResetCode,
} from "@/api/services/identityService";
import { useCopy } from "@/hooks/useLocale";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { VerifyStep } from "../components/VerifyStep";
import { forgotCopy } from "./copy";
import { DoneStep } from "./DoneStep";
import { IdentifierStep } from "./IdentifierStep";
import { NewPasswordStep } from "./NewPasswordStep";

const route = getRouteApi("/forgot-password");

type Step =
  | { name: "identifier" }
  | { name: "code"; error?: string }
  | { name: "password"; code: string }
  | { name: "done" };

// PRD identity/02 · Forgot password (Figma 00.04 – 00.07). The step lives in
// component state on purpose: a reload starts over and never keeps the code.
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const search = route.useSearch();
  const copy = useCopy(forgotCopy);
  const [step, setStep] = useState<Step>({ name: "identifier" });
  const [typed, setTyped] = useState(search.email ?? "");
  const [identifier, setIdentifier] = useState("");
  const [sentTo, setSentTo] = useState<string[]>([]);

  if (step.name === "identifier") {
    return (
      <IdentifierStep
        copy={copy}
        defaultValue={typed}
        onSent={(normalised, destinations, raw) => {
          setIdentifier(normalised);
          setSentTo(destinations);
          setTyped(raw);
          setStep({ name: "code" });
        }}
      />
    );
  }

  if (step.name === "code") {
    return (
      <VerifyStep
        key={step.error}
        title={copy.code.title}
        description={
          sentTo.length > 0 ? (
            <>
              {copy.code.sentTo.split("{sent_to}")[0]}
              <span className="text-foreground font-semibold">
                {sentTo.join(copy.code.and)}
              </span>
              {copy.code.sentTo.split("{sent_to}")[1]}
            </>
          ) : (
            copy.code.generic
          )
        }
        submitLabel={copy.code.submit}
        onSubmit={async (code) => {
          await verifyResetCode({ identifier, code });
          setStep({ name: "password", code });
        }}
        onResend={async () => {
          const { sent_to } = await forgotPassword({ identifier });
          setSentTo(sent_to);
        }}
        errorText={(err) => {
          if (!isApiError(err))
            return "Can't reach OneSchool. Check your connection and try again.";
          if (err.error === "code_expired") return copy.code.expired;
          if (err.error === "code_attempts_exceeded") return copy.code.attempts;
          return copy.code.invalid;
        }}
        onBack={() => setStep({ name: "identifier" })}
        backLabel={copy.code.back}
        initialError={step.error}
      />
    );
  }

  if (step.name === "password") {
    return (
      <NewPasswordStep
        copy={copy}
        identifier={identifier}
        code={step.code}
        onDone={() => setStep({ name: "done" })}
        onCodeRejected={(error) => setStep({ name: "code", error })}
      />
    );
  }

  return (
    <DoneStep
      title={copy.done.title}
      body={copy.done.body}
      button={copy.done.button}
      onContinue={() =>
        navigate({
          to: "/login",
          search: {
            reset: 1,
            ...(typed.includes("@") && { email: typed }),
          },
        })
      }
    />
  );
}
