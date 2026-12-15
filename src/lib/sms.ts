// SMS length and parts, the same rule as the server
// (`src/application/i18n/sms.py`): GSM-7 holds 160 characters (153 per part
// when split; ^ { } [ ] ~ | € and backslash take two), anything else — Bangla
// included — goes as Unicode: 70 characters (67 per part). The preview call
// is the source of truth; this is the live count while typing.

const GSM_BASIC = new Set(
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà"
);
const GSM_EXTENDED = new Set("^{}\\[~]|€\f");

export type SmsEncoding = "gsm" | "unicode";
export type SmsCount = {
  characters: number;
  encoding: SmsEncoding;
  segments: number;
  /** Characters one SMS holds in this encoding (160 or 70). */
  perSms: number;
};

export function countSms(text: string): SmsCount {
  const chars = [...text];
  const gsm = chars.every((ch) => GSM_BASIC.has(ch) || GSM_EXTENDED.has(ch));
  // UCS-2 counts UTF-16 code units (an emoji is two), like the server.
  const units = gsm
    ? chars.reduce((sum, ch) => sum + (GSM_EXTENDED.has(ch) ? 2 : 1), 0)
    : text.length;
  const [single, part] = gsm ? [160, 153] : [70, 67];
  return {
    characters: chars.length,
    encoding: gsm ? "gsm" : "unicode",
    segments: units <= single ? 1 : Math.ceil(units / part),
    perSms: single,
  };
}
