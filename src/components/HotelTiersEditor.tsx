"use client";

import { FiArrowDown, FiArrowUp, FiPlus, FiTrash2 } from "react-icons/fi";
import { MAX_HOTEL_TIERS, SUGGESTED_TIERS } from "@/lib/booking";

/** A tier row being edited; price is kept as text so the input can be blank. */
export interface TierDraft {
  key: number;
  name: string;
  price: string;
}

let nextKey = 1;
export function newTierDraft(name = "", price = ""): TierDraft {
  return { key: nextKey++, name, price };
}

/**
 * Checks the drafts before saving. Fully blank rows are ignored.
 * Returns an error message, or the tiers ready to send to the API.
 */
export function validateTierDrafts(
  drafts: TierDraft[]
): { error: string } | { tiers: { name: string; price: number }[] } {
  const rows = drafts.filter((d) => d.name.trim() || d.price.trim());
  const seen = new Set<string>();
  const tiers: { name: string; price: number }[] = [];
  for (const [i, row] of rows.entries()) {
    const name = row.name.trim();
    if (!name) return { error: `Hotel tier ${i + 1}: enter a name.` };
    const price = Number(row.price);
    if (!row.price.trim() || !Number.isFinite(price) || price < 0) {
      return { error: `Hotel tier "${name}": enter a price of 0 or more.` };
    }
    if (seen.has(name.toLowerCase())) return { error: `Hotel tier "${name}" is listed twice.` };
    seen.add(name.toLowerCase());
    tiers.push({ name, price });
  }
  return { tiers };
}

interface Props {
  tiers: TierDraft[];
  onChange: (tiers: TierDraft[]) => void;
  tourOnlyPrice: string;
  onTourOnlyPriceChange: (value: string) => void;
  currency: string;
}

/** Admin editor for a package's accommodation tiers and its optional tour-only price. */
export default function HotelTiersEditor({ tiers, onChange, tourOnlyPrice, onTourOnlyPriceChange, currency }: Props) {
  const update = (key: number, patch: Partial<TierDraft>) =>
    onChange(tiers.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  const remove = (key: number) => onChange(tiers.filter((t) => t.key !== key));
  const move = (index: number, delta: -1 | 1) => {
    const next = [...tiers];
    const [row] = next.splice(index, 1);
    next.splice(index + delta, 0, row);
    onChange(next);
  };
  const add = (name = "") => {
    if (tiers.length < MAX_HOTEL_TIERS) onChange([...tiers, newTierDraft(name)]);
  };

  const used = new Set(tiers.map((t) => t.name.trim().toLowerCase()));
  const suggestions = SUGGESTED_TIERS.filter((s) => !used.has(s.toLowerCase()));

  return (
    <div className="rounded-2xl border border-gray-200 bg-white/40 p-4 sm:p-5 space-y-4">
      <div>
        <h3 className="font-semibold text-gray-900">Hotel tiers &amp; booking prices</h3>
        <p className="text-xs text-gray-500 mt-1">
          Customers pick a tier in the booking form, and the estimate uses that tier&apos;s price per
          person ({currency}). Leave empty to use the package price above. Tip: keep the package
          price above equal to your cheapest option, since that&apos;s the &quot;From&quot; price on cards.
        </p>
      </div>

      {tiers.length > 0 && (
        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-[1fr_10rem_auto] gap-2 px-1 text-xs font-medium text-gray-500">
            <span>Tier name</span>
            <span>Price per person ({currency})</span>
            <span className="sr-only">Actions</span>
          </div>
          {tiers.map((tier, i) => (
            <div key={tier.key} className="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_10rem_auto] gap-2 items-center">
              <input
                type="text"
                value={tier.name}
                onChange={(e) => update(tier.key, { name: e.target.value })}
                maxLength={60}
                placeholder="e.g. Deluxe"
                aria-label={`Tier ${i + 1} name`}
                className="glass-input w-full col-span-2 sm:col-span-1"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={tier.price}
                onChange={(e) => update(tier.key, { price: e.target.value })}
                placeholder="e.g. 230"
                aria-label={`Tier ${i + 1} price per person in ${currency}`}
                className="glass-input w-full"
              />
              <div className="flex items-center gap-1">
                <IconButton label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <FiArrowUp />
                </IconButton>
                <IconButton label="Move down" disabled={i === tiers.length - 1} onClick={() => move(i, 1)}>
                  <FiArrowDown />
                </IconButton>
                <IconButton label="Remove tier" danger onClick={() => remove(tier.key)}>
                  <FiTrash2 />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => add()}
          disabled={tiers.length >= MAX_HOTEL_TIERS}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary-900 text-white text-sm font-medium px-4 py-2 hover:bg-primary-950 disabled:opacity-50 transition-colors"
        >
          <FiPlus className="w-4 h-4" /> Add tier
        </button>
        {tiers.length < MAX_HOTEL_TIERS &&
          suggestions.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => add(name)}
              className="rounded-full border border-gray-200 bg-white/70 text-gray-600 text-xs font-medium px-3 py-1.5 hover:border-primary-900/30 hover:text-primary-900 transition-colors"
            >
              + {name}
            </button>
          ))}
      </div>

      <div className="border-t border-gray-200/70 pt-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Tour-only price per person ({currency}) — optional
        </label>
        <input
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={tourOnlyPrice}
          onChange={(e) => onTourOnlyPriceChange(e.target.value)}
          placeholder="e.g. 150"
          className="glass-input w-full sm:w-60"
        />
        <p className="text-xs text-gray-500 mt-1">
          Price without any accommodation, used when a customer switches &quot;Include
          accommodation&quot; off. If blank, they can still switch it off, and the estimate shows
          &quot;Price on request&quot; so you quote them yourself.
        </p>
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
        danger ? "text-red-500 hover:bg-red-50" : "text-gray-500 hover:bg-gray-100"
      }`}
    >
      {children}
    </button>
  );
}
