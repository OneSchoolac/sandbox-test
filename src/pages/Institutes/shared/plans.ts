import type { Tone } from "@/lib/tones";
import type { InstitutePlan } from "../InstitutesPage/type";

type PlanMeta = {
  label: string;
  tone: Tone;
  /** Yearly price in BDT; undefined for free / trial. */
  price?: number;
  summary: string;
  /** Teacher seats included. */
  teacherSeats?: number;
};

// Plan catalogue from Figma 01.06 (Add institute · plan) and 01.13 (Change plan).
export const planMeta: Record<InstitutePlan, PlanMeta> = {
  free: {
    label: "Free",
    tone: "neutral",
    summary: "Great for trying OneSchool before upgrading",
  },
  basic: {
    label: "Basic",
    tone: "neutral",
    price: 18000,
    summary: "Up to 40 teachers · 3 admins · unlimited students",
    teacherSeats: 40,
  },
  standard: {
    label: "Standard",
    tone: "brand",
    price: 42000,
    summary: "Up to 100 teachers · 5 admins · unlimited students",
    teacherSeats: 100,
  },
  premium: {
    label: "Premium",
    tone: "purple",
    price: 68000,
    summary:
      "Up to 100 teachers · 10 admins · 10,000 SMS a year · priority support",
    teacherSeats: 100,
  },
  trial: {
    label: "Trial",
    tone: "warning",
    summary: "14-day free trial",
  },
};

/** Paid plans an existing institute can move between. */
export const paidPlans = ["basic", "standard", "premium"] as const;
export type PaidPlan = (typeof paidPlans)[number];
