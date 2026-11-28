/**
 * Resolves NEXT_PUBLIC_SITE_URL, the one canonical origin used for canonical
 * URLs, the sitemap, robots.txt and structured data.
 *
 * In production it must be set to the final public https:// origin — pick
 * either www or non-www and redirect the other one at the host (e.g. Vercel
 * Domains). A missing, http://, localhost or placeholder value fails the build
 * instead of silently pointing every canonical URL at the wrong place.
 *
 * Kept dependency-free so next.config.ts can import it too.
 */
const DEV_FALLBACK = "http://localhost:3000";
const PLACEHOLDER_HOSTS = new Set(["yourdomain.com", "www.yourdomain.com", "example.com", "www.example.com"]);

export function resolveSiteUrl(raw = process.env.NEXT_PUBLIC_SITE_URL, isProduction = process.env.NODE_ENV === "production"): string {
  const value = raw?.trim();
  if (!value) {
    if (isProduction) throw new Error("NEXT_PUBLIC_SITE_URL is not set. Set it to the site's final https:// origin, e.g. https://www.example.com");
    return DEV_FALLBACK;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${value}"`);
  }

  if (isProduction) {
    const problems: string[] = [];
    if (url.protocol !== "https:") problems.push("it must use https://");
    if (["localhost", "127.0.0.1", "0.0.0.0", "[::1]"].includes(url.hostname)) problems.push("it points to localhost");
    if (PLACEHOLDER_HOSTS.has(url.hostname)) problems.push("it is still the placeholder domain");
    if (url.pathname !== "/" || url.search || url.hash) problems.push("it must be just the origin, with no path, query or #hash");
    if (problems.length) throw new Error(`NEXT_PUBLIC_SITE_URL="${value}" is not usable in production: ${problems.join("; ")}.`);
  }

  return url.origin;
}
