/**
 * Currency definitions and conversion helpers, shared by server and client code.
 * Rates are "units of currency per 1 USD" (the format open.er-api.com returns).
 */

/**
 * Supported currencies (all available from the rate service). Symbols are unambiguous on
 * purpose: where several currencies share a sign (kr, Rs, $), the code is used instead.
 * `popular` ones are listed first in the switcher; `country` picks the flag shown beside it.
 */
export const CURRENCIES = [
  // Popular with visitors to Sri Lanka
  { code: "USD", country: "US", symbol: "US$", name: "US Dollar", popular: true },
  { code: "EUR", country: "EU", symbol: "€", name: "Euro", popular: true },
  { code: "GBP", country: "GB", symbol: "£", name: "British Pound", popular: true },
  { code: "AUD", country: "AU", symbol: "A$", name: "Australian Dollar", popular: true },
  { code: "INR", country: "IN", symbol: "₹", name: "Indian Rupee", popular: true },
  { code: "LKR", country: "LK", symbol: "Rs", name: "Sri Lankan Rupee", popular: true },
  // Americas
  { code: "CAD", country: "CA", symbol: "C$", name: "Canadian Dollar", popular: false },
  { code: "BRL", country: "BR", symbol: "R$", name: "Brazilian Real", popular: false },
  { code: "MXN", country: "MX", symbol: "MX$", name: "Mexican Peso", popular: false },
  // Europe
  { code: "CHF", country: "CH", symbol: "CHF", name: "Swiss Franc", popular: false },
  { code: "SEK", country: "SE", symbol: "SEK", name: "Swedish Krona", popular: false },
  { code: "NOK", country: "NO", symbol: "NOK", name: "Norwegian Krone", popular: false },
  { code: "DKK", country: "DK", symbol: "DKK", name: "Danish Krone", popular: false },
  { code: "PLN", country: "PL", symbol: "zł", name: "Polish Złoty", popular: false },
  { code: "CZK", country: "CZ", symbol: "Kč", name: "Czech Koruna", popular: false },
  { code: "HUF", country: "HU", symbol: "Ft", name: "Hungarian Forint", popular: false },
  { code: "RUB", country: "RU", symbol: "₽", name: "Russian Ruble", popular: false },
  { code: "TRY", country: "TR", symbol: "₺", name: "Turkish Lira", popular: false },
  // Middle East & Africa
  { code: "AED", country: "AE", symbol: "AED", name: "UAE Dirham", popular: false },
  { code: "SAR", country: "SA", symbol: "SAR", name: "Saudi Riyal", popular: false },
  { code: "QAR", country: "QA", symbol: "QAR", name: "Qatari Riyal", popular: false },
  { code: "KWD", country: "KW", symbol: "KWD", name: "Kuwaiti Dinar", popular: false },
  { code: "OMR", country: "OM", symbol: "OMR", name: "Omani Rial", popular: false },
  { code: "BHD", country: "BH", symbol: "BHD", name: "Bahraini Dinar", popular: false },
  { code: "ILS", country: "IL", symbol: "₪", name: "Israeli Shekel", popular: false },
  { code: "ZAR", country: "ZA", symbol: "ZAR", name: "South African Rand", popular: false },
  // Asia & Pacific
  { code: "NZD", country: "NZ", symbol: "NZ$", name: "New Zealand Dollar", popular: false },
  { code: "JPY", country: "JP", symbol: "¥", name: "Japanese Yen", popular: false },
  { code: "CNY", country: "CN", symbol: "CN¥", name: "Chinese Yuan", popular: false },
  { code: "HKD", country: "HK", symbol: "HK$", name: "Hong Kong Dollar", popular: false },
  { code: "SGD", country: "SG", symbol: "S$", name: "Singapore Dollar", popular: false },
  { code: "MYR", country: "MY", symbol: "RM", name: "Malaysian Ringgit", popular: false },
  { code: "THB", country: "TH", symbol: "฿", name: "Thai Baht", popular: false },
  { code: "KRW", country: "KR", symbol: "₩", name: "South Korean Won", popular: false },
  { code: "TWD", country: "TW", symbol: "NT$", name: "Taiwan Dollar", popular: false },
  { code: "IDR", country: "ID", symbol: "Rp", name: "Indonesian Rupiah", popular: false },
  { code: "PHP", country: "PH", symbol: "₱", name: "Philippine Peso", popular: false },
  { code: "VND", country: "VN", symbol: "₫", name: "Vietnamese Dong", popular: false },
  { code: "MVR", country: "MV", symbol: "MVR", name: "Maldivian Rufiyaa", popular: false },
  { code: "PKR", country: "PK", symbol: "PKR", name: "Pakistani Rupee", popular: false },
  { code: "NPR", country: "NP", symbol: "NPR", name: "Nepalese Rupee", popular: false },
  { code: "BDT", country: "BD", symbol: "৳", name: "Bangladeshi Taka", popular: false },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const DEFAULT_CURRENCY: CurrencyCode = "USD";

/** USD-based rates; a currency may be missing if the rate service never returned it. */
export type ExchangeRates = Partial<Record<CurrencyCode, number>>;

/** The cached rates and when they were fetched from the rate service. */
export interface RatesSnapshot {
  rates: ExchangeRates;
  /** ISO timestamp of the last successful fetch. */
  updatedAt: string;
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCIES.some((c) => c.code === value);
}

/** Normalises a stored/submitted currency code, defaulting to USD. */
export function toCurrencyCode(value: unknown): CurrencyCode {
  return isCurrencyCode(value) ? value : DEFAULT_CURRENCY;
}

export function currencySymbol(code: string): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? code;
}

/** Converts between currencies, or returns null when a needed rate isn't available. */
export function convertAmount(
  amount: number,
  from: string,
  to: CurrencyCode,
  rates: ExchangeRates | null | undefined
): number | null {
  const fromCode = toCurrencyCode(from);
  if (fromCode === to) return amount;
  const fromRate = rates?.[fromCode];
  const toRate = rates?.[to];
  if (!fromRate || !toRate) return null;
  return (amount / fromRate) * toRate;
}

/** "US$ 1,250" — whole units, matching the site's existing price style. */
export function formatMoney(amount: number, code: string): string {
  return `${currencySymbol(code)} ${Math.round(amount).toLocaleString("en-US")}`;
}
