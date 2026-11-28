import { prisma } from "@/lib/prisma";
import { ogContentType, ogSize, renderOgCard } from "@/lib/og-image";

// Generated 1200×630 social preview for each destination.
export const alt = "Sri Lanka destination guide";
export const size = ogSize;
export const contentType = ogContentType;
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dest = await prisma.destination.findUnique({
    where: { slug, published: true },
    select: { name: true, category: true, shortDesc: true, image: true },
  });
  if (!dest) {
    return renderOgCard({ eyebrow: "Destinations", title: "Explore Sri Lanka", photo: "/images/cta-bg.jpg" });
  }
  return renderOgCard({
    eyebrow: dest.category || "Sri Lanka Destination",
    title: dest.name,
    subtitle: dest.shortDesc && dest.shortDesc.length <= 70 ? dest.shortDesc : "Private tours · Local drivers",
    photo: dest.image,
  });
}
