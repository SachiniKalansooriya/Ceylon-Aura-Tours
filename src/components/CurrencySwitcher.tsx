"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheck, FiChevronDown, FiSearch } from "react-icons/fi";
import { CURRENCIES, DEFAULT_CURRENCY, type CurrencyCode } from "@/lib/currency";
import { useCurrency } from "@/components/CurrencyProvider";
import CurrencyFlag from "@/components/CurrencyFlag";

type Currency = (typeof CURRENCIES)[number];

const UNAVAILABLE_MESSAGE =
  "Currency conversion is temporarily unavailable, so prices are shown in their original currency.";

/**
 * Currency picker with a searchable, grouped list.
 * - "pill": compact button in the desktop navbar; the list pops over the page.
 * - "menu": full-width row inside the mobile menu; the list opens inline, because the menu
 *   clips anything that overflows it.
 */
export default function CurrencySwitcher({
  solid = true,
  variant = "pill",
}: {
  solid?: boolean;
  variant?: "pill" | "menu";
}) {
  const inMenu = variant === "menu";
  const { currency, setCurrency, snapshot } = useCurrency();
  const unavailable = !snapshot;
  const active = unavailable ? DEFAULT_CURRENCY : currency;
  const current = CURRENCIES.find((c) => c.code === active) ?? CURRENCIES[0];

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery("");
      // Don't pop the on-screen keyboard on touch devices.
      if (window.matchMedia("(hover: hover)").matches) searchRef.current?.focus();
    }
  }, [open]);

  const { popular, others } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (c: Currency) =>
      !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q);
    const byName = (a: Currency, b: Currency) => a.name.localeCompare(b.name);
    const all = CURRENCIES.filter(matches);
    return {
      popular: all.filter((c) => c.popular),
      others: all.filter((c) => !c.popular).sort(byName),
    };
  }, [query]);

  const choose = (code: CurrencyCode) => {
    setCurrency(code);
    setOpen(false);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={unavailable}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={unavailable ? UNAVAILABLE_MESSAGE : `Currency: ${current.name}. Change currency`}
        title={unavailable ? UNAVAILABLE_MESSAGE : "Change currency"}
        className={
          inMenu
            ? `w-full flex items-center gap-3 py-3 px-4 rounded-2xl font-medium text-left transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                open ? "bg-primary-50 text-primary-900" : "text-gray-700 hover:text-primary-900 hover:bg-primary-50"
              }`
            : `inline-flex items-center gap-2 rounded-full border font-semibold pl-1.5 pr-3 py-1.5 text-sm transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed ${
                solid
                  ? "bg-white text-gray-700 border-gray-200 hover:border-primary-900/30 hover:bg-primary-50"
                  : "bg-white/10 text-white border-white/20 hover:bg-white/20"
              } ${open ? (solid ? "ring-2 ring-primary-900/10" : "ring-2 ring-white/20") : ""}`
        }
      >
        <CurrencyFlag country={current.country} className={`w-7 h-7 ${solid ? "" : "ring-white/40"}`} />
        {inMenu ? (
          <>
            <span className="flex-1">Currency</span>
            <span className="text-sm font-semibold text-gray-500">
              {current.code} <span className="font-normal text-gray-400">{current.symbol}</span>
            </span>
          </>
        ) : (
          <span>{current.code}</span>
        )}
        <FiChevronDown
          className={`w-3.5 h-3.5 opacity-70 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={inMenu ? { height: 0, opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            animate={inMenu ? { height: "auto", opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={inMenu ? { height: 0, opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: inMenu ? 0.25 : 0.18, ease: [0.25, 0.4, 0.25, 1] }}
            className={
              inMenu
                ? "mt-1 rounded-2xl bg-white border border-gray-100 overflow-hidden"
                : "absolute right-0 top-full mt-3 z-50 w-[min(20rem,calc(100vw-2rem))] origin-top-right rounded-3xl bg-white border border-gray-100 shadow-2xl shadow-black/10 overflow-hidden"
            }
          >
            <div className="px-4 pt-4 pb-3 border-b border-gray-100">
              <p className="font-display font-bold text-gray-900">Select currency</p>
              <p className="text-xs text-gray-400 mt-0.5">Converted prices are approximate.</p>
              <label className="relative block mt-3">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search currency or country"
                  aria-label="Search currencies"
                  className="w-full rounded-xl bg-gray-50 border border-gray-200 pl-9 pr-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-primary-900/30 focus:bg-white transition-colors"
                />
              </label>
            </div>

            <div id={listId} role="listbox" aria-label="Currencies" className={`${inMenu ? "max-h-[45vh]" : "max-h-[min(22rem,60vh)]"} overflow-y-auto overscroll-contain p-2`}>
              {popular.length > 0 && (
                <Group title="Popular">
                  {popular.map((c) => (
                    <Option key={c.code} currency={c} selected={c.code === active} onSelect={choose} />
                  ))}
                </Group>
              )}
              {others.length > 0 && (
                <Group title="All currencies">
                  {others.map((c) => (
                    <Option key={c.code} currency={c} selected={c.code === active} onSelect={choose} />
                  ))}
                </Group>
              )}
              {popular.length === 0 && others.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-gray-400">No currency matches “{query}”.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 last:mb-0">
      <p className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">{title}</p>
      {children}
    </div>
  );
}

function Option({
  currency,
  selected,
  onSelect,
}: {
  currency: Currency;
  selected: boolean;
  onSelect: (code: CurrencyCode) => void;
}) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect(currency.code)}
      className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-2xl text-left transition-colors ${
        selected ? "bg-accent-50" : "hover:bg-gray-50 focus-visible:bg-gray-50"
      } outline-none`}
    >
      <CurrencyFlag
        country={currency.country}
        className={`w-8 h-8 ${selected ? "ring-2 ring-accent-500 ring-offset-2" : ""}`}
      />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-gray-900">
          {currency.code}
          <span className="ml-1.5 font-normal text-gray-400">{currency.symbol}</span>
        </span>
        <span className="block text-xs text-gray-500 truncate">{currency.name}</span>
      </span>
      {selected && <FiCheck className="w-4 h-4 text-accent-500 flex-shrink-0" />}
    </button>
  );
}
