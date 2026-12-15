import type { DeliveryStatus, MessageChannel, MessageRecipients, SentMessage } from "@/api/services/messagesService";
import type { Tone } from "@/lib/tones";

export const channelLabel: Record<MessageChannel, string> = { sms: "SMS", whatsapp: "WhatsApp", email: "Email" };

export const recipientsLabel: Record<MessageRecipients, string> = {
  guardians: "Guardians",
  students: "Students",
  both: "Guardians & students",
};

export const statusTone: Record<DeliveryStatus, Tone> = { queued: "brand", sent: "success", failed: "danger", skipped: "warning" };

export const skipReason: Record<string, string> = {
  quota_exhausted: "SMS quota used up",
  not_configured: "Channel not set up",
};

/** Filled per student by the server. */
export const TOKENS = [
  { token: "{student}", label: "Student name" },
  { token: "{class}", label: "Class" },
  { token: "{roll}", label: "Roll" },
  { token: "{school}", label: "School" },
  { token: "{exam}", label: "Exam" },
] as const;

export const audienceText = (message: Pick<SentMessage, "audience" | "student_count">) => {
  const { audience } = message;
  if (audience.type === "school") return "Whole school";
  if (audience.labels.length) return audience.labels.slice(0, 3).join(", ") + (audience.labels.length > 3 ? ` +${audience.labels.length - 3}` : "");
  return `${message.student_count} student${message.student_count === 1 ? "" : "s"}`;
};
