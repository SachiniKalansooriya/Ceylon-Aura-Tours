import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa";
import { socialLinks, type SocialNetwork } from "@/lib/social";

const ICONS: Record<SocialNetwork, typeof FaInstagram> = {
  instagram: FaInstagram,
  facebook: FaFacebookF,
  tiktok: FaTiktok,
};

/** Each network's own brand colours, always shown so the icons are instantly recognisable. */
const BRAND: Record<SocialNetwork, string> = {
  instagram: "bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] hover:shadow-[#ee2a7b]/40",
  facebook: "bg-[#1877F2] hover:shadow-[#1877F2]/40",
  tiktok: "bg-black ring-1 ring-white/25 hover:shadow-[#25F4EE]/30",
};

/** Round icon links to the business's social profiles. Renders nothing if none are configured. */
export default function SocialLinks({ className = "" }: { className?: string }) {
  if (socialLinks.length === 0) return null;
  return (
    <ul className={`flex items-center gap-3 ${className}`}>
      {socialLinks.map(({ network, label, url }) => {
        const Icon = ICONS[network];
        return (
          <li key={network}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Follow us on ${label}`}
              title={label}
              className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md hover:scale-125 hover:shadow-xl focus-visible:scale-125 outline-none transition-all duration-300 ${BRAND[network]}`}
            >
              <Icon className="w-4 h-4" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
