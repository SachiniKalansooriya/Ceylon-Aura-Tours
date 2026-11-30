import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/helpers";
import { ogContentType, ogSize, renderOgCard } from "@/lib/og-image";

// Generated 1200×630 social preview for each tour package.
export const alt = "Sri Lanka tour package";
export const size = ogSize;
export const contentType = ogContentType;
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pkg = await prisma.package.findUnique({
    where: { slug, published: true },
    select: { title: true, duration: true, price: true, priceLabel: true, currency: true, image: true },
  });
  if (!pkg) {
    return renderOgCard({ eyebrow: "Tour Packages", title: "Private Sri Lanka Tours", photo: "/images/cta-bg.jpg" });
  }
  return renderOgCard({
    eyebrow: "Private Tour Package",
    title: pkg.title,
    subtitle: [pkg.duration, formatPrice(pkg.price, pkg.priceLabel, pkg.currency)].filter(Boolean).join("  ·  "),
    photo: pkg.image,
  });
}
