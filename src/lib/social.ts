/**
 * Social media profiles, set via environment variables (see .env.example).
 * A network with no URL configured is simply not shown.
 */
export type SocialNetwork = "instagram" | "facebook" | "tiktok";

export interface SocialLink {
  network: SocialNetwork;
  label: string;
  url: string;
}

// Each variable is referenced literally so Next.js can inline it into client bundles.
const configured: { network: SocialNetwork; label: string; url: string | undefined }[] = [
  { network: "instagram", label: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL },
  { network: "facebook", label: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL },
  { network: "tiktok", label: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL },
];

export const socialLinks: SocialLink[] = configured.filter(
  (s): s is SocialLink => typeof s.url === "string" && /^https?:\/\//.test(s.url.trim())
).map((s) => ({ ...s, url: s.url.trim() }));
