/**
 * Booking enquiry logic shared by the admin package form, the API and the public booking form:
 * per-package hotel tiers and the price estimate.
 */

/* ───── Hotel tiers ───── */

/** One accommodation level for a package, priced per person in the package's currency. */
export interface HotelTier {
  name: string;
  price: number;
}

export const MAX_HOTEL_TIERS = 10;
const MAX_TIER_NAME = 60;

/** Suggested tier names for the admin's quick-add buttons. */
export const SUGGESTED_TIERS = ["Budget", "Standard", "Deluxe", "Luxury"];

function cleanTier(value: unknown): HotelTier | null {
  if (!value || typeof value !== "object") return null;
  const { name, price } = value as Record<string, unknown>;
  if (typeof name !== "string") return null;
  const trimmed = name.trim().slice(0, MAX_TIER_NAME);
  const amount = typeof price === "string" ? Number(price) : price;
  if (!trimmed || typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return null;
  return { name: trimmed, price: Math.round(amount * 100) / 100 };
}

/** Valid tiers from stored JSON (or an already-parsed array); invalid or duplicate entries are dropped. */
export function parseHotelTiers(value: unknown): HotelTier[] {
  let raw = value;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const tiers: HotelTier[] = [];
  for (const item of raw) {
    const tier = cleanTier(item);
    if (!tier || seen.has(tier.name.toLowerCase())) continue;
    seen.add(tier.name.toLowerCase());
    tiers.push(tier);
    if (tiers.length === MAX_HOTEL_TIERS) break;
  }
  return tiers;
}

/** JSON for the database, or null when the package has no tiers. */
export function serializeHotelTiers(value: unknown): string | null {
  const tiers = parseHotelTiers(value);
  return tiers.length > 0 ? JSON.stringify(tiers) : null;
}

/** A non-negative price, or null for blank/invalid input. */
export function toOptionalPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}

/** Largest group the booking form accepts. */
export const MAX_TRAVELLERS = 30;

/* ───── Price estimate ───── */

export interface BookingPricing {
  /** Package's starting price and its label, e.g. "per person" / "per vehicle". */
  price: number | null;
  priceLabel: string | null;
  hotelTiers: HotelTier[];
  /** Per-person price without accommodation; enables the "Include accommodation" switch. */
  tourOnlyPrice: number | null;
}

export interface Estimate {
  /** Price of one unit (a person, or the whole group for group pricing). */
  unitPrice: number;
  /** True when the unit price is multiplied by the number of travellers. */
  perPerson: boolean;
  total: number;
}

/** Whether a free-text price label means the price is per traveller (blank counts as per person). */
export function isPerPersonLabel(label: string | null | undefined): boolean {
  if (!label || !label.trim()) return true;
  return /person|pax|guest|travel+er|adult|\bpp\b|head/i.test(label);
}

/**
 * Estimated total in the package's currency, or null if the selection has no price
 * (the team then quotes it manually).
 * - accommodation off → tour-only price per person
 * - accommodation on with tiers → chosen tier's price per person
 * - otherwise → the package's own price (per person unless its label says otherwise)
 */
export function estimateTotal(
  pricing: BookingPricing,
  options: { travellers: number; tierName: string | null; includeAccommodation: boolean }
): Estimate | null {
  const travellers = Math.max(1, Math.floor(options.travellers) || 1);

  let unitPrice: number | null;
  let perPerson = true;
  if (!options.includeAccommodation && pricing.tourOnlyPrice != null) {
    unitPrice = pricing.tourOnlyPrice;
  } else if (pricing.hotelTiers.length > 0) {
    unitPrice = pricing.hotelTiers.find((t) => t.name === options.tierName)?.price ?? null;
  } else {
    unitPrice = pricing.price;
    perPerson = isPerPersonLabel(pricing.priceLabel);
  }

  if (unitPrice == null) return null;
  return { unitPrice, perPerson, total: perPerson ? unitPrice * travellers : unitPrice };
}
