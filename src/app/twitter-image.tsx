import { ogContentType, ogSize, renderOgCard } from "@/lib/og-image";
import { siteName } from "@/lib/seo";

// Site-wide 1200×630 share image (also used as the default when a page has no image of its own).
export const alt = `${siteName} — private tours in Sri Lanka`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOgCard({
    eyebrow: "Private Sri Lanka Tours",
    title: "Custom Holiday Packages with Local Drivers",
    subtitle: "Sigiriya · Kandy · Ella · Yala · Galle",
    photo: "/images/cta-bg.jpg",
  });
}
