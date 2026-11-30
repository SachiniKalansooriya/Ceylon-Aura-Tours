import Navbar from "@/components/Navbar";
import Footer, { type FooterDestination } from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { prisma } from "@/lib/prisma";
import { CurrencyProvider } from "@/components/CurrencyProvider";
import { getExchangeRates } from "@/lib/exchange-rates";

// Re-render public pages at least hourly so pages without their own revalidate (About, Contact)
// pick up the daily exchange rates instead of keeping the ones from build time.
export const revalidate = 3600;

/** Featured destinations first, for the footer's "Top Destinations" links. */
async function getTopDestinations(): Promise<FooterDestination[]> {
  try {
    return await prisma.destination.findMany({
      where: { published: true },
      select: { name: true, slug: true },
      orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
      take: 6,
    });
  } catch {
    // A database hiccup should never take down every public page; the footer just omits the links.
    return [];
  }
}

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [topDestinations, ratesSnapshot] = await Promise.all([getTopDestinations(), getExchangeRates()]);
  return (
    <CurrencyProvider snapshot={ratesSnapshot}>
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer topDestinations={topDestinations} />
      <WhatsAppButton />
    </CurrencyProvider>
  );
}
