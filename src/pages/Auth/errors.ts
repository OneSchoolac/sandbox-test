import type { ApiErrorCode } from "@/api/services/identityService";
import i18n from "@/i18n";
import type authEn from "@/i18n/locales/en/auth";

// API `error` code → display copy for the public auth pages (namespace
// `auth:errors`). Never show the raw API `message` (PRD identity README §Errors).

type KnownCode = keyof typeof authEn.errors;

export function authErrorText(
  code: ApiErrorCode,
  values: { n?: number; institute?: string } = {}
) {
  const known = (
    code in i18n.getResourceBundle("en", "auth").errors ? code : "network"
  ) as KnownCode;
  return i18n.t(`errors.${known}`, {
    ns: "auth",
    n: values.n ?? "",
    institute: values.institute ?? i18n.t("yourSchool", { ns: "auth" }),
  });
}
