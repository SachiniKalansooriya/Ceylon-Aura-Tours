"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_CURRENCY,
  convertAmount,
  formatMoney,
  isCurrencyCode,
  type CurrencyCode,
  type RatesSnapshot,
} from "@/lib/currency";

const STORAGE_KEY = "preferred-currency";

const UNAVAILABLE_MESSAGE =
  "Currency conversion is temporarily unavailable, so prices are shown in their original currency.";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  /** Cached daily rates from the server; null when none have been cached yet. */
  snapshot: RatesSnapshot | null;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: DEFAULT_CURRENCY,
  setCurrency: () => {},
  snapshot: null,
});

/**
 * Holds the visitor's chosen currency and the server's cached rates. Rates arrive once with
 * the page, so switching currency is instant and never triggers a network request.
 */
export function CurrencyProvider({
  snapshot,
  children,
}: {
  snapshot: RatesSnapshot | null;
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(DEFAULT_CURRENCY);

  // Restore the visitor's choice after hydration (the server always renders the default).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (isCurrencyCode(saved)) setCurrencyState(saved);
    } catch {
      // storage unavailable (private mode etc.) — keep the default
    }
  }, []);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  }, []);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, snapshot }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}

function priceText(prefix: string | undefined, money: string, label?: string | null) {
  return [prefix, money, label].filter(Boolean).join(" ");
}

/** Date of the cached rates, formatted identically on server and client. */
function ratesDate(snapshot: RatesSnapshot): string {
  return new Date(snapshot.updatedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Works out how a price should be shown: converted into the visitor's currency when rates are
 * cached, otherwise in the package's own (base) currency, which is what is actually charged.
 */
function usePriceDisplay(amount: number, baseCurrency: string) {
  const { currency, snapshot } = useCurrency();
  const base = isCurrencyCode(baseCurrency) ? baseCurrency : DEFAULT_CURRENCY;
  const baseMoney = formatMoney(amount, base);

  if (currency === base) return { money: baseMoney, baseMoney, base, converted: false, unavailable: false, snapshot };

  const converted = convertAmount(amount, base, currency, snapshot?.rates);
  if (converted === null) {
    return { money: baseMoney, baseMoney, base, converted: false, unavailable: true, snapshot };
  }
  return { money: formatMoney(converted, currency), baseMoney, base, converted: true, unavailable: false, snapshot };
}

/**
 * Renders a price in the visitor's selected currency, e.g. "From € 790 per person (approx.)".
 * Converted prices are marked approximate; `amount === null` renders "Contact for price".
 */
export function Price({
  amount,
  currency,
  label,
  prefix = "From",
}: {
  amount: number | null;
  currency?: string | null;
  label?: string | null;
  prefix?: string;
}) {
  if (amount === null || amount === undefined) return <>Contact for price</>;
  return <PriceValue amount={amount} currency={currency || DEFAULT_CURRENCY} label={label} prefix={prefix} />;
}

function PriceValue({
  amount,
  currency,
  label,
  prefix,
}: {
  amount: number;
  currency: string;
  label?: string | null;
  prefix?: string;
}) {
  const { money, baseMoney, converted, unavailable } = usePriceDisplay(amount, currency);
  if (!converted) {
    return <span title={unavailable ? UNAVAILABLE_MESSAGE : undefined}>{priceText(prefix, money, label)}</span>;
  }
  return (
    <span title={`Approximate conversion. You'll be charged ${baseMoney}.`}>
      {priceText(prefix, money, label)}{" "}
      <span className="text-[0.8em] font-normal opacity-75 whitespace-nowrap">(approx.)</span>
    </span>
  );
}

/**
 * One-line explanation shown under a main price: the conversion is approximate and the
 * base-currency price is the one charged, or that conversion is currently unavailable.
 */
export function PriceNote({
  amount,
  currency,
  label,
  className = "",
}: {
  amount: number | null;
  currency?: string | null;
  label?: string | null;
  className?: string;
}) {
  const display = usePriceDisplay(amount ?? 0, currency || DEFAULT_CURRENCY);
  if (amount === null || amount === undefined) return null;

  if (display.unavailable) return <p className={className}>{UNAVAILABLE_MESSAGE}</p>;
  if (!display.converted || !display.snapshot) return null;
  return (
    <p className={className}>
      Approximate price, converted at the exchange rate of {ratesDate(display.snapshot)}. You&apos;ll be
      charged in {display.base}: {priceText("", display.baseMoney, label)}.
    </p>
  );
}
