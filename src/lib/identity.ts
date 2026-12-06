import type { Tone } from "./tones";

/** "Nadia Akter" → "NA"; "Padma Ideal School & College" → "PI". */
export function initialsOf(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  return (words[0]?.[0] ?? "?").concat(words[1]?.[0] ?? "").toUpperCase();
}

/** First two words, for the top bar ("Padma Ideal"). */
export const shortNameOf = (name: string) =>
  name.split(/\s+/).slice(0, 2).join(" ");

const tones: Tone[] = ["brand", "teal", "purple", "pink", "success", "warning"];

/** The same institute always gets the same crest colour. */
export function toneFor(id: string): Tone {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return tones[Math.abs(hash) % tones.length];
}

/** "teacher.laila@school.edu.bd" → "te•••@school.edu.bd" (same as the API). */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  return `${local.length > 2 ? local.slice(0, 2) : local.slice(0, 1)}•••@${domain}`;
}
