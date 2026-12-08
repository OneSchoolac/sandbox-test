import { homeFor } from "@/api/hooks/useMe";
import {
  isApiError,
  signup,
  signupResend,
  signupVerify,
} from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { CheckboxField } from "@/components/CheckboxField";
import { FormPasswordField } from "@/components/FormFields/FormPasswordField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { PasswordStrength } from "@/components/PasswordStrength";
import { AuthContext } from "@/context/AuthProvider";
import { useCopy } from "@/hooks/useLocale";
import { toBdMobile } from "@/lib/password";
import { SUPPORT } from "@/utils/const";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconLoader2 } from "@tabler/icons-react";
import { getRouteApi, Link, useNavigate } from "@tanstack/react-router";
import { useContext, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert } from "../components/FormAlert";
import { VerifyStep } from "../components/VerifyStep";
import { signupCopy } from "./copy";
import { signupSchema, type SignupValues } from "./schema";

const route = getRouteApi("/signup");

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
    {children}
  </p>
);

// PRD identity/03 · Register an institute, then verify the email. The verify
// step is in the URL (?step=verify&email=) so sign-in can send people here.
export default function SignupPage() {
  const navigate = useNavigate();
  const search = route.useSearch();
  const copy = useCopy(signupCopy);
  const { setMe } = useContext(AuthContext);
  const [error, setError] = useState<string>();
  const schema = useMemo(() => signupSchema(copy), [copy]);
  const form = useForm<SignupValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      institute_name: "",
      name: "",
      email: search.email ?? "",
      mobile: "",
      password: "",
      terms: false,
    },
  });
  const { isSubmitting } = form.formState;

  if (search.step === "verify" && search.email) {
    const email = search.email;
    return (
      <VerifyStep
        title={copy.verify.title}
        description={
          <>
            {copy.verify.subtitle.replace("{email}", email)}
            <br />
            {copy.verify.already}
          </>
        }
        submitLabel={copy.verify.submit}
        onSubmit={async (code) => {
          const { me } = await signupVerify({ email, code });
          setMe(me);
          toast.success(copy.verify.welcome);
          navigate({ href: homeFor(me) });
        }}
        onResend={() => signupResend(email)}
        errorText={(err) =>
          isApiError(err) && err.error === "code_expired"
            ? copy.verify.expired
            : isApiError(err) && err.error === "code_attempts_exceeded"
              ? copy.verify.attempts
              : copy.verify.invalid
        }
        onBack={() => navigate({ to: "/signup", search: {} })}
        backLabel={copy.verify.back}
      />
    );
  }

  const onSubmit = async (values: SignupValues) => {
    setError(undefined);
    try {
      await signup({
        institute_name: values.institute_name.trim(),
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: toBdMobile(values.mobile) ?? values.mobile,
        password: values.password,
      });
      navigate({
        to: "/signup",
        search: { step: "verify", email: values.email.trim().toLowerCase() },
      });
    } catch (err) {
      if (isApiError(err) && err.error === "weak_password") {
        form.setError("password", { message: copy.weak });
      } else if (isApiError(err) && err.error === "rate_limited") {
        setError(copy.rateLimited);
      } else if (isApiError(err) && err.fields) {
        for (const [field, message] of Object.entries(err.fields)) {
          const name = field === "phone" ? "mobile" : field;
          form.setError(name as keyof SignupValues, { message });
        }
      } else {
        setError(copy.network);
      }
    }
  };

  const [termsBefore, termsMiddle] = copy.terms.split("{terms}");
  const [termsBetween, termsAfter] = termsMiddle.split("{privacy}");

  return (
    <div>
      <AuthHeader title={copy.title} description={copy.subtitle} />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <SectionLabel>{copy.instituteSection}</SectionLabel>
          <FormTextField<SignupValues>
            name="institute_name"
            label={copy.instituteName}
            maxLength={120}
            description={copy.instituteHelp}
            autoComplete="organization"
          />
          <SectionLabel>{copy.youSection}</SectionLabel>
          <FormTextField<SignupValues>
            name="name"
            label={copy.fullName}
            maxLength={80}
            autoComplete="name"
          />
          <FormTextField<SignupValues>
            name="email"
            label={copy.email}
            type="email"
            inputMode="email"
            autoComplete="email"
            description={copy.emailHelp}
          />
          <FormTextField<SignupValues>
            name="mobile"
            label={copy.mobile}
            type="tel"
            prefix="+880"
            autoComplete="tel-national"
            placeholder="1XXX-XXXXXX"
            description={copy.mobileHelp}
          />
          <FormPasswordField<SignupValues>
            name="password"
            label={copy.password}
            autoComplete="new-password"
          >
            <PasswordStrength
              value={form.watch("password") ?? ""}
              className="mt-1"
            />
          </FormPasswordField>
          <div className="grid gap-1">
            <CheckboxField
              checked={form.watch("terms")}
              onCheckedChange={(checked) =>
                form.setValue("terms", checked, {
                  shouldValidate: true,
                })
              }
              label={
                <>
                  {termsBefore}
                  <a
                    href={SUPPORT.termsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ring font-semibold hover:underline"
                  >
                    {copy.termsLink}
                  </a>
                  {termsBetween}
                  <a
                    href={SUPPORT.privacyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ring font-semibold hover:underline"
                  >
                    {copy.privacyLink}
                  </a>
                  {termsAfter}
                </>
              }
            />
            {form.formState.errors.terms && (
              <p className="text-destructive text-sm">
                {form.formState.errors.terms.message}
              </p>
            )}
          </div>
          {error && <FormAlert>{error}</FormAlert>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {copy.submit}
          </Button>
        </form>
      </FormProvider>
      <p className="text-muted-foreground mt-8 text-center text-sm">
        {copy.haveAccount}{" "}
        <Link to="/login" className="text-ring font-semibold hover:underline">
          {copy.signIn}
        </Link>
      </p>
    </div>
  );
}
