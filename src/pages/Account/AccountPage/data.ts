import type { Role } from "@/types/auth";
import { z } from "zod";
import type { NotificationPref } from "./type";

// Profile form from Figma "05.00 · Account · Profile (default)" (node 38:11952).

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  email: z.string().trim().email("Enter a valid email address"),
  // Bangladeshi mobile without the +880 prefix, e.g. 1712-345678.
  mobile: z
    .string()
    .trim()
    .regex(
      /^(1\d{3}-?\d{6})?$/,
      "Enter a 10-digit mobile number, e.g. 1712-345678"
    ),
  company: z.string().trim(),
  address: z.string().trim(),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const roleLabels: Record<Role, string> = {
  owner: "Product Owner",
  admin: "Admin",
  staff: "Staff",
  teacher: "Teacher",
  student: "Student",
  guardian: "Guardian",
};

// Figma 05.02 · Notifications.
export const initialNotifications: NotificationPref[] = [
  {
    id: "new-institute",
    label: "New institute joins",
    description: "When an institute is added or starts a trial",
    email: true,
    sms: false,
  },
  {
    id: "payment-received",
    label: "Payment received",
    description: "Each bKash, Nagad or bank payment",
    email: true,
    sms: false,
  },
  {
    id: "payment-overdue",
    label: "Payment overdue",
    description: "When an institute misses its renewal date",
    email: true,
    sms: true,
  },
  {
    id: "urgent-request",
    label: "Urgent request from an institute",
    description: "Password resets and access problems",
    email: true,
    sms: true,
  },
  {
    id: "daily-summary",
    label: "Daily summary",
    description: "Logins, new users and payments, every evening",
    email: true,
    sms: false,
  },
];

export const summaryTimeOptions = [
  "6:00 pm",
  "7:00 pm",
  "8:00 pm",
  "9:00 pm",
].map((time) => ({ value: time, label: time }));

export const quietHourOptions = [
  { value: "none", label: "No quiet hours" },
  { value: "22-7", label: "10 pm – 7 am" },
  { value: "23-6", label: "11 pm – 6 am" },
  { value: "21-8", label: "9 pm – 8 am" },
];
