import { useMe } from "@/api/hooks/useMe";
import type { DocumentLocale } from "./utils";

/**
 * The language of a printed document (I18N-17): what the sheet says, else
 * the signed-in school's setting, else both languages.
 */
export function useDocumentLocale(fromSheet?: DocumentLocale): DocumentLocale {
  const { data: me } = useMe();
  return fromSheet ?? me?.settings?.document_locale ?? "both";
}
