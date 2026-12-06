/** "Chrome on macOS" and whether it's a phone, from a User-Agent string. */
export function describeDevice(ua: string | null | undefined): {
  device: string;
  kind: "desktop" | "phone";
} {
  const s = ua ?? "";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /Firefox\//.test(s)
        ? "Firefox"
        : /Chrome\//.test(s)
          ? "Chrome"
          : /Safari\//.test(s)
            ? "Safari"
            : "Browser";
  const os = /iPhone|iPad/.test(s)
    ? "iPhone"
    : /Android/.test(s)
      ? "Android"
      : /Mac OS X|Macintosh/.test(s)
        ? "macOS"
        : /Windows/.test(s)
          ? "Windows"
          : /Linux/.test(s)
            ? "Linux"
            : "an unknown device";
  return {
    device: `${browser} on ${os}`,
    kind: /Mobile|iPhone|Android/.test(s) ? "phone" : "desktop",
  };
}
