import React from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import * as db from "../lib/supabase";
import catLaptopsImg from "../assets/images/hitech_cat_laptops_1797769443850.jpg";
import catPrintersImg from "../assets/images/hitech_cat_printers_1797769445806.jpg";
import catSolarImg from "../assets/images/hitech_cat_solar_1797769443141.jpg";

interface TenantShowroomBannersProps {
  tenant: db.HubTenant;
  visitorPhotos: string[];
  tenantProducts: db.HubTenantProduct[];
  onJumpToStore: () => void;
  onEnterHiTechShowroom: () => void;
}

const OFFICIAL_HITECH_LOGO = "/assets/hitech-logo-cropped.png";

/**
 * Stacked pair of equal-width, equal-height showroom banners placed on every
 * HubTenant storefront (directly under the tenant name and again under About).
 * Uses CSS Grid `auto-rows-fr` so both cards always match height seamlessly
 * down to 360px mobile screens without clipping text.
 */
export const TenantShowroomBanners: React.FC<TenantShowroomBannersProps> = ({
  tenant,
  visitorPhotos,
  tenantProducts,
  onJumpToStore,
  onEnterHiTechShowroom,
}) => {
  const logoPhoto = visitorPhotos.length > 0 ? visitorPhotos[0] : "";
  const ownerName = (tenant.contact_info?.owner_name || "").trim();

  // Gather up to 2 small preview images from this tenant's own products or extra gallery photos
  const tenantPreviewPhotos: string[] = [];
  const seen = new Set<string>();
  if (logoPhoto) seen.add(logoPhoto.trim());

  for (const prod of tenantProducts) {
    if (tenantPreviewPhotos.length >= 2) break;
    const photos = db.getProductPhotos(prod);
    for (const url of photos) {
      const trimmed = (url || "").trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        tenantPreviewPhotos.push(trimmed);
        if (tenantPreviewPhotos.length >= 2) break;
      }
    }
  }

  if (tenantPreviewPhotos.length < 2) {
    for (const url of visitorPhotos) {
      if (tenantPreviewPhotos.length >= 2) break;
      const trimmed = (url || "").trim();
      if (trimmed && !seen.has(trimmed)) {
        seen.add(trimmed);
        tenantPreviewPhotos.push(trimmed);
      }
    }
  }

  const hitechThumbs = [
    { src: catLaptopsImg, alt: "HiTech Distributors laptop" },
    { src: catPrintersImg, alt: "HiTech Distributors printer" },
    { src: catSolarImg, alt: "HiTech Distributors solar panel" },
  ];

  return (
    <div className="grid grid-cols-1 auto-rows-fr gap-3 w-full min-w-0">
      {/* BANNER 1: TENANT BANNER (soft light tint, no orange/gold/purple, no empty shop icon) */}
      <div
        className="w-full min-w-0 h-full rounded-2xl p-3 sm:p-4 flex flex-col justify-between gap-3 border shadow-sm overflow-hidden"
        style={{
          backgroundColor: "#ECF5F3",
          borderColor: "#B7D5CE",
          color: "#0F2926",
        }}
      >
        <div className="flex items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            {logoPhoto && (
              <img
                src={logoPhoto}
                alt={tenant.tenant_name}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover shrink-0 bg-white ring-2 ring-[#0F766E]/30"
              />
            )}
            <div className="min-w-0 flex-1">
              <p
                className="text-xs sm:text-sm font-black uppercase tracking-wide leading-tight break-words"
                style={{ color: "#0F2926" }}
              >
                BROWSE {tenant.tenant_name} SHOWROOM
              </p>
              {ownerName && (
                <p
                  className="text-[11px] font-semibold leading-snug mt-0.5 truncate"
                  style={{ color: "#2D5A52" }}
                >
                  ({ownerName}&apos;s Showroom)
                </p>
              )}
            </div>
          </div>

          {tenantPreviewPhotos.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              {tenantPreviewPhotos.map((src, idx) => (
                <img
                  key={`${tenant.id}-preview-${idx}`}
                  src={src}
                  alt={`${tenant.tenant_name} item ${idx + 1}`}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-cover bg-white border border-[#B7D5CE] shrink-0"
                />
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onJumpToStore}
          className="w-full py-2.5 sm:py-3 px-4 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-opacity hover:opacity-95 active:scale-[0.99] cursor-pointer shadow-sm"
          style={{
            backgroundColor: "#0F766E",
            color: "#FFFFFF",
          }}
        >
          <span>JUMP TO STORE</span>
          <ArrowDown className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* BANNER 2: HITECH DISTRIBUTORS BANNER (pure white, exact attached logo, 3 real product images, navy #071B3A button) */}
      <div
        className="w-full min-w-0 h-full rounded-2xl p-3 sm:p-4 flex flex-col justify-between gap-3 border shadow-sm overflow-hidden"
        style={{
          backgroundColor: "#FFFFFF",
          borderColor: "#CBD5E1",
          borderTopWidth: "3px",
          borderTopColor: "#FACC15",
          color: "#071B3A",
        }}
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0 flex-1 flex items-center">
            <img
              src={OFFICIAL_HITECH_LOGO}
              alt="HiTech Distributors"
              className="h-9 sm:h-11 w-auto max-w-full object-contain block"
            />
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {hitechThumbs.map((item) => (
              <img
                key={item.alt}
                src={item.src}
                alt={item.alt}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg object-cover bg-[#F4F6F9] border border-slate-200 shrink-0"
              />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onEnterHiTechShowroom}
          className="w-full py-2.5 sm:py-3 px-4 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-opacity hover:opacity-95 active:scale-[0.99] cursor-pointer shadow-sm"
          style={{
            backgroundColor: "#071B3A",
            color: "#FFFFFF",
          }}
        >
          <span>ENTER HITECH DISTRIBUTORS SHOWROOM</span>
          <ArrowRight className="w-4 h-4 shrink-0" style={{ color: "#FACC15" }} />
        </button>
      </div>
    </div>
  );
};

export default TenantShowroomBanners;
