import { homeFor, meQuery } from "@/api/hooks/useMe";
import Layout from "@/components/Layout";
import { NoAccess } from "@/components/NoAccess";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthProvider";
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
      throw redirect({ href: homeFor(me) });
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
      <AuthProvider>
        <ThemeProvider defaultTheme="system">
          <Layout>
            <Outlet />
          </Layout>
          {import.meta.env.DEV && <TanStackRouterDevtools />}
          {import.meta.env.DEV &&
            import.meta.env.VITE_DEV_USER_SWITCHER_ENABLED === "true" && (
              <Suspense fallback={null}><DevUserSwitcher /></Suspense>
            )}
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
