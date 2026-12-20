import React, { useEffect, useState } from "react";
import { X, ShieldCheck, FileText, Mail, MapPin, Phone, Clock, Building2, Cookie, BookOpen } from "lucide-react";

export type LegalPageId =
  | "about"
  | "contact"
  | "privacy"
  | "terms"
  | "editorial"
  | "cookies";

interface LegalPageModalProps {
  page: LegalPageId | null;
  onClose: () => void;
  onSelectPage: (page: LegalPageId) => void;
  storeAddr: string;
  storePhone: string;
  storeHours: string;
  whatsappUrl: string;
}

const COOKIE_STORAGE_KEY = "ht_cookie_consent";

interface CookieConsentState {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  updatedAt: string;
}

const NAV_ITEMS: { id: LegalPageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "about", label: "About Us", icon: Building2 },
  { id: "contact", label: "Contact Us", icon: Mail },
  { id: "editorial", label: "Editorial Transparency", icon: BookOpen },
  { id: "privacy", label: "Privacy Policy", icon: ShieldCheck },
  { id: "terms", label: "Terms & Conditions", icon: FileText },
  { id: "cookies", label: "Cookie Preferences", icon: Cookie },
];

export const LegalPageModal: React.FC<LegalPageModalProps> = ({
  page,
  onClose,
  onSelectPage,
  storeAddr,
  storePhone,
  storeHours,
  whatsappUrl,
}) => {
  const [consent, setConsent] = useState<CookieConsentState>({
    essential: true,
    analytics: false,
    advertising: false,
    updatedAt: "",
  });
  const [savedBanner, setSavedBanner] = useState<string>("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COOKIE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setConsent({
          essential: true,
          analytics: Boolean(parsed.analytics),
          advertising: Boolean(parsed.advertising),
          updatedAt: parsed.updatedAt || "",
        });
      }
    } catch {
      // ignore storage read errors
    }
  }, [page]);

  useEffect(() => {
    if (!page) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page, onClose]);

  if (!page) return null;

  const saveConsent = (next: { analytics: boolean; advertising: boolean }) => {
    const payload: CookieConsentState = {
      essential: true,
      analytics: next.analytics,
      advertising: next.advertising,
      updatedAt: new Date().toISOString(),
    };
    setConsent(payload);
    try {
      localStorage.setItem(COOKIE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage write errors
    }
    setSavedBanner("Your cookie preferences have been saved.");
    window.setTimeout(() => setSavedBanner(""), 3200);
  };

  return (
    <div
      className="fixed inset-0 z-[2400] flex items-center justify-center p-4 bg-[#071B3A]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white text-[#101828] w-full max-w-4xl max-h-[90vh] rounded-xl border border-[#CBD2DC] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#071B3A] text-white border-b border-white/10">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#FACC15] font-semibold">
              HiTech Distributors
            </p>
            <h2 id="legal-modal-title" className="text-lg sm:text-xl font-bold tracking-tight mt-0.5">
              {NAV_ITEMS.find((i) => i.id === page)?.label}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
          {/* Side Navigation */}
          <nav
            aria-label="Information pages"
            className="md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-[#E2E6EC] bg-[#F4F6F9] p-3 flex md:flex-col gap-1 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === page;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSavedBanner("");
                    onSelectPage(item.id);
                  }}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 text-left transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#071B3A] text-white"
                      : "text-[#374151] hover:bg-white hover:text-[#071B3A]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5 text-[15px] leading-relaxed text-[#374151]">
            {page === "about" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">
                  The Home of Digital Technology Equipment and Solar Solutions
                </h3>
                <p>
                  HiTech Distributors is a technology equipment and solar solutions supplier headquartered in Warri, Delta State, Nigeria. We serve businesses, schools, offices, cooperative partners, and individual buyers with laptops, desktops, printers, networking gear, CCTV security systems, accessories, and solar power equipment.
                </p>
                <p>
                  Our Digital Hublet combines live product discovery, preliminary solar load sizing, practical buying guides, partner shop referrals (HubTenant), and allied business discovery (HubAlly). Every purchase enquiry is handled directly by our staff via WhatsApp or in-store consultation so pricing, model availability, and specifications are verified before any payment is made.
                </p>
                <div className="grid sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-lg bg-[#F4F6F9] border border-[#E2E6EC]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#071B3A]">Flagship Store</p>
                    <p className="text-sm text-[#374151] mt-1">{storeAddr}</p>
                  </div>
                  <div className="p-4 rounded-lg bg-[#F4F6F9] border border-[#E2E6EC]">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#071B3A]">Opening Hours</p>
                    <p className="text-sm text-[#374151] mt-1">{storeHours}</p>
                  </div>
                </div>
              </>
            )}

            {page === "contact" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">Reach Our Team Directly</h3>
                <p>
                  For price confirmation, bulk institutional quotes, solar sizing reviews, or repair desk inquiries, visit our Warri showroom or message us on WhatsApp.
                </p>
                <div className="space-y-3 pt-1">
                  <div className="flex items-start gap-3 p-4 rounded-lg border border-[#E2E6EC] bg-[#F4F6F9]">
                    <MapPin className="w-5 h-5 text-[#D71920] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Address</p>
                      <p className="text-sm text-[#374151]">{storeAddr}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-lg border border-[#E2E6EC] bg-[#F4F6F9]">
                    <Phone className="w-5 h-5 text-[#071B3A] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Telephone</p>
                      <p className="text-sm text-[#374151] tabular-nums">{storePhone}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-4 rounded-lg border border-[#E2E6EC] bg-[#F4F6F9]">
                    <Clock className="w-5 h-5 text-[#071B3A] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Business Hours</p>
                      <p className="text-sm text-[#374151]">{storeHours}</p>
                    </div>
                  </div>
                </div>
                <div className="pt-2">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center px-5 py-3 rounded-lg bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#0D2A58] transition-colors"
                  >
                    Message HiTech on WhatsApp
                  </a>
                </div>
              </>
            )}

            {page === "editorial" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">Editorial Transparency & Product Verification</h3>
                <p>
                  Buying guides, solar education articles, and technology tips published on the HiTech Distributors Hublet are authored to help buyers make practical, cost-conscious hardware decisions in Nigeria.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Pricing accuracy:</strong> Hardware prices fluctuate with exchange rates and supplier stock. Items marked <em>CALL</em> or <em>To Order</em> must be confirmed directly with our sales desk prior to payment.
                  </li>
                  <li>
                    <strong>Specifications:</strong> Product entries flagged for verification are reviewed by staff before invoicing. Always confirm final configuration (RAM, storage, OS, warranty) on WhatsApp.
                  </li>
                  <li>
                    <strong>Advertising separation:</strong> Reserved advertising placements (such as future Google AdSense units) are clearly labeled <em>Advertisement</em> and kept visually separate from editorial recommendations and purchase controls.
                  </li>
                  <li>
                    <strong>Affiliate & HubTenant disclosures:</strong> When you visit a HubTenant referral storefront, enquiries include that partner&apos;s referral code so HiTech can properly attribute support.
                  </li>
                </ul>
              </>
            )}

            {page === "privacy" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">Privacy Policy</h3>
                <p>
                  HiTech Distributors respects your privacy. This Hublet collects only the minimum information required to serve product enquiries, referral attributions, cooperative requests, and optional site preferences.
                </p>
                <div className="space-y-3">
                  <h4 className="font-semibold text-[#071B3A]">Information we process</h4>
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>Local browser preferences such as your cookie settings, cart shortlist, or last visited HubTenant referral code.</li>
                    <li>Enquiry details you voluntarily submit through repair, cooperative, or customer question forms.</li>
                    <li>Anonymous referral tap logs (for example, storefront enquiry counts tagged with a tenant referral code).</li>
                  </ul>
                  <h4 className="font-semibold text-[#071B3A] pt-2">Payments & external apps</h4>
                  <p>
                    This Hublet does not collect payment card details or process automated online payments. Orders and payment instructions are finalized directly with HiTech Distributors via WhatsApp or in-person consultation.
                  </p>
                  <h4 className="font-semibold text-[#071B3A] pt-2">Advertising cookies</h4>
                  <p>
                    When third-party advertising services such as Google AdSense are enabled in the future, they may use cookies to display relevant advertisements subject to your consent choices under Cookie Preferences.
                  </p>
                </div>
              </>
            )}

            {page === "terms" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">Terms and Conditions</h3>
                <p>
                  By browsing the HiTech Distributors Hublet, you agree that product listings, guides, and solar sizing estimates are provided for informational and enquiry purposes.
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Availability & quotes:</strong> Listed prices are subject to confirmation at the time of order. Stock status and manufacturer specs should be verified with our team before payment.
                  </li>
                  <li>
                    <strong>Solar sizing estimates:</strong> Calculations from the Solar Sizing Engine are preliminary guidance only. Site inspections and surge-load engineering checks are recommended prior to installation.
                  </li>
                  <li>
                    <strong>HubTenant storefronts:</strong> HubTenant referral shops display partner introductions and curated product showcases. Purchases of HiTech catalogue equipment are confirmed directly by HiTech Distributors.
                  </li>
                  <li>
                    <strong>Warranty & repairs:</strong> Warranty periods depend on the manufacturer and product line and are stated on your official invoice at purchase.
                  </li>
                </ul>
              </>
            )}

            {page === "cookies" && (
              <>
                <h3 className="text-xl font-bold text-[#071B3A]">Cookie Preferences</h3>
                <p>
                  Choose how this browser stores optional preference, analytics, and advertising cookies. Essential storage remains active so features like your shortlist and referral attribution keep working properly.
                </p>

                <div className="space-y-3 pt-1">
                  <div className="flex items-start justify-between gap-4 p-4 rounded-lg border border-[#E2E6EC] bg-[#F4F6F9]">
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Essential storage</p>
                      <p className="text-xs text-[#4B5563] mt-1">
                        Required for navigation, referral tracking, and saving these consent choices.
                      </p>
                    </div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#071B3A] shrink-0 mt-0.5">
                      Always on
                    </span>
                  </div>

                  <label className="flex items-start justify-between gap-4 p-4 rounded-lg border border-[#E2E6EC] bg-white cursor-pointer hover:border-[#071B3A]/40 transition-colors">
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Performance & analytics</p>
                      <p className="text-xs text-[#4B5563] mt-1">
                        Helps us understand which guides and product categories visitors find most useful.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={consent.analytics}
                      onChange={(e) => setConsent((prev) => ({ ...prev, analytics: e.target.checked }))}
                      className="mt-1 w-4 h-4 accent-[#071B3A] cursor-pointer"
                    />
                  </label>

                  <label className="flex items-start justify-between gap-4 p-4 rounded-lg border border-[#E2E6EC] bg-white cursor-pointer hover:border-[#071B3A]/40 transition-colors">
                    <div>
                      <p className="font-semibold text-[#071B3A] text-sm">Advertising (Google AdSense)</p>
                      <p className="text-xs text-[#4B5563] mt-1">
                        Allows future verified advertising partners to measure or personalize ads placed in editorial areas.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={consent.advertising}
                      onChange={(e) => setConsent((prev) => ({ ...prev, advertising: e.target.checked }))}
                      className="mt-1 w-4 h-4 accent-[#071B3A] cursor-pointer"
                    />
                  </label>
                </div>

                {savedBanner && (
                  <p className="text-sm font-medium text-[#071B3A] bg-[#F4F6F9] border border-[#071B3A]/20 rounded-lg px-4 py-2.5">
                    {savedBanner}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => saveConsent({ analytics: consent.analytics, advertising: consent.advertising })}
                    className="px-5 py-2.5 rounded-lg bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#0D2A58] transition-colors cursor-pointer"
                  >
                    Save Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => saveConsent({ analytics: true, advertising: true })}
                    className="px-5 py-2.5 rounded-lg border border-[#071B3A] text-[#071B3A] bg-white text-sm font-semibold hover:bg-[#F4F6F9] transition-colors cursor-pointer"
                  >
                    Accept All
                  </button>
                  <button
                    type="button"
                    onClick={() => saveConsent({ analytics: false, advertising: false })}
                    className="px-5 py-2.5 rounded-lg border border-[#CBD2DC] text-[#374151] bg-white text-sm font-medium hover:bg-[#F4F6F9] transition-colors cursor-pointer"
                  >
                    Reject Optional
                  </button>
                </div>
                {consent.updatedAt && (
                  <p className="text-xs text-[#6B7280]">
                    Last updated: {new Date(consent.updatedAt).toLocaleString()}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LegalPageModal;
