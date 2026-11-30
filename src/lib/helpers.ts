import { DEFAULT_CURRENCY, formatMoney } from "@/lib/currency";

export function parseJSON<T>(str: string | null | undefined, fallback: T): T {
  if (!str) return fallback;
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

/** Server-side price text in the package's own currency (OG images, FAQ structured data). */
export function formatPrice(
  price: number | null,
  label?: string | null,
  currency: string = DEFAULT_CURRENCY
): string {
  if (price === null || price === undefined) return "Contact for price";
  return `From ${formatMoney(price, currency)}${label ? ` ${label}` : ""}`;
}
