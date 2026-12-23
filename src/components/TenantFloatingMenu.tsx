import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, LogOut, MessageSquare, Store, X } from "lucide-react";
import * as db from "../lib/supabase";

interface TenantFloatingMenuProps {
  tenant: db.HubTenant;
  tenantFirstName: string;
  tenantOwnWaDigits: string;
  tenantDirectMessage: string;
  hitechContactWaDigits: string;
  storefrontEnquiryWaDigits: string;
  storefrontEnquiryLoaded: boolean;
  storefrontEnquiryMessage: string;
  storefrontEnquiryNotice: string | null;
  onSetStorefrontEnquiryWhatsapp: (value: string) => void;
  onSetStorefrontEnquiryLoaded: (loaded: boolean) => void;
  onSetStorefrontEnquiryNotice: (notice: string | null) => void;
  onContactHiTechClick: () => void;
  onExit: () => void;
}

/**
 * Compact round floating action button (~56px) fixed at bottom-right of every
 * HubTenant storefront. Starts closed on load/tenant change, closes on outside
 * click, and never opens WhatsApp simply from tapping the round button.
 */
export const TenantFloatingMenu: React.FC<TenantFloatingMenuProps> = ({
  tenant,
  tenantFirstName,
  tenantOwnWaDigits,
  tenantDirectMessage,
  hitechContactWaDigits,
  storefrontEnquiryWaDigits,
  storefrontEnquiryLoaded,
  storefrontEnquiryMessage,
  storefrontEnquiryNotice,
  onSetStorefrontEnquiryWhatsapp,
  onSetStorefrontEnquiryLoaded,
  onSetStorefrontEnquiryNotice,
  onContactHiTechClick,
  onExit,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Always start closed when opening or switching tenant stores
  useEffect(() => {
    setIsOpen(false);
  }, [tenant.id]);

  // Close panel when clicking or tapping outside
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const logEnquiryTap = () => {
    db.hitechLogStorefrontEnquiry(tenant.referral_code)
      .then((res) => {
        if (!res.ok) {
          onSetStorefrontEnquiryNotice(res.message || "Enquiry tap could not be recorded on the server.");
        }
      })
      .catch((err) => {
        onSetStorefrontEnquiryNotice(
          db.formatConnectionErrorMessage(
            err?.message,
            "Enquiry tap could not be recorded on the server."
          )
        );
      });
  };

  const handlePendingEnquiryClick = async () => {
    onSetStorefrontEnquiryNotice(null);
    try {
      const res = await db.hitechGetEnquiryWhatsapp();
      onSetStorefrontEnquiryWhatsapp(res.number);
      onSetStorefrontEnquiryLoaded(true);
      if (res.usedFallback) {
        onSetStorefrontEnquiryNotice(
          res.message || `Using fallback enquiry WhatsApp number (${db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP}).`
        );
      }
      db.hitechLogStorefrontEnquiry(tenant.referral_code).catch(() => {});
      const targetDigits = db.formatWhatsAppDigits(res.number || db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP);
      window.location.assign(
        `https://wa.me/${targetDigits}?text=${encodeURIComponent(storefrontEnquiryMessage)}`
      );
    } catch (err: any) {
      const fallbackDigits = db.formatWhatsAppDigits(db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP);
      onSetStorefrontEnquiryNotice(
        db.formatConnectionErrorMessage(
          err?.message,
          `Could not load enquiry WhatsApp number; using fallback (${db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP}).`
        )
      );
      window.location.assign(
        `https://wa.me/${fallbackDigits}?text=${encodeURIComponent(storefrontEnquiryMessage)}`
      );
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5"
    >
      {/* Floating Panel — opens above round button */}
      {isOpen && (
        <div
          role="menu"
          aria-label={`${tenant.tenant_name} quick actions`}
          className="w-[272px] max-w-[calc(100vw-2.5rem)] rounded-2xl bg-[#071B3A] border border-white/15 shadow-[0_14px_38px_rgba(7,27,58,0.45)] p-2.5 flex flex-col gap-2 origin-bottom-right transition-all duration-200"
        >
          {/* 1) Chat with [tenant first name] — hidden if tenant has no own number */}
          {tenantOwnWaDigits && (
            <a
              href={`https://wa.me/${tenantOwnWaDigits}?text=${encodeURIComponent(tenantDirectMessage)}`}
              target="_blank"
              rel="noreferrer"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-2 text-xs font-bold tracking-wide bg-white text-[#071B3A] hover:bg-[#F4F6F9] transition-colors cursor-pointer"
              style={{
                border: "1px solid #FACC15",
              }}
            >
              <MessageSquare className="w-4 h-4 shrink-0 text-[#071B3A]" />
              <span>Chat with {tenantFirstName}</span>
            </a>
          )}

          {/* 2) Contact HiTech Distributors */}
          <a
            href={`https://wa.me/${hitechContactWaDigits}?text=${encodeURIComponent(
              `Good day HiTech Distributors. I am browsing ${tenant.tenant_name}. Please send me current prices and availability. Referral code: ${tenant.referral_code}`
            )}`}
            target="_blank"
            rel="noreferrer"
            role="menuitem"
            onClick={() => {
              onContactHiTechClick();
              setIsOpen(false);
            }}
            className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 shrink-0 text-white" />
            <span>Contact HiTech Distributors</span>
          </a>

          {/* 3) Want an online store? */}
          {storefrontEnquiryLoaded && storefrontEnquiryWaDigits ? (
            <a
              href={`https://wa.me/${storefrontEnquiryWaDigits}?text=${encodeURIComponent(
                storefrontEnquiryMessage
              )}`}
              target="_blank"
              rel="noreferrer"
              role="menuitem"
              onClick={() => {
                logEnquiryTap();
                setIsOpen(false);
              }}
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#0D2A58] hover:bg-[#133873] text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 border border-[#FACC15]/70 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0 text-[#FACC15]" />
              <span>Want an online store?</span>
            </a>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={async () => {
                await handlePendingEnquiryClick();
                setIsOpen(false);
              }}
              className="w-full min-h-[42px] px-3.5 py-2.5 rounded-xl bg-[#0D2A58] hover:bg-[#133873] text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 border border-[#FACC15]/70 transition-colors cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0 text-[#FACC15]" />
              <span>Want an online store?</span>
            </button>
          )}

          {storefrontEnquiryNotice && (
            <div className="px-2.5 py-1.5 rounded-lg bg-white/10 border border-[#FACC15]/50 text-[#FEF3C7] text-[11px] flex items-start gap-1.5 leading-snug">
              <AlertCircle className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5" />
              <span>{storefrontEnquiryNotice}</span>
            </div>
          )}

          {/* 4) Exit / Out (small red button at the bottom of the panel) */}
          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onExit();
              }}
              className="px-3.5 py-1.5 rounded-lg bg-[#D71920] hover:bg-[#B8141A] text-white text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Exit out to main showroom"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Exit / Out</span>
            </button>
          </div>
        </div>
      )}

      {/* Single Round Floating Trigger (~56px) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close store quick actions" : "Open store quick actions"}
        className="w-14 h-14 rounded-full bg-[#071B3A] hover:bg-[#0D2A58] text-white flex items-center justify-center shadow-[0_8px_24px_rgba(7,27,58,0.45)] transition-transform active:scale-95 cursor-pointer"
        style={{
          border: "2px solid #FACC15",
        }}
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageSquare className="w-6 h-6 text-white" />
        )}
      </button>
    </div>
  );
};

export default TenantFloatingMenu;
