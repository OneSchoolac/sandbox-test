// Live-dashboard refresh interval (docs/hackathons/teacher-dashboard-01/sprint-scope.md §C).
// The Owner sets a platform default and, per school, an optional override;
// a member reads the value that applies to their school.
import { apiClient } from "../clients/apiClient";
import { call } from "./identityService";

/** Server bounds (seconds); the API refuses anything outside them. */
export const REFRESH_MIN = 15;
export const REFRESH_MAX = 600;

export type MyDashboardSettings = {
  refresh_seconds: number;
  source: "platform" | "institute";
};

export type PlatformDashboardSettings = {
  refresh_seconds: number;
  updated_at: string | null;
};

export type InstituteDashboardSettings = {
  /** The school's override; null = follows the platform default. */
  refresh_seconds: number | null;
  platform_default: number;
  effective_seconds: number;
  source: "platform" | "institute";
  updated_at: string | null;
};

export const dashboardSettingsKeys = {
  me: ["me", "dashboard-settings"] as const,
  platform: ["platform", "dashboard-settings"] as const,
  institute: (id: string) => ["platform", "institute", id, "dashboard-settings"] as const,
};

export const getMyDashboardSettings = () =>
  call<MyDashboardSettings>(apiClient.get("/me/dashboard-settings"));

export const getPlatformDashboardSettings = () =>
  call<PlatformDashboardSettings>(apiClient.get("/platform/settings/dashboard"));
export const putPlatformDashboardSettings = (body: { refresh_seconds: number }) =>
  call<PlatformDashboardSettings>(apiClient.put("/platform/settings/dashboard", body));

export const getInstituteDashboardSettings = (instituteId: string) =>
  call<InstituteDashboardSettings>(
    apiClient.get(`/platform/institutes/${instituteId}/dashboard-settings`)
  );
export const putInstituteDashboardSettings = (
  instituteId: string,
  body: { refresh_seconds: number | null }
) =>
  call<InstituteDashboardSettings>(
    apiClient.put(`/platform/institutes/${instituteId}/dashboard-settings`, body)
  );

export const isRefreshSeconds = (value: number) =>
  Number.isInteger(value) && value >= REFRESH_MIN && value <= REFRESH_MAX;
