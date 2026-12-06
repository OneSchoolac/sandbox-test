// Vercel reads this at deployment time. Keep the browser's API URL same-origin.
const apiOrigin = process.env.FASTAPI_CLOUD_ORIGIN?.replace(/\/$/, "");

if (!apiOrigin || !/^https:\/\/[^/]+$/.test(apiOrigin)) {
  throw new Error("Set FASTAPI_CLOUD_ORIGIN to the sandbox API HTTPS origin in Vercel.");
}

export const config = {
  rewrites: [
    { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
    { source: "/(.*)", destination: "/index.html" },
  ],
};
