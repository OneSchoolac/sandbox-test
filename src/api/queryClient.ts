import { QueryClient } from "@tanstack/react-query";

// One client for the app. It lives outside React so the router guard and the
// API client's 401 handler can reach it (docs/auth/06 §Auth state).
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});
