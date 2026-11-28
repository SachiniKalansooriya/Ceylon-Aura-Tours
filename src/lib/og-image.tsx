import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { siteName } from "@/lib/seo";

/** Open Graph / Twitter card size recommended by Facebook, LinkedIn, X and WhatsApp. */
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const brandNavy = "#0a1628";
const brandGold = "#d4a63a";

/**
 * Loads a photo as a data URL that the image renderer can draw.
 * Cloudinary photos are requested already cropped to 1200×630 as JPEG
 * (the renderer cannot decode WebP/AVIF). Local files are read from /public.
 * Returns null on any failure so the card still renders on the brand background.
 */
async function loadPhoto(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  try {
    if (/^https?:\/\//i.test(src)) {
      const url = src.includes("res.cloudinary.com") && src.includes("/image/upload/")
        ? src.replace("/image/upload/", "/image/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_75/")
        : src;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || !/image\/(jpe?g|png)/i.test(type)) return null;
      return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
    }
    const ext = path.extname(src).toLowerCase();
    const mime = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : null;
    if (!mime) return null;
    const file = path.join(process.cwd(), "public", src.replace(/^\/+/, ""));
    return `data:${mime};base64,${(await readFile(file)).toString("base64")}`;
  } catch {
    return null;
  }
}

async function loadLogo(): Promise<string | null> {
  try {
    const file = path.join(process.cwd(), "public", "images", "ceylon_elephant_tours_logo.png");
    return `data:image/png;base64,${(await readFile(file)).toString("base64")}`;
  } catch {
    return null;
  }
}

export interface OgCardOptions {
  /** Small label above the title, e.g. "Tour Package" or "Culture & Heritage". */
  eyebrow?: string;
  title: string;
  /** One short line under the title, e.g. "7 Days / 6 Nights · From US$ 850". */
  subtitle?: string;
  photo?: string | null;
}

/** Renders a branded 1200×630 social preview card. */
export async function renderOgCard({ eyebrow, title, subtitle, photo }: OgCardOptions) {
  const [photoData, logo] = await Promise.all([loadPhoto(photo), loadLogo()]);
  const titleSize = title.length > 48 ? 56 : title.length > 28 ? 68 : 80;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: brandNavy,
          backgroundImage: "linear-gradient(135deg, #0a1628 0%, #1e3a5f 100%)",
          fontFamily: "sans-serif",
        }}
      >
        {photoData && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoData}
            alt=""
            width={ogSize.width}
            height={ogSize.height}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
        )}
        {/* Darken the bottom so white text stays readable on any photo */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            backgroundImage: photoData
              ? "linear-gradient(to top, rgba(10,22,40,0.95) 0%, rgba(10,22,40,0.65) 45%, rgba(10,22,40,0.15) 100%)"
              : "none",
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            padding: "56px 64px",
          }}
        >
          {/* Brand row */}
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" width={72} height={72} style={{ borderRadius: 999, border: "3px solid rgba(255,255,255,0.6)" }} />
            )}
            <div style={{ display: "flex", color: "white", fontSize: 30, fontWeight: 700 }}>{siteName}</div>
          </div>

          {/* Text block */}
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 1040 }}>
            {eyebrow && (
              <div
                style={{
                  display: "flex",
                  color: brandGold,
                  fontSize: 26,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: 4,
                  marginBottom: 14,
                }}
              >
                {eyebrow}
              </div>
            )}
            <div style={{ display: "flex", color: "white", fontSize: titleSize, fontWeight: 800, lineHeight: 1.08 }}>
              {title}
            </div>
            {subtitle && (
              <div style={{ display: "flex", color: "rgba(255,255,255,0.82)", fontSize: 32, marginTop: 20 }}>
                {subtitle}
              </div>
            )}
            <div style={{ display: "flex", width: 96, height: 6, borderRadius: 3, backgroundColor: brandGold, marginTop: 28 }} />
          </div>
        </div>
      </div>
    ),
    ogSize
  );
}
