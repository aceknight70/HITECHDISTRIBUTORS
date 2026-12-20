import React from "react";

export type AdPlacement =
  | "homepage-editorial"
  | "article-in-content"
  | "article-sidebar"
  | "publication-category";

interface AdSenseSlotProps {
  placement: AdPlacement;
  slotId?: string;
  label?: string;
  enabled?: boolean;
  className?: string;
}

/**
 * Reusable Google AdSense preparation component.
 * Renders a clearly distinguished, non-intrusive ad container reserved for
 * future AdSense units once an account is approved. Does NOT insert fake ads,
 * mimic purchase buttons, or obstruct essential navigation.
 */
export const AdSenseSlot: React.FC<AdSenseSlotProps> = ({
  placement,
  slotId,
  label = "Advertisement",
  enabled = true,
  className = "",
}) => {
  if (!enabled) return null;

  const sizeClass =
    placement === "article-sidebar"
      ? "min-h-[250px]"
      : placement === "article-in-content"
      ? "min-h-[120px]"
      : "min-h-[96px]";

  return (
    <aside
      aria-label={label}
      data-ad-placement={placement}
      data-ad-slot={slotId || "unconfigured"}
      className={`w-full rounded-lg border border-dashed border-[#CBD2DC] bg-[#F4F6F9] px-4 py-3 flex flex-col items-center justify-center text-center gap-1 ${sizeClass} ${className}`}
    >
      <span className="text-[11px] font-medium tracking-[0.12em] uppercase text-[#4B5563]">
        {label}
      </span>
      <p className="text-xs text-[#6B7280] max-w-md leading-relaxed">
        {slotId
          ? `Reserved advertising unit (${slotId})`
          : "Advertising space reserved for verified editorial sponsors once configured."}
      </p>
    </aside>
  );
};
