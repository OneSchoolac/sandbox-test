import { forgotPassword } from "@/api/services/identityService";
import Button from "@/components/common/Button";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { toBdMobile } from "@/lib/password";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArrowLeft, IconLoader2 } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AuthHeader } from "../components/AuthHeader";
import { FormAlert } from "../components/FormAlert";
import type authEn from "@/i18n/locales/en/auth";

type ForgotCopy = typeof authEn.forgot;
import { identifierSchema, type IdentifierValues } from "./schema";

type IdentifierStepProps = {
  copy: ForgotCopy;
  defaultValue: string;
  onSent: (identifier: string, sentTo: string[], typed: string) => void;
};

// Figma 00.04. The response is always 202, so nothing here reveals accounts.
export function IdentifierStep({
  copy,
  defaultValue,
  onSent,
}: IdentifierStepProps) {
  const [error, setError] = useState<string>();
  const schema = useMemo(() => identifierSchema(copy), [copy]);
  const form = useForm<IdentifierValues>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: defaultValue },
  });
  const { isSubmitting } = form.formState;

  const onSubmit = async ({ identifier }: IdentifierValues) => {
    setError(undefined);
    const typed = identifier.trim();
    const normalised = toBdMobile(typed) ?? typed.toLowerCase();
    try {
      const { sent_to } = await forgotPassword({ identifier: normalised });
      onSent(normalised, sent_to, typed);
    } catch {
      setError("Can't reach OneSchool. Check your connection and try again.");
    }
  };

  return (
    <div>
      <Link
        to="/login"
        className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm font-medium"
      >
        <IconArrowLeft className="size-4" />
        {copy.backToSignIn}
      </Link>
      <AuthHeader
        title={copy.identifier.title}
        description={copy.identifier.subtitle}
      />
      <FormProvider {...form}>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="flex flex-col gap-5"
        >
          <FormTextField<IdentifierValues>
            name="identifier"
            label={copy.identifier.label}
            placeholder={copy.identifier.placeholder}
            autoComplete="username"
          />
          {error && <FormAlert>{error}</FormAlert>}
          <Button
            type="submit"
            size="lg"
            className="h-11 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting && <IconLoader2 className="animate-spin" />}
            {copy.identifier.submit}
          </Button>
          <p className="text-muted-foreground text-center text-sm">
            {copy.identifier.note}
          </p>
        </form>
      </FormProvider>
    </div>
  );
}
