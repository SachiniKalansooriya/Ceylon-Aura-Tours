import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CURRENCIES, type ExchangeRates, type RatesSnapshot } from "@/lib/currency";

/** Free, key-less service; its rates refresh once a day. */
const RATES_URL = "https://open.er-api.com/v6/latest/USD";

/** SiteSetting row that persists the last good rates, so they survive restarts and API outages. */
const SETTING_KEY = "exchange-rates";

const ONE_HOUR_MS = 60 * 60 * 1000;
/** Rates are considered fresh for a day; after that the next request refreshes them. */
const MAX_AGE_MS = 24 * ONE_HOUR_MS;
/** After a failed refresh, wait this long before trying the rate service again. */
const RETRY_AFTER_MS = ONE_HOUR_MS;
const FETCH_TIMEOUT_MS = 5000;

/**
 * In-memory copy of the cached rates, shared by every request this server instance handles.
 * `undefined` = not loaded from the database yet; `null` = loaded, but nothing cached.
 */
let memory: RatesSnapshot | null | undefined;
let lastAttempt = 0;
let inFlight: Promise<RatesSnapshot | null> | null = null;

/** Under a day old, and covers every supported currency (so newly added ones get fetched). */
function isFresh(snapshot: RatesSnapshot | null | undefined): boolean {
  return (
    !!snapshot &&
    Date.now() - new Date(snapshot.updatedAt).getTime() < MAX_AGE_MS &&
    CURRENCIES.every(({ code }) => snapshot.rates[code])
  );
}

function parseSnapshot(value: string): RatesSnapshot | null {
  try {
    const data = JSON.parse(value) as RatesSnapshot;
    if (!data?.rates || typeof data.updatedAt !== "string") return null;
    return data;
  } catch {
    return null;
  }
}

async function readStored(): Promise<RatesSnapshot | null> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY } });
    return row ? parseSnapshot(row.value) : null;
  } catch {
    return null; // database unavailable — behave as if nothing is cached
  }
}

async function saveStored(snapshot: RatesSnapshot): Promise<void> {
  try {
    const value = JSON.stringify(snapshot);
    await prisma.siteSetting.upsert({
      where: { key: SETTING_KEY },
      update: { value },
      create: { key: SETTING_KEY, value },
    });
  } catch {
    // Not fatal: the in-memory copy still serves this instance.
  }
}

async function fetchFromService(): Promise<RatesSnapshot | null> {
  try {
    const res = await fetch(RATES_URL, {
      // Must be cacheable: pages are pre-rendered (ISR), and a "no-store" fetch would make Next.js
      // abort the static render. An hour of fetch caching is fine — the rates only change daily.
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string; rates?: Record<string, number> };
    if (data.result !== "success" || !data.rates) return null;

    const rates: ExchangeRates = {};
    for (const { code } of CURRENCIES) {
      const rate = data.rates[code];
      if (typeof rate === "number" && rate > 0) rates[code] = rate;
    }
    if (Object.keys(rates).length === 0) return null;
    return { rates, updatedAt: new Date().toISOString() };
  } catch (err) {
    // Let Next.js's internal control-flow errors through instead of treating them as an outage.
    unstable_rethrow(err);
    return null;
  }
}

async function refresh(): Promise<RatesSnapshot | null> {
  // Another server instance may have refreshed the shared database copy already.
  const stored = await readStored();
  if (isFresh(stored)) return (memory = stored);

  lastAttempt = Date.now();
  const fetched = await fetchFromService();
  if (fetched) {
    await saveStored(fetched);
    return (memory = fetched);
  }
  // Rate service down: keep serving the last cached rates, however old.
  return (memory = stored ?? memory ?? null);
}

/**
 * Exchange rates, fetched from the rate service at most once a day and cached in memory and
 * in the database. Returns the last cached rates if the service is unavailable, or null if
 * nothing has ever been cached (prices then show in their original currency).
 */
export async function getExchangeRates(): Promise<RatesSnapshot | null> {
  if (memory === undefined) memory = await readStored();
  if (isFresh(memory)) return memory;
  if (Date.now() - lastAttempt < RETRY_AFTER_MS) return memory;

  inFlight ??= refresh().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
