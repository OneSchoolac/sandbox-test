import axios from "axios";
import { queryClient } from "../queryClient";

// One client for every endpoint (docs/auth/06 §API client). Same origin as the
// SPA (Vite proxies /api in dev), so the HttpOnly session cookie rides along and
// the browser sends `Origin` itself. JS never sees a token.
export const apiClient = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export const meQueryKey = ["auth", "me"] as const;

// Auth endpoints answer 401 for wrong passwords; that is not a lost session.
const isAuthEndpoint = (url = "") =>
  url.startsWith("/auth/") && !url.startsWith("/auth/me");

apiClient.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && !isAuthEndpoint(error.config?.url)) {
    // The session ended: the router guard sends the person to /login with
    // ?redirect (soft redirect, no reload).
    queryClient.setQueryData(meQueryKey, null);
  }
  return Promise.reject(error);
});
