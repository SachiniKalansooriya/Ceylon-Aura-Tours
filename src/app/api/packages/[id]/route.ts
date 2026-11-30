import { toCurrencyCode } from "@/lib/currency";
import { serializeHotelTiers, toOptionalPrice } from "@/lib/booking";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { checkFeaturedLimit } from "@/lib/featured";
import { forgetSlugsFor, rememberOldSlug } from "@/lib/slug-redirects";

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: Props) {
  const { id } = await params;
  const pkg = await prisma.package.findUnique({ where: { id } });
  if (!pkg) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(pkg);
}

export async function PUT(request: NextRequest, { params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const limitError = await checkFeaturedLimit("package", body.featured, id);
  if (limitError) return limitError;

  const before = await prisma.package.findUnique({ where: { id }, select: { slug: true } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pkg = await prisma.package.update({
    where: { id },
    data: {
      title: body.title,
      slug: body.slug,
      description: body.description,
      highlights: body.highlights,
      duration: body.duration,
      durationDays: body.durationDays,
      price: body.price,
      priceLabel: body.priceLabel,
      currency: toCurrencyCode(body.currency),
      hotelTiers: serializeHotelTiers(body.hotelTiers),
      tourOnlyPrice: toOptionalPrice(body.tourOnlyPrice),
      image: body.image,
      images: body.images,
      destinations: body.destinations,
      itinerary: body.itinerary,
      inclusions: body.inclusions,
      exclusions: body.exclusions,
      seoTitle: body.seoTitle || null,
      seoDesc: body.seoDesc || null,
      featured: body.featured,
      published: body.published,
    },
  });
  await rememberOldSlug("package", id, before.slug, pkg.slug);

  return NextResponse.json(pkg);
}

export async function PATCH(request: NextRequest, { params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const limitError = await checkFeaturedLimit("package", body.featured, id);
  if (limitError) return limitError;

  const before = await prisma.package.findUnique({ where: { id }, select: { slug: true } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pkg = await prisma.package.update({ where: { id }, data: body });
  await rememberOldSlug("package", id, before.slug, pkg.slug);
  return NextResponse.json(pkg);
}

export async function DELETE(request: NextRequest, { params }: Props) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.package.delete({ where: { id } });
  await forgetSlugsFor("package", id);
  return NextResponse.json({ success: true });
}
