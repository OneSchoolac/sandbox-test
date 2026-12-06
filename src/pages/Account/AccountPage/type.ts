// PRD identity/05 §Tabs by role (Owner). "Password & security" and "Active
// sessions" are one "Security" tab (P3).
export const accountTabs = [
  { value: "profile", label: "Profile" },
  { value: "security", label: "Security" },
  { value: "notifications", label: "Notifications" },
] as const;

export type AccountTab = (typeof accountTabs)[number]["value"];

export type AccountSearch = {
  tab?: AccountTab;
  /** Set by the link in the email-change confirmation (PRD identity/05). */
  email_confirmed?: 1;
};

export type NotificationPref = {
  id: string;
  label: string;
  description: string;
  email: boolean;
  sms: boolean;
};

export type Session = {
  id: string;
  device: string;
  kind: "desktop" | "phone";
  location: string;
  /** e.g. "103.112.x.x"; only shown for this device. */
  ip?: string;
  lastActive: string;
  current?: boolean;
};

/** Which overlay is open on the Account page (Figma 05.04 – 05.07). */
export type AccountDialog =
  | "removePhoto"
  | "signOutOthers"
  | "changeEmail"
  | "forgotPassword";

export type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};
