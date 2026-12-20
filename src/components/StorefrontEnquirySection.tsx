import React, { useEffect, useState } from "react";
import { AlertCircle, ChevronDown, MessageSquare } from "lucide-react";
import * as db from "../lib/supabase";

interface StorefrontEnquirySectionProps {
  tenant: db.HubTenant;
}

export default function StorefrontEnquirySection({ tenant }: StorefrontEnquirySectionProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [enquiryNumber, setEnquiryNumber] = useState<string>("");
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isHandlingClick, setIsHandlingClick] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setIsOpen(false);
    setIsLoaded(false);
    setNotice(null);

    db.hitechGetEnquiryWhatsapp().then((res) => {
      if (!active) return;
      setEnquiryNumber(res.number);
      setIsLoaded(true);
      if (res.usedFallback) {
        setNotice(
          res.message ||
            "Using fallback WhatsApp number (+2349052127886) because server number could not be loaded."
        );
      }
    });

    return () => {
      active = false;
    };
  }, [tenant.id, tenant.referral_code]);

  const activeNumber = enquiryNumber || db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP;
  const waDigits = db.formatWhatsAppDigits(activeNumber);
  const readyMessage = `Good day. I would like to know about a digital storefront for my business, preferably with an affiliate marketing system. Referral code: ${tenant.referral_code}`;
  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(readyMessage)}`;

  const logTap = () => {
    db.hitechLogStorefrontEnquiry(tenant.referral_code)
      .then((res) => {
        if (!res.ok) {
          setNotice(res.message || "Enquiry tap could not be recorded on the server.");
        }
      })
      .catch((err) => {
        setNotice(
          db.formatConnectionErrorMessage(
            err?.message,
            "Enquiry tap could not be recorded on the server."
          )
        );
      });
  };

  const handlePendingClick = async () => {
    setIsHandlingClick(true);
    setNotice(null);
    try {
      const res = await db.hitechGetEnquiryWhatsapp();
      setEnquiryNumber(res.number);
      setIsLoaded(true);
      if (res.usedFallback) {
        setNotice(
          res.message ||
            "Using fallback WhatsApp number (+2349052127886) because server number could not be loaded."
        );
      }
      logTap();
      const targetDigits = db.formatWhatsAppDigits(res.number);
      const targetUrl = `https://wa.me/${targetDigits}?text=${encodeURIComponent(readyMessage)}`;
      window.location.assign(targetUrl);
    } catch (err: any) {
      const fallbackUrl = `https://wa.me/${db.formatWhatsAppDigits(
        db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP
      )}?text=${encodeURIComponent(readyMessage)}`;
      setEnquiryNumber(db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP);
      setIsLoaded(true);
      setNotice(
        db.formatConnectionErrorMessage(
          err?.message,
          "Could not load enquiry WhatsApp number; using fallback (+2349052127886)."
        )
      );
      window.location.assign(fallbackUrl);
    } finally {
      setIsHandlingClick(false);
    }
  };

  return (
    <section
      id="tenant-storefront-enquiry-section"
      className="w-full rounded-2xl shadow-lg overflow-hidden border"
      style={{ backgroundColor: "#071B3A", color: "#FFFFFF", borderColor: "rgba(250, 204, 21, 0.55)" }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full min-h-[60px] px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-opacity hover:opacity-95 cursor-pointer"
        style={{ backgroundColor: "#071B3A", color: "#FFFFFF" }}
      >
        <span
          className="text-sm sm:text-base font-bold tracking-wide leading-snug"
          style={{ color: "#FFFFFF" }}
        >
          Want an online store for your business?
        </span>
        <ChevronDown
          className={`w-5 h-5 flex-shrink-0 transition-transform duration-300 ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
          style={{ color: "#FACC15" }}
        />
      </button>

      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0 pointer-events-none"
        }`}
        aria-hidden={!isOpen}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5 pt-1 flex flex-col gap-3 border-t border-white/15">
            <p className="text-xs sm:text-sm font-medium leading-snug pt-2" style={{ color: "#FACC15" }}>
              (A digital storefront for your business, or a website for your business)
            </p>

            <p className="text-sm sm:text-base leading-relaxed" style={{ color: "#FFFFFF" }}>
              Ask us about a digital storefront for your business. It shows the photos of your business and your products, with prices if you want them. It comes with an affiliate marketing system and a referral marketing network, so people can join, share it on WhatsApp and help you sell.
            </p>

            <div className="pt-1 flex flex-col gap-2.5">
              {isLoaded && waDigits ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={logTap}
                  className="w-full sm:w-fit px-6 py-3 rounded-xl text-sm sm:text-base font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-md hover:opacity-95 transition-opacity cursor-pointer"
                  style={{ backgroundColor: "#FFFFFF", color: "#071B3A" }}
                >
                  <MessageSquare className="w-5 h-5 flex-shrink-0" style={{ color: "#071B3A" }} />
                  <span style={{ color: "#071B3A" }}>Ask about a storefront</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={isHandlingClick}
                  onClick={handlePendingClick}
                  className="w-full sm:w-fit px-6 py-3 rounded-xl text-sm sm:text-base font-bold uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-md hover:opacity-95 disabled:opacity-75 transition-opacity cursor-pointer"
                  style={{ backgroundColor: "#FFFFFF", color: "#071B3A" }}
                >
                  <MessageSquare className="w-5 h-5 flex-shrink-0" style={{ color: "#071B3A" }} />
                  <span style={{ color: "#071B3A" }}>
                    {isHandlingClick ? "Opening WhatsApp..." : "Ask about a storefront"}
                  </span>
                </button>
              )}

              {notice && (
                <div
                  className="p-2.5 rounded-xl text-xs flex items-start gap-2 border"
                  style={{
                    backgroundColor: "rgba(15, 23, 42, 0.85)",
                    borderColor: "rgba(251, 191, 36, 0.6)",
                    color: "#fef3c7",
                  }}
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: "#fbbf24" }} />
                  <span>{notice}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
