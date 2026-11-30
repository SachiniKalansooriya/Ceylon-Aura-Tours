/**
 * FAQ content for package and destination pages, built from the page's own data so it
 * stays accurate as the admin edits packages. The same items feed the visible FAQ section
 * and the FAQPage structured data (Google requires the marked-up answers to be on the page).
 */
import { formatPrice } from "@/lib/helpers";
import { DEFAULT_CURRENCY, convertAmount, formatMoney, type ExchangeRates } from "@/lib/currency";

export interface FaqItem {
  question: string;
  answer: string;
  /**
   * A price inside `answer`. `text` is the exact substring as written in the package's own
   * currency (kept in the structured data); the visible FAQ swaps it for the visitor's currency.
   */
  price?: { text: string; amount: number; currency: string; label?: string | null; prefix?: string };
}

/* ───── Best time to visit, by Sri Lanka's two monsoon regions ───── */

type Region = "east" | "southwest" | "hills" | "north-central";

const regionKeywords: Record<Region, string[]> = {
  east: ["trincomalee", "arugam", "pasikuda", "pasikudah", "batticaloa", "nilaveli", "uppuveli", "kalkudah"],
  southwest: [
    "galle", "mirissa", "unawatuna", "bentota", "hikkaduwa", "weligama", "tangalle", "colombo", "negombo",
    "kalutara", "beruwala", "ahangama", "koggala", "matara",
  ],
  hills: ["kandy", "ella", "nuwara eliya", "haputale", "horton plains", "adam", "sri pada", "knuckles", "hatton", "bandarawela"],
  "north-central": ["sigiriya", "dambulla", "anuradhapura", "polonnaruwa", "minneriya", "habarana", "kaudulla", "ritigala", "mihintale"],
};

const regionAdvice: Record<Region, string> = {
  east: "The east coast has its dry season from May to September, when the sea is calm and best for beaches, snorkelling and surfing. From November to January it is the rainiest part of the year here.",
  southwest: "The south and west of Sri Lanka are driest from December to April, the best months for beaches and sightseeing. The southwest monsoon brings more rain from May to September, though there are still plenty of sunny spells.",
  hills: "The hill country is clearest and driest from January to April, the best time for tea-country views, hiking and the scenic train. It is cooler than the coast all year, so bring a light jacket.",
  "north-central": "The Cultural Triangle can be visited all year. The driest, sunniest months are roughly January to September, while October to December brings the heaviest rain.",
};

const islandAdvice =
  "Sri Lanka is a year-round destination because its two monsoons hit different coasts at different times. The south, west and hill country are best from December to April, and the east coast from May to September.";

function regionOf(text: string): Region | null {
  const t = text.toLowerCase();
  for (const region of Object.keys(regionKeywords) as Region[]) {
    if (regionKeywords[region].some((k) => t.includes(k))) return region;
  }
  return null;
}

/** Best-time answer for one or more place names. Falls back to the island-wide pattern. */
function bestTimeAnswer(placeNames: string[], subject: string): string {
  const regions = Array.from(new Set(placeNames.map(regionOf).filter((r): r is Region => r !== null)));
  const base = regions.length === 1 ? regionAdvice[regions[0]] : islandAdvice;
  return `${base} Tell us your travel dates and we'll plan ${subject} around the best weather.`;
}

function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/* ───── Packages ───── */

