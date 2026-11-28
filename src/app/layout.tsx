import type { Metadata } from "next";
import type { Viewport } from "next";
import { DM_Sans, Playfair_Display, Sora } from "next/font/google";
import "./globals.css";
import { siteName, siteUrl, defaultShareImage, shareImageSize } from "@/lib/seo";

// Self-hosted at build time by next/font: no request to Google at runtime,
// no render-blocking CSS, and size-adjusted fallbacks to avoid layout shift.
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-dm-sans",
});
const sora = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-sora",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["italic"],
  display: "swap",
  variable: "--font-playfair",
});

export const viewport: Viewport = {
  themeColor: "#0a1628",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} | Private Tours & Travel in Sri Lanka`,
    template: `%s | ${siteName}`,
  },
  description:
    "Discover Sri Lanka with private, customizable tour packages. Visit Sigiriya, Kandy, Ella, Galle and more. Plan your dream trip on WhatsApp.",
  keywords: [
    "Sri Lanka tours",
    "Sri Lanka travel",
    "private tours Sri Lanka",
    "Sri Lanka holiday packages",
    "Sigiriya tours",
    "Kandy tours",
    "Ella tours",
    "Sri Lanka tour packages",
  ],
  applicationName: siteName,
  category: "travel",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: siteName,
    title: `${siteName} | Private Tours & Travel in Sri Lanka`,
    description:
      "Discover Sri Lanka with private, customizable tour packages. Plan your dream trip today.",
    images: [{ url: defaultShareImage, ...shareImageSize, alt: `${siteName} — private tours in Sri Lanka` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} | Private Tours in Sri Lanka`,
    description:
      "Private, customizable Sri Lanka tours. Sigiriya, Kandy, Ella, Galle and more.",
    images: [defaultShareImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${dmSans.variable} ${sora.variable} ${playfair.variable}`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
