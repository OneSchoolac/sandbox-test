// Vercel reads this at deployment time. Keep the browser's API URL same-origin.
const apiOrigin = process.env.FASTAPI_CLOUD_ORIGIN?.replace(/\/$/, "");

if (!apiOrigin || !/^https:\/\/[^/]+$/.test(apiOrigin)) {
  throw new Error("Set FASTAPI_CLOUD_ORIGIN to the sandbox API HTTPS origin in Vercel.");
}

export const config = {
  // Vercel's programmatic rewrite validator rejects this deployment's
  // source/destination array. Explicit routes use the supported src/dest form.
  routes: [
    { src: "/api/(.*)", dest: `${apiOrigin}/api/$1` },
    { handle: "filesystem" },
    { src: "/(.*)", dest: "/index.html" },
  ],
};
