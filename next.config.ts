import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { resolveSiteUrl } from "./src/lib/site-url";

// Sent on every response. A full Content-Security-Policy is deliberately left out: the site
// relies on inline JSON-LD, Cloudinary, Google and WhatsApp, and a wrong CSP breaks pages silently.
const securityHeaders = [
  // Browsers only use HTTPS for this domain for 2 years (ignored on http://localhost).
  // "preload" is intentionally omitted: it is hard to undo, add it only once every subdomain is HTTPS.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Stop other sites from framing this one (clickjacking).
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@libsql/client", "@prisma/adapter-libsql"],
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin", headers: noindex },
      { source: "/admin/:path*", headers: noindex },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default function config(phase: string): NextConfig {
  // Fail the production build early (with a clear message) if the canonical site URL is missing or wrong.
  if (phase === PHASE_PRODUCTION_BUILD) resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL, true);
  return nextConfig;
}
