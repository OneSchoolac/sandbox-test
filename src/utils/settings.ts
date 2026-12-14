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
  "/apply",
];

// Public routes a signed-in person may still open: a signed-in teacher must be
// able to accept a join link, and an email link opens whoever is signed in.
export const PUBLIC_ROUTES_ALLOW_SIGNED_IN = [
  "/set-password",
  "/join",
  "/confirm-email",
  // Staff open their own institute's form to test it while signed in.
  "/apply",
  // A signed-in guardian may still use the public result link.
  "/check-result",
];

// Public pages for parents with their own shell: admission (pilot D2/D9) and the result check (PRD 08).
export const APPLICANT_ROUTES = ["/apply", "/check-result"];

export const matchesRoute = (pathname: string, routes: string[]) =>
  routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
