import type { Tone } from "@/lib/tones";
import type { NoticeChannel, PaymentMethod, PaymentStatus } from "./type";

export const methodMeta: Record<
  PaymentMethod,
  { label: string; tone: Tone; hint: string }
> = {
  bkash: { label: "bKash", tone: "pink", hint: "Merchant" },
  nagad: { label: "Nagad", tone: "warning", hint: "Merchant" },
  bank: { label: "Bank", tone: "brand", hint: "Transfer or deposit" },
  cash: { label: "Cash", tone: "neutral", hint: "At the office" },
};

export const statusMeta: Record<PaymentStatus, { label: string; tone: Tone }> =
  {
    paid: { label: "Paid", tone: "success" },
    verifying: { label: "Verifying", tone: "warning" },
    failed: { label: "Failed", tone: "danger" },
  };

/** "SMS + Email · just now" for the Last reminder column. */
export const reminderLabel = (channels: NoticeChannel[]) =>
  `${channels.map((channel) => (channel === "sms" ? "SMS" : "Email")).join(" + ")} · just now`;

// One SMS holds 160 GSM characters; longer texts split into 153-character parts.
export const smsParts = (length: number) =>
  length <= 160 ? 1 : Math.ceil(length / 153);
