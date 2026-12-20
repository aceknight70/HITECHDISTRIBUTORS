import React, { useState, useEffect } from "react";
import { fetchCompanyLogo } from "../lib/supabase";

interface HitechLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "on-light" | "on-navy";
  className?: string;
}

/**
 * Preserves the original HiTech Distributors brand mark with its distinctive
 * stylised first "H" and thin yellow outline (#FACC15) around the lettering
 * across light and navy colour variations. Renders uploaded Supabase company
 * logo when configured by management.
 */
export const HitechLogo: React.FC<HitechLogoProps> = ({
  size = "md",
  variant = "on-light",
  className = "",
}) => {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const loadLogo = async () => {
      try {
        const url = await fetchCompanyLogo();
        if (mounted && url) {
          setLogoUrl(url);
        }
      } catch {
        // Fallback to vector mark
      }
    };

    loadLogo();
    const handleStorageChange = () => {
      loadLogo();
    };
    window.addEventListener("ht_logo_updated", handleStorageChange);
    return () => {
      mounted = false;
      window.removeEventListener("ht_logo_updated", handleStorageChange);
    };
  }, []);

  if (logoUrl) {
    const imgHeight = size === "sm" ? "h-8" : size === "md" ? "h-10" : "h-14";
    return (
      <span className={`inline-flex items-center select-none whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={logoUrl}
          alt="HiTech Distributors"
          referrerPolicy="no-referrer"
          className={`${imgHeight} w-auto object-contain`}
          onError={() => setLogoUrl(null)}
        />
      </span>
    );
  }

  const heightClass = size === "sm" ? "h-8" : size === "md" ? "h-10" : "h-14";
  const wordmarkFill = variant === "on-navy" ? "#FFFFFF" : "#071B3A";
  const subTextColor = variant === "on-navy" ? "#FFFFFF" : "#071B3A";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 218 52"
        className={`${heightClass} w-auto shrink-0`}
        role="img"
        aria-label="HiTech Distributors"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Stylised first H badge in official Navy (#071B3A) & Red (#D71920) with thin yellow outline */}
        <rect
          x="1.5"
          y="2"
          width="48"
          height="48"
          rx="6"
          fill="#071B3A"
          stroke="#FACC15"
          strokeWidth="1.5"
        />
        {/* Stylised architectural first H with angled crossbar */}
        <path
          d="M12 10H20V22L31 18V10H39V42H31V27L20 31V42H12V10Z"
          fill="#FFFFFF"
          stroke="#FACC15"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* Sharp HiTech red energy slash across the stylised H */}
        <polygon points="10,27 41,16 41,21 10,32" fill="#D71920" />

        {/* Wordmark "HiTech" with subtle thin yellow outline around lettering */}
        <text
          x="60"
          y="30"
          fontFamily="Archivo, system-ui, sans-serif"
          fontWeight="800"
          fontSize="26"
          letterSpacing="-0.5"
          fill={wordmarkFill}
          stroke="#FACC15"
          strokeWidth="0.7"
          paintOrder="stroke fill"
        >
          Hi<tspan fill="#D71920">Tech</tspan>
        </text>

        {/* Subtitle "DISTRIBUTORS" */}
        <text
          x="61"
          y="45"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          fontWeight="700"
          fontSize="10"
          letterSpacing="3.1"
          fill={subTextColor}
          opacity="0.88"
        >
          DISTRIBUTORS
        </text>
      </svg>
    </span>
  );
};