export function packageFaqs(pkg: {
  title: string;
  duration: string;
  durationDays: number;
  price: number | null;
  priceLabel: string | null;
  currency: string;
  destinations: string[];
  inclusions: string[];
  exclusions: string[];
}): FaqItem[] {
  const faqs: FaqItem[] = [];

  faqs.push({
    question: `How long is the ${pkg.title} tour?`,
    answer: `This tour is ${pkg.duration}${pkg.durationDays ? ` (${pkg.durationDays} days)` : ""}. Every tour is private, so we can add or remove days to fit your schedule.`,
  });

  if (pkg.price != null) {
    const text = formatPrice(pkg.price, pkg.priceLabel, pkg.currency);
    faqs.push({
      question: `How much does the ${pkg.title} tour cost?`,
      answer: `${text}. The final price depends on your group size, travel dates and hotel choice. Message us on WhatsApp for a free, no-obligation quote.`,
      price: { text, amount: pkg.price, currency: pkg.currency, label: pkg.priceLabel, prefix: "From" },
    });
  } else {
    faqs.push({
      question: `How much does the ${pkg.title} tour cost?`,
      answer: "The price depends on your group size, travel dates and hotel choice. Message us on WhatsApp and we'll send a free, no-obligation quote within hours.",
    });
  }

  if (pkg.destinations.length > 0) {
    faqs.push({
      question: "Which places does this tour visit?",
      answer: `This tour visits ${listOf(pkg.destinations)}. You can swap or add destinations; we'll adjust the route for you.`,
    });
  }

  if (pkg.inclusions.length > 0) {
    faqs.push({
      question: "What is included in the price?",
      answer: `Included: ${listOf(pkg.inclusions)}.${pkg.exclusions.length > 0 ? ` Not included: ${listOf(pkg.exclusions)}.` : ""}`,
    });
  }

  faqs.push({
    question: "When is the best time to do this tour?",
    answer: bestTimeAnswer(pkg.destinations, "this tour"),
  });

  faqs.push({
    question: "Can I customize this itinerary?",
    answer: "Yes. Every tour is private and fully customizable. Change the pace, hotels, activities or destinations, and your local driver will follow the plan you choose.",
  });

  return faqs;
}

/* ───── Destinations ───── */

export function destinationFaqs(
  dest: { name: string; slug: string },
  tours: { durationDays: number; price: number | null; currency: string }[],
  nearby: string[],
  rates?: ExchangeRates | null
): FaqItem[] {
  const faqs: FaqItem[] = [];

  faqs.push({
    question: `What is the best time to visit ${dest.name}?`,
    answer: bestTimeAnswer([dest.name, dest.slug], `your visit to ${dest.name}`),
  });

  const days = tours.map((t) => t.durationDays).filter((d) => d > 0);
  if (days.length > 0) {
    const min = Math.min(...days);
    const max = Math.max(...days);
    faqs.push({
      question: `How many days should I spend on a tour that includes ${dest.name}?`,
      answer: `Our tours that include ${dest.name} run ${min === max ? `${min} days` : `from ${min} to ${max} days`}. Since every tour is private, we can build a shorter or longer trip around your dates.`,
    });
  }

  // Cheapest tour, compared in USD since packages may be priced in different currencies.
  // Without cached rates, only tours priced in one currency can be compared fairly.
  const priced = tours.filter((t): t is typeof t & { price: number } => t.price != null);
  const inUsd = (t: { price: number; currency: string }) => convertAmount(t.price, t.currency, DEFAULT_CURRENCY, rates);
  const comparable = priced.every((t) => inUsd(t) !== null)
    ? priced
    : priced.filter((t) => t.currency === (priced.find((x) => x.currency === DEFAULT_CURRENCY) ?? priced[0]).currency);
  const cheapest = [...comparable].sort((a, b) => (inUsd(a) ?? a.price) - (inUsd(b) ?? b.price))[0];
  if (cheapest) {
    const text = formatMoney(cheapest.price, cheapest.currency);
    faqs.push({
      question: `How much does a ${dest.name} tour cost?`,
      answer: `Tours that include ${dest.name} start from ${text}. The final price depends on group size, trip length and hotel choice. Ask us on WhatsApp for a free quote.`,
      price: { text, amount: cheapest.price, currency: cheapest.currency, prefix: "" },
    });
  } else {
    faqs.push({
      question: `How much does a ${dest.name} tour cost?`,
      answer: `Every tour is private, so the price depends on your route, group size and hotel choice. Ask us on WhatsApp for a free, no-obligation quote.`,
    });
  }

  faqs.push({
    question: `Can I combine ${dest.name} with other places in Sri Lanka?`,
    answer: `Yes. Most travellers combine ${dest.name} with ${nearby.length > 0 ? listOf(nearby) : "other highlights of the island"}. Use our trip planner or message us, and we'll design a route that fits your pace.`,
  });

  return faqs;
}

export function faqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}
