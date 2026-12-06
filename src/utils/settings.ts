// Routes reachable without a session (docs/auth/06 §Route guards).
export const PUBLIC_ROUTES = [
  "/login",
  "/forgot-password",
  "/set-password",
  "/join",
  "/signup",
  "/check-result",
  "/confirm-email",
  "/register",
];

// Public routes a signed-in person may still open: a signed-in teacher must be
// able to accept a join link, and an email link opens whoever is signed in.
export const PUBLIC_ROUTES_ALLOW_SIGNED_IN = [
  "/set-password",
  "/join",
  "/confirm-email",
];

export const matchesRoute = (pathname: string, routes: string[]) =>
  routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
