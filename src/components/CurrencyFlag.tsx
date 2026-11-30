import {
  AE, AU, BD, BH, BR, CA, CH, CN, CZ, DK, EU, GB, HK, HU, ID, IL, IN, JP, KR, KW, LK, MV, MX,
  MY, NO, NP, NZ, OM, PH, PK, PL, QA, RU, SA, SE, SG, TH, TR, TW, US, VN, ZA,
} from "country-flag-icons/react/1x1";
import type { CURRENCIES } from "@/lib/currency";

type Country = (typeof CURRENCIES)[number]["country"];

/**
 * Square SVG flags (bundled, so no external requests). Image flags are used instead of emoji
 * because Windows doesn't render flag emoji. Only the flags we need are imported.
 */
const FLAGS: Record<Country, typeof US> = {
  AE, AU, BD, BH, BR, CA, CH, CN, CZ, DK, EU, GB, HK, HU, ID, IL, IN, JP, KR, KW, LK, MV, MX,
  MY, NO, NP, NZ, OM, PH, PK, PL, QA, RU, SA, SE, SG, TH, TR, TW, US, VN, ZA,
};

/** A country flag cropped into a circle. `className` sets the size (e.g. "w-8 h-8"). */
export default function CurrencyFlag({
  country,
  className = "w-8 h-8",
}: {
  country: Country;
  className?: string;
}) {
  const Flag = FLAGS[country];
  return (
    <span
      aria-hidden="true"
      className={`inline-block flex-shrink-0 rounded-full overflow-hidden ring-1 ring-black/10 shadow-sm bg-gray-100 ${className}`}
    >
      <Flag className="block w-full h-full" preserveAspectRatio="xMidYMid slice" />
    </span>
  );
}
