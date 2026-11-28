import type { MetadataRoute } from "next";
import { siteName } from "@/lib/seo";

// Web app manifest (served at /manifest.webmanifest and linked automatically by Next.js).
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${siteName} — Private Sri Lanka Tours`,
    short_name: siteName.replace(/\s+Tours$/i, "") || siteName,
    description: "Private, fully customizable tours across Sri Lanka with experienced local drivers.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf9f7",
    theme_color: "#0a1628",
    lang: "en",
    categories: ["travel", "lifestyle"],
    icons: [
      { src: "/icon.png", sizes: "600x600", type: "image/png", purpose: "any" },
      { src: "/apple-icon.png", sizes: "600x600", type: "image/png", purpose: "any" },
    ],
  };
}
