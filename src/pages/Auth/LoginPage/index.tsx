import { isApiError, type CodeRequired } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { CheckboxField } from "@/components/CheckboxField";
import { FormPasswordField } from "@/components/FormFields/FormPasswordField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { AuthContext } from "@/context/AuthProvider";
import { homeFor } from "@/api/hooks/useMe";
import { safeRedirect } from "@/hooks/useAuth";
import type { Me } from "@/types/auth";
import { useCopy, useLocale } from "@/hooks/useLocale";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowRight, IconLoader2, IconMail } from "@tabler/icons-react";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useContext, useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert, FormNote } from "../components/FormAlert";
import { SignInCodeStep } from "../components/SignInCodeStep";
import { authErrorText } from "../errors";
import { loginCopy } from "./copy";
import { loginSchema, type LoginValues } from "./schema";

const route = getRouteApi("/login");

// PRD identity/01 · Sign in (Figma 26:6268, 00.00 – 00.03).
const LoginPage = () => {
  const navigate = useNavigate();
  const search = route.useSearch();
  const locale = useLocale();
  const copy = useCopy(loginCopy);
  const { signIn, submitSignInCode } = useContext(AuthContext);

  const [challenge, setChallenge] = useState<CodeRequired | null>(null);
  const [error, setError] = useState<React.ReactNode>();
  const [lockedUntil, setLockedUntil] = useState(0);

  const schema = useMemo(() => loginSchema(copy), [copy]);
  const form = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: search.email ?? "",
      password: "",
      remember: true,
    },
  });
  const { isSubmitting } = form.formState;
  const email = form.watch("email");

  // A locked account can't submit until the lock ends (no live countdown).
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setTimeout(() => setLockedUntil(0), lockedUntil - Date.now());
    return () => clearTimeout(timer);
  }, [lockedUntil]);

  // Same-origin ?redirect if there is one, else the role's home (docs/auth/06).
  const goHome = (me: Me) =>
    navigate({ href: safeRedirect(search.redirect, homeFor(me)) });

  const showError = (err: unknown) => {
    if (!isApiError(err)) {
      setError(authErrorText("network", locale));
      return;
    }
    if (err.error === "account_locked") {
      const minutes = Math.ceil((err.retryAfter ?? 60) / 60);
      setLockedUntil(Date.now() + (err.retryAfter ?? 60) * 1000);
      const [before, after] = authErrorText(err.error, locale, {
        n: minutes,
      }).split(copy.resetLink);
      setError(
        <>
          {before}
          <Link
            to="/forgot-password"
            search={{ email: form.getValues("email") }}
            className="font-semibold underline"
          >
            {copy.resetLink}
          </Link>
          {after}
        </>
      );
      return;
    }
    if (err.error === "email_unverified") {
      // A sign-up that never verified: the server already sent a new code.
      navigate({
        to: "/signup",
        search: { step: "verify", email: form.getValues("email").trim() },
      });
      return;
    }
    setError(
      authErrorText(err.error, locale, {
        institute: err.details.institute_name as string | undefined,
      })
    );
    if (err.error === "invalid_credentials") {
      form.setValue("password", "");
      form.setFocus("password");
    }
  };

  const onSubmit = async (values: LoginValues) => {
    setError(undefined);
    try {
      const result = await signIn(
        values.email.trim().toLowerCase(),
        values.password,
        values.remember
      );
      if (result.status === "two_factor_required") {
        // The password leaves state as soon as the code step opens.
        form.setValue("password", "");
        setChallenge(result);
      } else {
        goHome(result.me);
      }
    } catch (err) {
      showError(err);
    }
  };

  if (challenge) {
    return (
      <SignInCodeStep
        challenge={challenge}
        copy={copy.code}
        onSubmit={async (challengeId, code) => {
          goHome(await submitSignInCode(challengeId, code));
        }}
        onBack={(reason) => {
          setChallenge(null);
          setError(reason);
          if (reason) setLockedUntil(0);
        }}
      />
    );
  }

  return (
    <div>
      {search.reset ? (
        <FormNote tone="success">{copy.passwordUpdated}</FormNote>
      ) : (
        search.redirect && <FormNote>{copy.sessionEnded}</FormNote>
      )}
      <AuthHeader title={copy.title} description={copy.subtitle} />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <FormTextField<LoginValues>
            name="email"
            label={copy.email}
            type="email"
            icon={IconMail}
            placeholder={copy.emailPlaceholder}
            autoComplete="username"
            inputMode="email"
            description={copy.emailHelp}
          />
          <div className="relative">
            <FormPasswordField<LoginValues>
              name="password"
              label={copy.password}
              placeholder={copy.passwordPlaceholder}
              autoComplete="current-password"
            />
            <Link
              to="/forgot-password"
              search={email ? { email: email.trim() } : {}}
              className="text-ring absolute top-0 right-0 text-sm leading-none font-semibold hover:underline"
            >
              {copy.forgot}
            </Link>
          </div>
          <CheckboxField
            checked={form.watch("remember")}
            onCheckedChange={(checked) => form.setValue("remember", checked)}
            label={copy.remember}
          />
          {error && <FormAlert>{error}</FormAlert>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={isSubmitting || lockedUntil > 0}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {copy.submit}
            {!isSubmitting && <IconArrowRight />}
          </Button>
        </form>
      </FormProvider>

      <div className="text-muted-foreground mt-8 flex flex-col items-center gap-3 text-center text-sm">
        {/* PRD-OPEN: /check-result (PRD identity/04) is not built yet; its
            "Check a result without signing in" link goes here, under an "or" divider. */}
        <p>
          {copy.newSchool}{" "}
          <Link
            to="/signup"
            className="text-ring font-semibold hover:underline"
          >
            {copy.register}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
