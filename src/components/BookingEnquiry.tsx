"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { FiCalendar, FiCheck, FiMinus, FiPlus, FiTag } from "react-icons/fi";
import { Price, useCurrency } from "@/components/CurrencyProvider";
import { convertAmount, formatMoney, toCurrencyCode } from "@/lib/currency";
import {
  MAX_TRAVELLERS,
  estimateTotal,
  type BookingPricing,
  type HotelTier,
} from "@/lib/booking";
import { buildSimpleWhatsAppUrl } from "@/lib/whatsapp";

interface Props {
  packageTitle: string;
  duration: string;
  packageUrl: string;
  /** Currency the package's prices are entered in (what the customer is charged). */
  currency: string;
  price: number | null;
  priceLabel: string | null;
  hotelTiers: HotelTier[];
  tourOnlyPrice: number | null;
}

type Field = "name" | "email" | "phone" | "travellers" | "date";

const MAX_NOTES = 1000;
const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
const isValidPhone = (v: string) => /^[+()\d\s-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 7;

const inputClass =
  "w-full px-4 py-3 rounded-xl border bg-gray-50/50 text-gray-900 placeholder:text-gray-300 focus:ring-2 focus:bg-white outline-none transition-all duration-200";
const inputState = (invalid: boolean) =>
  invalid
    ? "border-red-300 focus:border-red-400 focus:ring-red-100"
    : "border-gray-200 focus:border-primary-900/40 focus:ring-primary-900/10";

/** Today's date as yyyy-mm-dd in the visitor's own time zone. */
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** Booking request form for a tour package; sends a formatted request to WhatsApp. */
export default function BookingEnquiry(props: Props) {
  const { packageTitle, duration, packageUrl, price, priceLabel, hotelTiers, tourOnlyPrice } = props;
  const base = toCurrencyCode(props.currency);
  const { currency: viewCurrency, snapshot } = useCurrency();
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const pricing: BookingPricing = { price, priceLabel, hotelTiers, tourOnlyPrice };
  // The "Include accommodation" switch appears whenever there's an accommodation choice to make.
  const canExcludeHotels = hotelTiers.length > 0 || tourOnlyPrice != null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [travellers, setTravellers] = useState(2);
  const [travellersText, setTravellersText] = useState("2");
  const [date, setDate] = useState("");
  const [minDate, setMinDate] = useState<string>();
  const [includeHotels, setIncludeHotels] = useState(true);
  const [tierName, setTierName] = useState<string | null>(hotelTiers[0]?.name ?? null);
  const [notes, setNotes] = useState("");
  const [coupon, setCoupon] = useState("");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sentUrl, setSentUrl] = useState<string | null>(null);

  // Set after hydration so server and client markup match.
  useEffect(() => setMinDate(todayIso()), []);

  /** Updates the group size, clamped to the allowed range. */
  const changeTravellers = (n: number) => {
    const count = Math.min(MAX_TRAVELLERS, Math.max(1, Math.round(n) || 1));
    setTravellers(count);
    setTravellersText(String(count));
    setErrors((e) => ({ ...e, travellers: undefined }));
  };

  const estimate = useMemo(
    () =>
      estimateTotal(pricing, {
        travellers,
        tierName,
        includeAccommodation: canExcludeHotels ? includeHotels : true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [travellers, tierName, includeHotels, price, priceLabel, hotelTiers, tourOnlyPrice]
  );

  /** Amount in the visitor's chosen currency, falling back to the charged currency. */
  const show = (amount: number) => {
    const converted = viewCurrency === base ? null : convertAmount(amount, base, viewCurrency, snapshot?.rates);
    return converted === null
      ? { text: formatMoney(amount, base), approx: false }
      : { text: formatMoney(converted, viewCurrency), approx: true };
  };

  const accommodationText = !includeHotels && canExcludeHotels
    ? "Not included (tour only)"
    : hotelTiers.length > 0
      ? `Included (${tierName})`
      : "Included";

  function validate(): Partial<Record<Field, string>> {
    const next: Partial<Record<Field, string>> = {};
    if (!name.trim()) next.name = "Please enter your name.";
    if (!email.trim()) next.email = "Please enter your email.";
    else if (!isValidEmail(email)) next.email = "Please enter a valid email address.";
    if (phone.trim() && !isValidPhone(phone)) next.phone = "Please enter a valid phone number, with country code.";
    const count = Number(travellersText);
    if (!Number.isInteger(count) || count < 1 || count > MAX_TRAVELLERS) {
      next.travellers = `Choose between 1 and ${MAX_TRAVELLERS} travellers.`;
    }
    if (!date) next.date = "Please choose a start date.";
    else if (minDate && date < minDate) next.date = "Please choose a date from today onwards.";
    return next;
  }

  function buildMessage(): string {
    const lines: string[] = [
      "Hi! I'd like to request a booking.",
      "",
      `*Tour:* ${packageTitle} (${duration})`,
      packageUrl,
      "",
      `*Name:* ${name.trim()}`,
      `*Email:* ${email.trim()}`,
    ];
    if (phone.trim()) lines.push(`*Phone / WhatsApp:* ${phone.trim()}`);
    lines.push(
      `*Travellers:* ${travellers}`,
      `*Start date:* ${formatDate(date)}`,
      `*Accommodation:* ${accommodationText}`
    );
    if (coupon.trim()) lines.push(`*Coupon code:* ${coupon.trim().toUpperCase()}`);
    if (notes.trim()) lines.push("", "*Changes I'd like:*", notes.trim());

    lines.push("");
    if (estimate) {
      const breakdown = estimate.perPerson
        ? `${formatMoney(estimate.unitPrice, base)} × ${travellers} traveller${travellers === 1 ? "" : "s"}`
        : `${formatMoney(estimate.unitPrice, base)}${priceLabel ? ` ${priceLabel}` : ""}`;
      lines.push(`*Estimated total:* ${formatMoney(estimate.total, base)} (${breakdown})`);
      const converted = show(estimate.total);
      if (converted.approx) lines.push(`≈ ${converted.text} in ${viewCurrency} (approximate)`);
    } else {
      lines.push("*Estimated total:* please send me a quote");
    }
    lines.push("", "Please confirm availability and the final price. Thank you!");
    return lines.join("\n");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    const first = (["name", "email", "phone", "travellers", "date"] as Field[]).find((f) => found[f]);
    if (first) {
      document.getElementById(id(first))?.focus();
      return;
    }
    const url = buildSimpleWhatsAppUrl(buildMessage());
    // Open WhatsApp in a new tab; fall back to the same tab if pop-ups are blocked.
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;
    setSentUrl(url);
  }

  const fromPrice =
    price ??
    (() => {
      const options = [...hotelTiers.map((t) => t.price), ...(tourOnlyPrice != null ? [tourOnlyPrice] : [])];
      return options.length > 0 ? Math.min(...options) : null;
    })();

  const errorText = (field: Field) =>
    errors[field] ? (
      <p id={id(`${field}-error`)} className="text-xs text-red-500 mt-1.5">
        {errors[field]}
      </p>
    ) : null;
  const a11y = (field: Field) => ({
    id: id(field),
    "aria-invalid": !!errors[field] || undefined,
    "aria-describedby": errors[field] ? id(`${field}-error`) : undefined,
  });

  return (
    <div className="rounded-3xl bg-white border border-gray-100 shadow-xl shadow-primary-950/5 overflow-hidden">
      {/* Header */}
      <div className="relative bg-primary-950 px-6 py-6 overflow-hidden">
        <div aria-hidden="true" className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-accent-500/20 blur-2xl" />
        <p className="relative text-[10px] font-bold uppercase tracking-[0.25em] text-accent-400">Book this journey</p>
        <h2 className="relative font-display text-xl font-bold text-white mt-1.5">Request your dates</h2>
        <p className="relative text-white/70 text-sm mt-2">
          {fromPrice != null ? (
            <span className="text-white font-semibold text-base">
              <Price amount={fromPrice} currency={base} label={price != null ? priceLabel : "per person"} />
            </span>
          ) : (
            "Tailored quote for your group"
          )}
        </p>
      </div>

      {sentUrl ? (
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-[#BCD5AC]/40 flex items-center justify-center mx-auto">
            <FiCheck className="w-7 h-7 text-primary-900" />
          </div>
          <h3 className="font-display text-lg font-bold text-gray-900 mt-4">Almost there!</h3>
          <p className="text-sm text-gray-500 mt-2">
            WhatsApp opened with your booking request. Just tap <strong>send</strong> there and we&apos;ll
            reply with availability and your final price.
          </p>
          <a
            href={sentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-[#BCD5AC] text-black px-6 py-3 rounded-full font-bold text-sm hover:bg-[#a9c897] transition-colors"
          >
            <FaWhatsapp className="w-4 h-4" /> Open WhatsApp again
          </a>
          <button
            type="button"
            onClick={() => setSentUrl(null)}
            className="mt-3 text-sm font-medium text-gray-500 hover:text-primary-900 transition-colors"
          >
            Edit my request
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-7">
          {/* 1 · Details */}
          <Step number={1} title="Your details">
            <div>
              <Label htmlFor={id("name")}>Full name</Label>
              <input
                {...a11y("name")}
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Perera"
                className={`${inputClass} ${inputState(!!errors.name)}`}
              />
              {errorText("name")}
            </div>
            <div>
              <Label htmlFor={id("email")}>Email</Label>
              <input
                {...a11y("email")}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
                className={`${inputClass} ${inputState(!!errors.email)}`}
              />
              {errorText("email")}
            </div>
            <div>
              <Label htmlFor={id("phone")} optional>
                Phone or WhatsApp
              </Label>
              <input
                {...a11y("phone")}
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+44 7700 900123"
                className={`${inputClass} ${inputState(!!errors.phone)}`}
              />
              {errorText("phone")}
            </div>
          </Step>

          {/* 2 · Trip */}
          <Step number={2} title="Your trip">
            <div>
              <Label htmlFor={id("travellers")}>Travellers</Label>
              <div className="flex items-stretch gap-2">
                <StepperButton
                  label="Fewer travellers"
                  disabled={travellers <= 1}
                  onClick={() => changeTravellers(travellers - 1)}
                >
                  <FiMinus />
                </StepperButton>
                <input
                  {...a11y("travellers")}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_TRAVELLERS}
                  value={travellersText}
                  onChange={(e) => {
                    setTravellersText(e.target.value);
                    const n = Number(e.target.value);
                    if (Number.isInteger(n) && n >= 1 && n <= MAX_TRAVELLERS) changeTravellers(n);
                  }}
                  onBlur={() => changeTravellers(Number(travellersText))}
                  className={`${inputClass} ${inputState(!!errors.travellers)} text-center font-semibold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
                />
                <StepperButton
                  label="More travellers"
                  disabled={travellers >= MAX_TRAVELLERS}
                  onClick={() => changeTravellers(travellers + 1)}
                >
                  <FiPlus />
                </StepperButton>
              </div>
              {errorText("travellers")}
            </div>

            <div>
              <Label htmlFor={id("date")}>Start date</Label>
              <div className="relative">
                <FiCalendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                  {...a11y("date")}
                  type="date"
                  min={minDate}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setErrors((er) => ({ ...er, date: undefined }));
                  }}
                  className={`${inputClass} ${inputState(!!errors.date)} pl-11`}
                />
              </div>
              {errorText("date") ?? (
                <p className="text-xs text-gray-400 mt-1.5">Flexible? Pick your best guess and we&apos;ll work around it.</p>
              )}
            </div>

            {canExcludeHotels && (
              <div className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 border border-gray-100 px-4 py-3">
                <div>
                  <p id={id("hotels-label")} className="text-sm font-semibold text-gray-800">
                    Include accommodation
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {includeHotels ? "We book your hotels for every night." : "Tour, driver and vehicle only."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeHotels}
                  aria-labelledby={id("hotels-label")}
                  onClick={() => setIncludeHotels((v) => !v)}
                  className={`relative flex-shrink-0 w-12 h-7 rounded-full transition-colors duration-300 ${
                    includeHotels ? "bg-primary-900" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 ${
                      includeHotels ? "translate-x-5" : ""
                    }`}
                  />
                </button>
              </div>
            )}

            {hotelTiers.length > 0 && includeHotels && (
              <fieldset>
                <legend className="block text-sm font-semibold text-gray-700 mb-2">Hotel tier</legend>
                <div className="grid grid-cols-2 gap-2">
                  {hotelTiers.map((tier) => {
                    const selected = tier.name === tierName;
                    const money = show(tier.price);
                    return (
                      <label
                        key={tier.name}
                        className={`relative cursor-pointer rounded-2xl border-2 px-3.5 py-3 transition-all duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-900/20 ${
                          selected
                            ? "border-primary-900 bg-primary-50/60"
                            : "border-gray-100 bg-white hover:border-gray-200"
                        }`}
                      >
                        <input
                          type="radio"
                          name={id("tier")}
                          value={tier.name}
                          checked={selected}
                          onChange={() => setTierName(tier.name)}
                          className="sr-only"
                        />
                        {selected && (
                          <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-primary-900 text-white flex items-center justify-center">
                            <FiCheck className="w-3 h-3" />
                          </span>
                        )}
                        <span className="block text-sm font-bold text-gray-900 pr-6 break-words">{tier.name}</span>
                        <span className="block text-xs text-gray-500 mt-1">
                          {money.approx && "≈ "}
                          {money.text} <span className="text-gray-400">pp</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </Step>

          {/* 3 · Extras */}
          <Step number={3} title="Anything else?">
            <div>
              <Label htmlFor={id("notes")} optional>
                What would you like to change?
              </Label>
              <textarea
                id={id("notes")}
                rows={3}
                maxLength={MAX_NOTES}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Extra beach days, a slower pace, dietary needs, a special occasion…"
                className={`${inputClass} ${inputState(false)} resize-none`}
              />
            </div>
          </Step>

          {/* Summary */}
          <div className="rounded-2xl bg-primary-950 text-white p-5" aria-live="polite">
            {estimate ? (
              <>
                <div className="flex items-start justify-between gap-3 text-sm text-white/70">
                  <span>
                    {!includeHotels && canExcludeHotels ? "Tour only" : hotelTiers.length > 0 ? `${tierName} accommodation` : "Tour price"}
                    <br />
                    {estimate.perPerson ? (
                      <>
                        {show(estimate.unitPrice).text} × {travellers} traveller{travellers === 1 ? "" : "s"}
                      </>
                    ) : (
                      <>
                        {show(estimate.unitPrice).text} {priceLabel}
                      </>
                    )}
                  </span>
                  <span className="text-white font-medium whitespace-nowrap">{show(estimate.total).text}</span>
                </div>
                <div className="border-t border-white/10 my-4" />
                <div className="flex items-end justify-between gap-3">
                  <span className="text-sm font-semibold">Estimated total</span>
                  <span className="font-display text-2xl font-bold text-accent-400 whitespace-nowrap">
                    {show(estimate.total).approx && <span className="text-base align-middle mr-1">≈</span>}
                    {show(estimate.total).text}
                  </span>
                </div>
                <p className="text-xs text-white/50 mt-3 leading-relaxed">
                  {show(estimate.total).approx
                    ? `Approximate conversion. You'd be charged ${formatMoney(estimate.total, base)}. `
                    : ""}
                  An estimate for the options above. We confirm the final price in writing before you pay anything.
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold">Price on request</p>
                <p className="text-xs text-white/60 mt-1.5 leading-relaxed">
                  Send your request and we&apos;ll reply with a tailored quote for these options.
                </p>
              </>
            )}
          </div>

          <div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-3 bg-[#000080] text-white px-6 py-4 rounded-full font-bold text-base hover:bg-[#000000] transition-all duration-300 shadow-lg shadow-[#000080]/20 hover:-translate-y-0.5"
            >
              <FaWhatsapp className="w-5 h-5" />
              Request this booking
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              Opens WhatsApp with your request ready to send. No payment needed now.
            </p>
          </div>
        </form>
      )}
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="flex items-center gap-2.5 text-sm font-bold text-gray-900">
        <span className="w-6 h-6 rounded-full bg-accent-500 text-white text-xs flex items-center justify-center">
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Label({ htmlFor, optional, children }: { htmlFor: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="flex items-baseline justify-between text-sm font-semibold text-gray-700 mb-1.5">
      {children}
      {optional && <span className="text-xs font-normal text-gray-400">Optional</span>}
    </label>
  );
}

function StepperButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="w-12 flex-shrink-0 rounded-xl border border-gray-200 bg-white text-gray-600 flex items-center justify-center hover:border-primary-900/30 hover:text-primary-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
    >
      {children}
    </button>
  );
}
