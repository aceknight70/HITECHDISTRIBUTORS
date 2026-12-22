import React, { useEffect, useState } from "react";
import { fetchCompanyLogo } from "../lib/supabase";

export const HITECH_APP_LOGO_PATH = "/assets/hitech-logo-cropped.png";

interface HitechLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "on-light" | "on-navy";
  className?: string;
}

/**
 * Renders the trimmed HiTech Distributors logo across light and navy surfaces.
 * Uses the tightly cropped horizontal brand asset so the wordmark scales
 * crisply on narrow mobile headers and larger landing banners alike.
 */
export const HitechLogo: React.FC<HitechLogoProps> = ({
  size = "md",
  variant = "on-light",
  className = "",
}) => {
  const [overrideLogoUrl, setOverrideLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const handleLogoUpdated = async () => {
      try {
        const url = await fetchCompanyLogo();
        if (mounted && url) {
          setOverrideLogoUrl(url);
        }
      } catch {
        // Keep default bundled logo
      }
    };

    window.addEventListener("ht_logo_updated", handleLogoUpdated);
    return () => {
      mounted = false;
      window.removeEventListener("ht_logo_updated", handleLogoUpdated);
    };
  }, []);

  const sizeClass =
    size === "sm"
      ? "h-8 sm:h-9 px-1 py-0.5"
      : size === "md"
      ? "h-10 sm:h-11 px-1.5 py-0.5"
      : "h-12 sm:h-16 px-1.5 py-1";

  const surfaceClass =
    variant === "on-navy"
      ? "bg-white rounded-md shadow-sm ring-1 ring-[#FACC15]/40"
      : "bg-white rounded-md";

  const activeSrc = overrideLogoUrl || HITECH_APP_LOGO_PATH;

  return (
    <span
      className={`inline-flex items-center justify-center max-w-full min-w-0 select-none shrink-0 ${sizeClass} ${surfaceClass} ${className}`}
    >
      <img
        src={activeSrc}
        alt="HiTech Distributors — Home of Digitech and Solar Solutions"
        referrerPolicy={overrideLogoUrl ? "no-referrer" : undefined}
        onError={() => {
          if (overrideLogoUrl) setOverrideLogoUrl(null);
        }}
        className="h-full w-auto max-w-full object-contain block pointer-events-none"
      />
    </span>
  );
};
