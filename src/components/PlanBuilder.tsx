"use client";

import { useState } from "react";
import Image from "next/image";
import { FaWhatsapp } from "react-icons/fa";
import { FiCheck, FiUsers, FiCalendar, FiSearch, FiPlus, FiX } from "react-icons/fi";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface Destination {
  name: string;
  slug: string;
  category: string;
  image: string | null;
  shortDesc: string | null;
}

interface PlanBuilderProps {
  destinations: Destination[];
}

export default function PlanBuilder({ destinations }: PlanBuilderProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [travelers, setTravelers] = useState<number>(2);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");

  const categories = ["All", ...Array.from(new Set(destinations.map((d) => d.category)))];

  const query = search.trim().toLowerCase();
  const filtered = destinations.filter((d) => {
    if (activeCategory !== "All" && d.category !== activeCategory) return false;
    if (!query) return true;
    return (
      d.name.toLowerCase().includes(query) ||
      d.category.toLowerCase().includes(query) ||
      (d.shortDesc?.toLowerCase().includes(query) ?? false)
    );
  });

  function toggleDestination(name: string) {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((d) => d !== name) : [...prev, name]
    );
  }

  function handleInquire() {
    const url = buildWhatsAppUrl(selected, travelers, dateFrom, dateTo);
    window.open(url, "_blank");
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
      {/* Destination Picker */}
      <div className="lg:col-span-2">
        <h2 className="font-display text-2xl font-bold text-gray-900 mb-2">
          Select Your Destinations
        </h2>
        <p className="text-gray-500 mb-6">
          Pick the places you want to visit. We&apos;ll craft the perfect itinerary for you.
        </p>

        {/* Search */}
        <div className="relative mb-4">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search destinations..."
            aria-label="Search destinations"
            className="glass-input w-full !pl-11 !pr-10 text-base sm:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                activeCategory === cat
                  ? "bg-gradient-to-r from-primary-900 to-primary-950 text-white shadow-md shadow-primary-900/25"
                  : "bg-white/50 backdrop-blur-sm border border-white/40 text-gray-600 hover:bg-white/70 hover:border-primary-900/30"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Destination Grid */}
        {filtered.length === 0 ? (
          <div className="glass-card p-8 text-center text-gray-500">
            No destinations match &ldquo;{search}&rdquo;
            {activeCategory !== "All" && <> in {activeCategory}</>}.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((dest) => {
              const isSelected = selected.includes(dest.name);
              return (
                <div
                  key={dest.slug}
                  className={`flex flex-col rounded-2xl overflow-hidden transition-all duration-200 ${
                    isSelected
                      ? "bg-primary-900/10 border-2 border-primary-900/40 shadow-md shadow-primary-900/10"
                      : "bg-white/50 backdrop-blur-sm border-2 border-white/40 hover:border-primary-900/30"
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-gray-100">
                    {dest.image ? (
                      <Image
                        src={dest.image}
                        alt={dest.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 33vw, 22vw"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl bg-gradient-to-br from-primary-900/10 to-accent-100/30">
                        📍
                      </div>
                    )}
                    <span className="absolute top-2 left-2 bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-full">
                      {dest.category}
                    </span>
                    {isSelected && (
                      <span className="absolute top-2 right-2 bg-gradient-to-r from-primary-900 to-primary-950 text-white rounded-full p-1 shadow-sm">
                        <FiCheck className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col flex-1 p-4">
                    <h3 className="font-semibold text-gray-900">{dest.name}</h3>
                    {dest.shortDesc && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{dest.shortDesc}</p>
                    )}
                    <div className="flex-1 min-h-3" />
                    <button
                      type="button"
                      onClick={() => toggleDestination(dest.name)}
                      aria-pressed={isSelected}
                      className={`mt-auto w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                        isSelected
                          ? "bg-white text-primary-900 border border-primary-900/30 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                          : "bg-gradient-to-r from-primary-900 to-primary-950 text-white shadow-md shadow-primary-900/20 hover:-translate-y-0.5"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <FiCheck className="w-4 h-4" /> Added &middot; Remove
                        </>
                      ) : (
                        <>
                          <FiPlus className="w-4 h-4" /> Add to Trip
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Summary Sidebar */}
      <div className="lg:col-span-1">
        <div className="lg:sticky lg:top-24 glass-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-bold text-gray-900 mb-4">
            Your Trip Summary
          </h3>

          {/* Selected */}
          <div className="mb-6">
            <label className="text-sm font-medium text-gray-600 mb-2 block">
              Selected Destinations ({selected.length})
            </label>
            {selected.length === 0 ? (
              <p className="text-sm text-gray-400 italic">
                Pick destinations from the left
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {selected.map((name) => (
                  <span
                    key={name}
                    onClick={() => toggleDestination(name)}
                    className="bg-primary-900/10 text-primary-900 text-xs font-medium px-3 py-1.5 rounded-full cursor-pointer hover:bg-primary-900/20 border border-primary-900/25 transition-colors"
                  >
                    {name} &times;
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Travelers */}
          <div className="mb-4">
            <label className="text-sm font-medium text-gray-600 mb-2 flex items-center gap-2">
              <FiUsers className="w-4 h-4" />
              Travelers
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={travelers}
              onChange={(e) => setTravelers(Number(e.target.value))}
              className="glass-input w-full text-sm"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
            <div className="min-w-0">
              <label className="text-sm font-medium text-gray-600 mb-2 flex items-center gap-1">
                <FiCalendar className="w-3 h-3" />
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => setDateFrom(e.target.value)}
                className="glass-input block w-full min-w-0 max-w-full min-h-[48px] appearance-none text-base sm:text-sm"
              />
            </div>
            <div className="min-w-0">
              <label className="text-sm font-medium text-gray-600 mb-2 flex items-center gap-1">
                <FiCalendar className="w-3 h-3" />
                To
              </label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
                className="glass-input block w-full min-w-0 max-w-full min-h-[48px] appearance-none text-base sm:text-sm"
              />
            </div>
          </div>

          {/* WhatsApp Button */}
          <button
            onClick={handleInquire}
            disabled={selected.length === 0}
            className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-black transition-all duration-300 ${
              selected.length > 0
                ? "bg-[#BCD5AC] shadow-lg shadow-green-500/30 hover:shadow-xl hover:shadow-green-500/50 hover:-translate-y-0.5"
                : "bg-gray-300 cursor-not-allowed"
            }`}
          >
            <FaWhatsapp className="w-5 h-5" />
            Inquire on WhatsApp
          </button>
          {selected.length === 0 && (
            <p className="text-xs text-gray-400 text-center mt-2">
              Select at least one destination
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
