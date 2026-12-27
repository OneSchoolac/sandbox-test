import { homeFor, meQuery } from "@/api/hooks/useMe";
import Layout from "@/components/Layout";
import { NoAccess } from "@/components/NoAccess";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthProvider";
import { LocaleSync } from "@/i18n/LocaleSync";
import {
  matchesRoute,
  PUBLIC_ROUTES,
  PUBLIC_ROUTES_ALLOW_SIGNED_IN,
} from "@/utils/settings";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  Outlet,
  redirect,
  useRouteContext,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { ToastContainer } from "react-toastify";
import { lazy, Suspense } from "react";

const DevUserSwitcher = lazy(() => import("@/devtools/user-switcher"));

export type RouterContext = { queryClient: QueryClient };

export const Route = createRootRouteWithContext<RouterContext>()({
  beforeLoad: async ({ context, location }) => {
    // One GET /auth/me per page load (cached), shared with useMe().
    const me = await context.queryClient.ensureQueryData(meQuery);
    const isPublic = matchesRoute(location.pathname, PUBLIC_ROUTES);

    if (!me && !isPublic) {
      throw redirect({
        to: "/login",
        // Bring the person back after sign-in; "/" needs no note.
        search: location.pathname === "/" ? {} : { redirect: location.href },
      });
    }
    if (
      me &&
      isPublic &&
      !matchesRoute(location.pathname, PUBLIC_ROUTES_ALLOW_SIGNED_IN)
    ) {
      // `to`, not `href`: an href redirect thrown from the root route on the
      // first load changed the URL but left the page blank.
      throw redirect({ to: homeFor(me), replace: true });
    }
    return { me };
  },
  component: RootComponent,
  notFoundComponent: NoAccess,
});

function RootComponent() {
  const { queryClient } = useRouteContext({ from: "__root__" });

  return (
    <QueryClientProvider client={queryClient}>
      <ToastContainer />
      <LocaleSync />
      <AuthProvider>
        <ThemeProvider defaultTheme="system">
          <Layout>
            <Outlet />
          </Layout>
          {import.meta.env.DEV && <TanStackRouterDevtools />}
          {/* Local dev, or a sandbox build (the release pipeline sets the flag).
              The API only serves it outside APP_ENV=production. */}
          {((import.meta.env.DEV &&
            import.meta.env.VITE_DEV_USER_SWITCHER_ENABLED === "true") ||
            import.meta.env.VITE_SANDBOX_USER_SWITCHER === "true") && (
              <Suspense fallback={null}><DevUserSwitcher /></Suspense>
            )}
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
