import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

// Communication → Messages (owner decision 2026-12-12; backend
// `src/api/routes/messages.py`).

export type MessageTemplateId = "general" | "absent" | "fee_due" | "exam_ahead" | "result_published" | "leave_reply";
export type MessageChannel = "sms" | "whatsapp" | "email";
export type MessageRecipients = "guardians" | "students" | "both";
export type AudienceType = "school" | "class_levels" | "sections" | "students";
export type MessageAudience = { type: AudienceType; ids: string[]; labels: string[] };

export type MessageOptions = {
  /** `segments`: SMS parts of the bare template per language (names add to it). */
  templates: { id: MessageTemplateId; label: string; en: string; bn: string; segments: { en: number; bn: number } }[];
  channels: MessageChannel[];
  school_wide: boolean;
  quota: { per_year: number | null; left: number | null };
  class_levels: {
    id: string;
    name: string;
    uses_sections: boolean;
    sections: { id: string; name: string; label: string; student_count: number }[];
  }[];
};

export type MessageInput = {
  template: MessageTemplateId;
  recipients: MessageRecipients;
  channels: MessageChannel[];
  audience: MessageAudience;
  subject?: string | null;
  /** English text; `body_bn` is the Bangla one. Each recipient gets the one in
   * their language, or the other when theirs is empty. */
  body: string;
  body_bn?: string | null;
  exam_id?: string | null;
};

export type SmsLocaleCount = { recipients: number; characters: number; encoding: "gsm" | "unicode"; segments_per_recipient: number; segments: number };

export type MessagePreview = {
  /** Paid deliveries (SMS, WhatsApp) per recipient language. */
  sms: { total: number; by_locale: Partial<Record<"en" | "bn", SmsLocaleCount>> };
  students: number;
  recipients: number;
  unreachable: number;
  no_result: number;
  sms_parts: number;
  quota_left: number | null;
  quota_ok: boolean;
  by_channel: Partial<Record<MessageChannel, number>>;
  disabled_channels: MessageChannel[];
  sample: string | null;
  /** First message per recipient language (API 2026-12-15+). */
  samples?: Partial<Record<"en" | "bn", string>>;
};

export type DeliveryStats = { queued: number; sent: number; failed: number; skipped: number; sms_parts: number };

export type SentMessage = {
  id: string;
  created_at: string;
  template: MessageTemplateId;
  template_label: string;
  origin: "manual" | "result_publish";
  exam_id: string | null;
  subject: string | null;
  preview: string;
  channels: MessageChannel[];
  recipients: MessageRecipients;
  audience: MessageAudience;
  student_count: number;
  unreachable_count: number;
  sender_name: string | null;
  stats: DeliveryStats;
};

export type DeliveryStatus = "queued" | "sent" | "failed" | "skipped";
export type MessageDelivery = {
  id: string;
  student_id: string | null;
  recipient_role: "guardian" | "student";
  recipient_name: string | null;
  channel: MessageChannel;
  recipient: string | null;
  body: string;
  sms_parts: number;
  status: DeliveryStatus;
  error: string | null;
  sent_at: string | null;
};

export type MessageDetail = SentMessage & {
  body: string;
  body_bn: string | null;
  deliveries: { items: MessageDelivery[]; total: number; page: number; page_size: number };
};

export const getMessageOptions = () => call<MessageOptions>(apiClient.get("/messages/options"));
export const listMessages = (params: { page?: number; page_size?: number }) =>
  call<{ items: SentMessage[]; total: number; page: number; page_size: number }>(apiClient.get("/messages", { params }));
export const previewMessage = (body: MessageInput) => call<MessagePreview>(apiClient.post("/messages/preview", body));
export const sendMessage = (body: MessageInput) => call<SentMessage & { quota_ok: boolean }>(apiClient.post("/messages", body));
export const getMessage = (id: string, params: { page?: number; status?: DeliveryStatus }) =>
  call<MessageDetail>(apiClient.get(`/messages/${id}`, { params }));
