import { formatDistanceToNowStrict } from "date-fns";

export type ActivityRow = {
  at: string;
  action: string;
  entity_type: string | null;
  meta?: Record<string, unknown> | null;
};

/** Plain-language sentences for the audit actions the API records. */
const ACTION_TEXT: Record<string, string> = {
  "academic_year.created": "A new academic year was created",
  "academic_year.made_current": "The current academic year was changed",
  "admission.status_changed": "An admission application changed status",
  "admission_form.availability_changed": "Admission form availability changed",
  "calendar.feed_link": "A calendar feed link was created",
  "calendar.feed_off": "A calendar feed link was turned off",
  "calendar.terms_set": "Academic calendar terms were set",
  "class_section.created": "A class section was created",
  "credit.applied": "A credit was applied to the account",
  "form_template.archived": "An admission form template was archived",
  "form_template.assigned": "An admission form template was assigned",
  "form_template.created": "An admission form template was created",
  "form_template.published": "An admission form template was published",
  "holiday_template.create": "A holiday template was created",
  "holiday_template.delete": "A holiday template was deleted",
  "holiday_template.items": "Holiday template dates were updated",
  "holiday_template.publish": "A holiday template was published",
  "holiday_template.unpublish": "A holiday template was unpublished",
  "institute.created": "School account was created",
  "institute.date_settings": "Date settings were updated",
  "institute.document_added": "A school document was uploaded",
  "institute.document_archived": "A school document was archived",
  "institute.document_reviewed": "A school document was reviewed",
  "institute.features_changed": "School features were changed",
  "institute.plan_changed": "The subscription plan was changed",
  "institute.plan_scheduled": "A plan change was scheduled",
  "institute.resumed": "The school account was resumed",
  "institute.settings_changed": "School settings were updated",
  "institute.suspended": "The school account was suspended",
  "institute.updated": "School profile was updated",
  "invite.accepted": "An invitation was accepted",
  "invite.sent": "An invitation was sent",
  "invoice.created": "An invoice was created",
  "invoice.paid": "An invoice was paid",
  "invoice.voided": "An invoice was voided",
  "login.succeeded": "Someone signed in",
  "marks.entered": "Exam marks were entered",
  "membership.added": "A user was added to the school",
  "notice.published": "A notice was published",
  "notice.sent": "A notice was sent",
  "payment.failed": "A payment failed",
  "payment.recorded": "A payment was recorded",
  "payment.verified": "A payment was verified",
  "password.changed": "A password was changed",
  "password.reset": "A password was reset",
  "result.viewed": "A result was viewed",
  "session.revoked": "A signed-in session was ended",
  "subject.created": "A subject was added",
  "subject.deleted": "A subject was removed",
  "subject.updated": "A subject was updated",
  "teacher.document_added": "A teacher document was uploaded",
  "user.created": "A user account was created",
  "user.disabled": "A user account was disabled",
  "user.enabled": "A user account was enabled",
  "user.updated": "A user account was updated",
};

const words = (value: string) => value.replace(/[._-]+/g, " ").trim();

/** Short extra detail from the row's metadata, when there is one worth showing. */
function detail(row: ActivityRow): string | null {
  const meta = row.meta ?? {};
  const name = meta.name ?? meta.title;
  if (typeof name === "string" && name) return name;
  if (row.action.startsWith("notice.") && typeof meta.kind === "string")
    return `${words(meta.kind).replace(/^\w/, (c) => c.toUpperCase())} notice`;
  if (row.action === "institute.created" && typeof meta.plan === "string")
    return `${words(meta.plan).replace(/^\w/, (c) => c.toUpperCase())} plan${meta.trial ? " · trial" : ""}`;
  return null;
}

export function describeActivity(row: ActivityRow) {
  const known = ACTION_TEXT[row.action];
  // Unknown actions ("x_y.z_w") still read as words, never as code.
  const fallback = () => {
    const [entity = "", verb = ""] = row.action.split(".");
    const text = `${words(entity)} ${words(verb)}`.trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
  };
  const at = new Date(row.at);
  return {
    title: known ?? fallback(),
    detail: detail(row),
    relative: `${formatDistanceToNowStrict(at)} ago`,
    exact: at.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  };
}
