import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  Camera,
  Clock,
  Cpu,
  ExternalLink,
  FolderPlus,
  Handshake,
  Laptop,
  Lock,
  MapPin,
  Menu,
  MessageSquare,
  Monitor,
  Network,
  Phone,
  Printer,
  Search,
  Shield,
  Smartphone,
  Store,
  Sun,
  Tv,
  X,
} from "lucide-react";
import { HitechLogo } from "./HitechLogo";
import { AdSenseSlot } from "./AdSenseSlot";
import { LegalPageId } from "./LegalPageModal";
import { CATEGORIES, Product } from "../data/catalog";
import { EDITORIAL_ARTICLES, EditorialArticle } from "../data/articles";
import * as db from "../lib/supabase";

import heroShowroomImg from "../assets/images/hitech_hero_showroom_1797769444339.jpg";
import catLaptopsImg from "../assets/images/hitech_cat_laptops_1797769443850.jpg";
import catSolarImg from "../assets/images/hitech_cat_solar_1797769443141.jpg";
import catPrintersImg from "../assets/images/hitech_cat_printers_1797769445806.jpg";

export interface DynamicPartnerAd {
  id: string;
  brand?: string;
  title?: string;
  description?: string;
  url?: string;
  image?: string;
  active?: boolean;
  clickCount?: number;
}

interface HiTechHomePageProps {
  products: Product[];
  hubTenants: db.HubTenant[];
  enteredTenant: db.HubTenant | null;
  partnerAdsFallback: Record<string, boolean>;
  dynamicPartnerAds: DynamicPartnerAd[];
  tenantUrlNotice: string;
  onDismissTenantUrlNotice: () => void;
  storeAddr: string;
  storePhone: string;
  storeHours: string;
  hitechContactWhatsapp: string;
  onEnterShowroom: () => void;
  onSearchCatalogue: (query: string) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenSolar: () => void;
  onOpenTenantDirectory: () => void;
  onOpenAllyDirectory: () => void;
  onResumeEnteredTenant: () => void;
  onVerifyTenantCode: (code: string) => { ok: boolean; message?: string };
  onPickTenant: (tenant: db.HubTenant) => void;
  onOpenOwnerAccess: () => void;
  onOpenCoopDesk: () => void;
  onOpenCheckCoopRequest: () => void;
  onOpenCheckInvite: () => void;
  onOpenGuide: () => void;
  onOpenStaffRoom: () => void;
  onOpenManagerHub: () => void;
  onOpenArticle: (article: EditorialArticle) => void;
  onOpenLegalPage: (page: LegalPageId) => void;
  onTrackPartnerAdClick: (adId: string) => void;
}

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  laptops: Laptop,
  printers: Printer,
  desktops: Monitor,
  cameras: Camera,
  cctv: Shield,
  networking: Network,
  monitors: Tv,
  software: Cpu,
  accessories: FolderPlus,
  phones: Smartphone,
};

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  laptops: catLaptopsImg,
  printers: catPrintersImg,
  solar: catSolarImg,
};

const NAV_LINKS = [
  { label: "Products", href: "#categories-section" },
  { label: "Solar", href: "#solar-section" },
  { label: "Guides", href: "#editorial-section" },
  { label: "HubTenant", href: "#hubtenant-section" },
  { label: "Contact", href: "#contact-section" },
];

export const HiTechHomePage: React.FC<HiTechHomePageProps> = ({
  products,
  hubTenants,
  enteredTenant,
  partnerAdsFallback,
  dynamicPartnerAds,
  tenantUrlNotice,
  onDismissTenantUrlNotice,
  storeAddr,
  storePhone,
  storeHours,
  hitechContactWhatsapp,
  onEnterShowroom,
  onSearchCatalogue,
  onSelectCategory,
  onSelectProduct,
  onOpenSolar,
  onOpenTenantDirectory,
  onOpenAllyDirectory,
  onResumeEnteredTenant,
  onVerifyTenantCode,
  onPickTenant,
  onOpenOwnerAccess,
  onOpenCoopDesk,
  onOpenCheckCoopRequest,
  onOpenCheckInvite,
  onOpenGuide,
  onOpenStaffRoom,
  onOpenManagerHub,
  onOpenArticle,
  onOpenLegalPage,
  onTrackPartnerAdClick,
}) => {
  const [heroQuery, setHeroQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tenantCodeInput, setTenantCodeInput] = useState("");
  const [tenantCodeError, setTenantCodeError] = useState("");
  const [articleFilter, setArticleFilter] = useState<string>("All");

  const waDigits = db.formatWhatsAppDigits(
    hitechContactWhatsapp || db.HITECH_CONTACT_FALLBACK_WHATSAPP
  );
  const generalWaUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    "Good day HiTech Distributors. I would like to enquire about your products and current availability."
  )}`;

  // Filter live products conservatively — never fabricate data
  const featuredProducts = useMemo(() => {
    if (!products || products.length === 0) return [];
    const withPhotos = products.filter(
      (p) => Boolean(p.imgFront || p.imgManual)
    );
    const priced = products.filter(
      (p) => p.price && p.price.trim() !== "" && p.price.toUpperCase() !== "CALL"
    );
    const chosen: Product[] = [];
    const seen = new Set<string>();
    for (const list of [withPhotos, priced, products]) {
      for (const item of list) {
        if (seen.has(item.id)) continue;
        seen.add(item.id);
        chosen.push(item);
        if (chosen.length >= 6) return chosen;
      }
    }
    return chosen;
  }, [products]);

  const activeTenants = useMemo(
    () =>
      hubTenants.filter(
        (t) => t.status === "active" || t.status === "trial"
      ),
    [hubTenants]
  );

  const visibleDynamicAds = useMemo(
    () => dynamicPartnerAds.filter((ad) => ad && ad.active !== false),
    [dynamicPartnerAds]
  );

  const fallbackBrandList = useMemo(
    () =>
      Object.entries(partnerAdsFallback)
        .filter(([, visible]) => visible)
        .map(([brand]) => brand.toUpperCase()),
    [partnerAdsFallback]
  );

  const articleCategories = useMemo(() => {
    const unique = Array.from(new Set(EDITORIAL_ARTICLES.map((a) => a.category)));
    return ["All", ...unique];
  }, []);

  const filteredArticles = useMemo(() => {
    if (articleFilter === "All") return EDITORIAL_ARTICLES;
    return EDITORIAL_ARTICLES.filter((a) => a.category === articleFilter);
  }, [articleFilter]);

  const leadArticle = filteredArticles[0] || EDITORIAL_ARTICLES[0];
  const secondaryArticles = filteredArticles.slice(1, 4);

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed) {
      onEnterShowroom();
      return;
    }
    onSearchCatalogue(trimmed);
  };

  const handleVerifyCode = () => {
    const code = tenantCodeInput.trim();
    if (!code) return;
    const res = onVerifyTenantCode(code);
    if (res.ok) {
      setTenantCodeInput("");
      setTenantCodeError("");
    } else {
      setTenantCodeError(res.message || `Referral code "${code}" not found.`);
    }
  };

  return (
    <div className="ht-public-home min-h-screen flex flex-col bg-white text-[#101828]">
      {/* Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[2600] focus:px-4 focus:py-2 focus:bg-[#071B3A] focus:text-white focus:rounded-md focus:text-sm"
      >
        Skip to content
      </a>

      {/* Clean 3-Zone Top Navigation */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#E2E6EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Logo */}
          <a
            href="#top"
            className="flex items-center shrink-0 whitespace-nowrap"
            aria-label="HiTech Distributors Home"
          >
            <HitechLogo variant="on-light" size="md" />
          </a>

          {/* Center: 5 Single-line Nav Links (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-[#374151] hover:text-[#071B3A] transition-colors whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right: 1 Primary CTA + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEnterShowroom}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Showroom
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden w-10 h-10 rounded-lg border border-[#E2E6EC] flex items-center justify-center text-[#071B3A] hover:bg-[#F4F6F9] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E6EC] bg-white px-4 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2.5 rounded-lg text-sm font-medium text-[#071B3A] hover:bg-[#F4F6F9]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterShowroom();
              }}
              className="w-full mt-2 px-4 py-2.5 rounded-lg bg-[#071B3A] text-white text-sm font-semibold cursor-pointer"
            >
              Open Showroom
            </button>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        {/* Graceful Unrecognized Tenant URL Notice */}
        {tenantUrlNotice && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="p-3.5 rounded-lg bg-[#F4F6F9] border border-[#D71920]/40 text-[#071B3A] text-sm flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-[#D71920] shrink-0" />
                <span>{tenantUrlNotice}</span>
              </div>
              <button
                type="button"
                onClick={onDismissTenantUrlNotice}
                aria-label="Dismiss notice"
                className="p-1 rounded hover:bg-white text-[#4B5563] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* HERO SECTION */}
        <section id="top" className="bg-[#F4F6F9] border-b border-[#E2E6EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              {/* Left Column */}
              <div className="lg:col-span-6 flex flex-col justify-center gap-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
                  HiTech Distributors · Warri, Nigeria
                </p>

                <h1
                  className="text-3xl sm:text-5xl font-bold text-[#071B3A] leading-[1.08] tracking-tight"
                  style={{ fontFamily: "var(--ht-font-display)" }}
                >
                  The Home of Digital Technology Equipment and Solar Solutions.
                </h1>

                <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-xl">
                  Discover business laptops, office printers, desktops, CCTV security, networking gear, and certified solar power systems backed by direct WhatsApp consultation.
                </p>

                {/* Live Search Bar */}
                <form
                  onSubmit={handleHeroSearchSubmit}
                  className="flex flex-col sm:flex-row gap-2.5 max-w-xl pt-1"
                  role="search"
                  aria-label="Search HiTech catalogue"
                >
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={heroQuery}
                      onChange={(e) => setHeroQuery(e.target.value)}
                      placeholder="Search laptops, printers, inverters, CCTV..."
                      className="w-full h-12 pl-10 pr-4 rounded-lg bg-white border border-[#CBD2DC] text-sm text-[#101828] placeholder-[#6B7280] focus:border-[#071B3A] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-5 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    Search Catalogue
                  </button>
                </form>

                {/* CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onEnterShowroom}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#D71920] hover:bg-[#B8141A] text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Browse Catalogue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSolar}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-[#071B3A] text-[#071B3A] hover:bg-[#071B3A] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <Sun className="w-4 h-4" />
                    <span>Solar Sizing Tool</span>
                  </button>
                </div>

                {/* Unboxed metadata line */}
                <p className="text-xs font-medium text-[#4B5563] pt-2">
                  Showroom: 6 Airport Road · Orders confirmed on WhatsApp · {storeHours}
                </p>
              </div>

              {/* Right Column — Full-Bleed Showroom Photograph */}
              <div className="lg:col-span-6 flex">
                <div className="relative w-full rounded-2xl overflow-hidden bg-[#071B3A] min-h-[280px] sm:min-h-[360px] lg:min-h-[420px] shadow-[0_18px_40px_rgba(7,27,58,0.12)]">
                  <img
                    src={heroShowroomImg}
                    alt="HiTech Distributors flagship electronics and solar showroom"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071B3A]/95 via-[#071B3A]/60 to-transparent p-5 sm:p-6 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#FACC15] font-semibold">
                        Flagship Showroom
                      </p>
                      <p className="text-white font-bold text-base sm:text-lg mt-0.5">
                        Computing, Office & Solar Equipment
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onEnterShowroom}
                      className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#FACC15] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <span>Enter Showroom</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CATEGORIES SECTION */}
        <section id="categories-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
                Browse Departments
              </p>
              <h2
                className="text-2xl sm:text-3xl font-bold text-[#071B3A] mt-1 tracking-tight"
                style={{ fontFamily: "var(--ht-font-display)" }}
              >
                Shop by Technology Category
              </h2>
            </div>
            <button
              type="button"
              onClick={onEnterShowroom}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#071B3A] hover:text-[#D71920] transition-colors cursor-pointer self-start sm:self-auto"
            >
              <span>View full showroom</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.id] || Monitor;
              const photo = CATEGORY_IMAGE_MAP[cat.id];
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="group text-left rounded-xl border border-[#E2E6EC] bg-white hover:border-[#071B3A] transition-all overflow-hidden flex flex-col cursor-pointer"
                >
                  {photo ? (
                    <div className="aspect-[4/3] w-full bg-[#F4F6F9] overflow-hidden">
                      <img
                        src={photo}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                  ) : (
                    <div className="aspect-[4/3] w-full bg-[#F4F6F9] flex items-center justify-center group-hover:bg-[#071B3A] transition-colors">
                      <Icon className="w-9 h-9 text-[#071B3A] group-hover:text-white transition-colors" />
                    </div>
                  )}
                  <div className="p-4 flex flex-col gap-1 flex-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#071B3A] group-hover:text-[#D71920] transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                      {cat.description}
                    </p>
                  </div>
                </button>
              );
            })}

            {/* Solar Solutions Card */}
            <button
              type="button"
              onClick={onOpenSolar}
              className="group text-left rounded-xl border border-[#071B3A]/25 bg-[#071B3A] text-white hover:border-[#FACC15] transition-all overflow-hidden flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-[#0D2A58] overflow-hidden">
                <img
                  src={catSolarImg}
                  alt="Solar inverters, lithium batteries and panels"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-4 flex flex-col gap-1 flex-1">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
                  <Sun className="w-4 h-4 text-[#FACC15] shrink-0" />
                  <span>Solar Solutions</span>
                </h3>
                <p className="text-xs text-white/80 line-clamp-2 leading-relaxed">
                  Inverters, lithium & tubular batteries, panels, and load sizing tool.
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* FEATURED PRODUCTS */}
        {featuredProducts.length > 0 && (
          <section className="bg-[#F4F6F9] border-y border-[#E2E6EC]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
                    Catalogue Highlights
                  </p>
                  <h2
                    className="text-2xl sm:text-3xl font-bold text-[#071B3A] mt-1 tracking-tight"
                    style={{ fontFamily: "var(--ht-font-display)" }}
                  >
                    Featured Equipment
                  </h2>
                  <p className="text-sm text-[#4B5563] mt-1.5">
                    Listed from the live HiTech catalogue. Confirm final stock and price on WhatsApp before payment.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onEnterShowroom}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#071B3A] hover:text-[#D71920] transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <span>Browse all {products.length} items</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {featuredProducts.map((prod) => {
                  const img = prod.imgFront || prod.imgManual;
                  const isCall =
                    !prod.price || prod.price.trim() === "" || prod.price.toUpperCase() === "CALL";
                  const needsCheck = Boolean(
                    prod.needsVerification &&
                      prod.needsVerification.trim() !== "" &&
                      prod.needsVerification.toLowerCase() !== "false" &&
                      prod.needsVerification.toLowerCase() !== "no"
                  );
                  const prodWaUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
                    `Good day HiTech Distributors. I would like to enquire about ${prod.n}${
                      prod.pn && prod.pn !== "—" ? ` (P/N: ${prod.pn})` : ""
                    }. Please confirm current price and availability.`
                  )}`;

                  return (
                    <article
                      key={prod.id}
                      className="rounded-xl bg-white border border-[#E2E6EC] hover:border-[#071B3A] transition-colors flex flex-col overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectProduct(prod)}
                        className="aspect-[4/3] w-full bg-[#F4F6F9] flex items-center justify-center overflow-hidden cursor-pointer"
                      >
                        {img ? (
                          <img
                            src={img}
                            alt={prod.n}
                            className="w-full h-full object-contain p-4"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-2 text-[#6B7280] px-4 text-center">
                            {(() => {
                              const FallbackIcon = CATEGORY_ICON_MAP[prod.cat] || Laptop;
                              return <FallbackIcon className="w-10 h-10 text-[#071B3A]/40" />;
                            })()}
                            <span className="text-xs uppercase tracking-wider">{prod.cat}</span>
                          </div>
                        )}
                      </button>

                      <div className="p-5 flex flex-col flex-1 gap-2">
                        <p className="text-xs font-medium text-[#4B5563] uppercase tracking-wider">
                          {prod.cat}
                          {prod.brand ? ` · ${prod.brand}` : ""}
                          {prod.stock && prod.stock.toLowerCase().includes("order")
                            ? " · To Order"
                            : ""}
                        </p>

                        <h3 className="text-base font-bold text-[#071B3A] leading-snug line-clamp-2">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(prod)}
                            className="text-left hover:text-[#D71920] transition-colors cursor-pointer"
                          >
                            {prod.n}
                          </button>
                        </h3>

                        <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                          {prod.sp || prod.desc}
                        </p>

                        {needsCheck && (
                          <p className="text-[11px] font-medium text-[#D71920]">
                            Verify specification before ordering
                          </p>
                        )}

                        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-[#E2E6EC]">
                          <div>
                            <p className="text-[11px] text-[#6B7280] uppercase tracking-wider">
                              Price
                            </p>
                            <p className="text-base font-bold text-[#071B3A] tabular-nums">
                              {isCall ? "CALL for price" : prod.price}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSelectProduct(prod)}
                              className="px-3 py-2 rounded-lg border border-[#CBD2DC] hover:border-[#071B3A] text-[#071B3A] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Details
                            </button>
                            <a
                              href={prodWaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-2 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-xs font-semibold transition-colors"
                            >
                              Enquire
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SOLAR SOLUTIONS SPLIT SECTION */}
        <section id="solar-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-2xl bg-[#071B3A] text-white overflow-hidden grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-8 sm:p-12 flex flex-col justify-center gap-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#FACC15]">
                Solar Power Systems
              </p>
              <h2
                className="text-2xl sm:text-4xl font-bold leading-[1.12] tracking-tight"
                style={{ fontFamily: "var(--ht-font-display)" }}
              >
                Plan reliable backup power for your home or office.
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-lg">
                Compare inverters, lithium (LiFePO4) and tubular batteries, and solar panels — or launch our interactive Solar Sizing Engine to generate a preliminary load estimate based on your real appliances.
              </p>
              <p className="text-xs text-white/65 leading-relaxed">
                Sizing outputs are preliminary estimates. Always confirm surge loads and site wiring with our team before installation.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenSolar}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#D71920] hover:bg-[#B8141A] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Sun className="w-4 h-4" />
                  <span>Open Solar Sizing Engine</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenArticle(EDITORIAL_ARTICLES[1])}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 hover:border-[#FACC15] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Read Sizing Guide</span>
                </button>
              </div>
            </div>
            <div className="lg:col-span-6 min-h-[260px] bg-[#0D2A58]">
              <img
                src={catSolarImg}
                alt="Hybrid solar inverter, lithium battery and solar panel setup"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* AdSense Reserved Placement (clearly labeled, zero fake ads) */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <AdSenseSlot placement="homepage-editorial" />
        </div>

        {/* EDITORIAL PUBLICATION & BUYING GUIDES */}
        <section id="editorial-section" className="bg-[#F4F6F9] border-y border-[#E2E6EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
                  HiTech Technology Journal
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-bold text-[#071B3A] mt-1 tracking-tight"
                  style={{ fontFamily: "var(--ht-font-display)" }}
                >
                  Buying Guides & Solar Education
                </h2>
              </div>

              {/* Clean underline category tabs */}
              <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-[#CBD2DC] md:border-b-0">
                {articleCategories.map((cat) => {
                  const active = cat === articleFilter;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setArticleFilter(cat)}
                      className={`pb-2 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? "border-[#D71920] text-[#071B3A]"
                          : "border-transparent text-[#4B5563] hover:text-[#071B3A]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-stretch">
              {/* Featured Lead Article */}
              {leadArticle && (
                <article className="lg:col-span-7 bg-white rounded-xl border border-[#E2E6EC] hover:border-[#071B3A] transition-colors overflow-hidden flex flex-col">
                  {leadArticle.image && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(leadArticle)}
                      className="aspect-[16/9] w-full overflow-hidden bg-[#F4F6F9] cursor-pointer"
                    >
                      <img
                        src={leadArticle.image}
                        alt={leadArticle.title}
                        className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                      />
                    </button>
                  )}
                  <div className="p-6 flex flex-col flex-1 gap-3">
                    <p className="text-xs font-medium text-[#4B5563]">
                      {leadArticle.category} · {leadArticle.publishedDate} · {leadArticle.readTime}
                    </p>
                    <h3
                      className="text-xl sm:text-2xl font-bold text-[#071B3A] leading-snug"
                      style={{ fontFamily: "var(--ht-font-display)" }}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenArticle(leadArticle)}
                        className="text-left hover:text-[#D71920] transition-colors cursor-pointer"
                      >
                        {leadArticle.title}
                      </button>
                    </h3>
                    <p className="text-sm text-[#4B5563] leading-relaxed flex-1">
                      {leadArticle.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenArticle(leadArticle)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#071B3A] hover:text-[#D71920] pt-2 self-start cursor-pointer"
                    >
                      <span>Read full guide</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              )}

              {/* Secondary Articles Stack */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                {(secondaryArticles.length > 0 ? secondaryArticles : EDITORIAL_ARTICLES.slice(1, 4)).map(
                  (art) => (
                    <article
                      key={art.id}
                      className="bg-white rounded-xl border border-[#E2E6EC] hover:border-[#071B3A] transition-colors p-5 flex flex-col gap-2 flex-1"
                    >
                      <p className="text-xs font-medium text-[#4B5563]">
                        {art.category} · {art.readTime}
                      </p>
                      <h3 className="text-base font-bold text-[#071B3A] leading-snug">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(art)}
                          className="text-left hover:text-[#D71920] transition-colors cursor-pointer"
                        >
                          {art.title}
                        </button>
                      </h3>
                      <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                        {art.summary}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(art)}
                        className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-[#D71920] hover:text-[#071B3A] pt-1 self-start cursor-pointer"
                      >
                        <span>Read guide</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </article>
                  )
                )}
              </div>
            </div>
          </div>
        </section>

        {/* HUBTENANT & HUBALLY DISCOVERY */}
        <section id="hubtenant-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
              Partner Network
            </p>
            <h2
              className="text-2xl sm:text-3xl font-bold text-[#071B3A] mt-1 tracking-tight"
              style={{ fontFamily: "var(--ht-font-display)" }}
            >
              HubTenant Shops & HubAlly Partners
            </h2>
            <p className="text-sm text-[#4B5563] mt-1.5 max-w-2xl">
              Explore partner referral storefronts powered by HiTech Distributors, or enter a merchant referral code directly. HiTech equipment orders are confirmed directly by HiTech staff.
            </p>
          </div>

          {/* Resume Entered Tenant */}
          {enteredTenant && (
            <div className="mb-6 p-4 rounded-xl bg-[#071B3A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Store className="w-5 h-5 text-[#FACC15] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    Active referral shop: {enteredTenant.tenant_name}
                  </p>
                  <p className="text-xs text-white/75 font-mono">
                    Code: {enteredTenant.referral_code}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onResumeEnteredTenant}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#071B3A] text-xs font-bold uppercase tracking-wider hover:bg-[#F4F6F9] transition-colors cursor-pointer shrink-0"
              >
                <span>Return to Storefront</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {/* HubTenant Card + Code Input */}
            <div className="lg:col-span-7 rounded-xl border border-[#E2E6EC] bg-[#F4F6F9] p-6 sm:p-7 flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#071B3A] text-white flex items-center justify-center shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#071B3A]">HubTenant Referral Shops</h3>
                    <p className="text-xs text-[#4B5563]">
                      {activeTenants.length} storefronts available
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenTenantDirectory}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <span>Browse All Shops</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Referral Code Entry */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={tenantCodeInput}
                  onChange={(e) => {
                    setTenantCodeInput(e.target.value.toUpperCase());
                    if (tenantCodeError) setTenantCodeError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleVerifyCode();
                  }}
                  placeholder="Enter referral code (e.g. SHEMAU01, WEALTHFISH01)"
                  aria-label="Enter HubTenant referral code"
                  className="flex-1 h-11 px-3.5 rounded-lg bg-white border border-[#CBD2DC] text-sm font-mono uppercase text-[#071B3A] placeholder-[#6B7280] focus:border-[#071B3A] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleVerifyCode}
                  className="h-11 px-5 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  Verify & Enter
                </button>
              </div>

              {tenantCodeError && (
                <p className="text-xs text-[#D71920] font-medium flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{tenantCodeError}</span>
                </p>
              )}

              {/* Active Shops List — NO trial badges */}
              {activeTenants.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                    Quick visit
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {activeTenants.slice(0, 6).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onPickTenant(t)}
                        className="text-left p-3 rounded-lg bg-white border border-[#E2E6EC] hover:border-[#071B3A] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#071B3A] truncate">
                            {t.tenant_name}
                          </p>
                          <p className="text-[11px] font-mono text-[#6B7280] truncate">
                            {t.referral_code}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#4B5563] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto pt-3 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={onOpenOwnerAccess}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#071B3A] hover:text-[#D71920] transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Shop Owner Access (PIN)</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCoopDesk}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#071B3A] hover:text-[#D71920] transition-colors cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Cooperative Desk</span>
                </button>
              </div>
            </div>

            {/* HubAlly & Dynamic Partner Brands */}
            <div className="lg:col-span-5 rounded-xl border border-[#E2E6EC] bg-white p-6 sm:p-7 flex flex-col gap-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#D71920] text-white flex items-center justify-center shrink-0">
                  <Handshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#071B3A]">HubAlly & Partner Brands</h3>
                  <p className="text-xs text-[#4B5563]">Allied services & technology brands</p>
                </div>
              </div>

              <p className="text-sm text-[#4B5563] leading-relaxed">
                Discover complementary businesses, installation allies, and partner technology brands working alongside HiTech Distributors.
              </p>

              <button
                type="button"
                onClick={onOpenAllyDirectory}
                className="w-full sm:w-fit inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#071B3A] text-[#071B3A] hover:bg-[#071B3A] hover:text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Open HubAlly Directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Dynamic Supabase Partner Ads or clean brand list */}
              <div className="pt-4 border-t border-[#E2E6EC] space-y-3 mt-auto">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                  Featured Brands & Partners
                </p>

                {visibleDynamicAds.length > 0 ? (
                  <div className="space-y-2.5">
                    {visibleDynamicAds.slice(0, 4).map((ad) => (
                      <div
                        key={ad.id}
                        className="p-3 rounded-lg bg-[#F4F6F9] border border-[#E2E6EC] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#071B3A] truncate">
                            {ad.brand || ad.title || "Partner"}
                          </p>
                          {ad.description && (
                            <p className="text-xs text-[#4B5563] truncate">{ad.description}</p>
                          )}
                        </div>
                        {ad.url && (
                          <a
                            href={ad.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => onTrackPartnerAdClick(ad.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#D71920] hover:text-[#071B3A] shrink-0"
                          >
                            <span>Visit</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-semibold tracking-wider text-[#071B3A]">
                    {fallbackBrandList.join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* TRANSPARENT ORDERING & CONTACT SECTION */}
        <section id="contact-section" className="bg-[#F4F6F9] border-t border-[#E2E6EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="grid lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#D71920]">
                  Transparent Ordering Process
                </p>
                <h2
                  className="text-2xl sm:text-3xl font-bold text-[#071B3A] tracking-tight"
                  style={{ fontFamily: "var(--ht-font-display)" }}
                >
                  Speak with our Warri desk before you pay.
                </h2>
                <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed max-w-2xl">
                  This Hublet does not collect online card payments or process automated checkouts. Every product order, corporate quote, and solar installation plan is confirmed directly with HiTech Distributors via WhatsApp or in person so stock, warranty, and exact pricing are verified first.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={generalWaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-sm font-semibold transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Chat on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={onOpenGuide}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#CBD2DC] bg-white text-[#071B3A] hover:border-[#071B3A] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>How to Use the Hublet</span>
                  </button>
                </div>

                {/* Utility links preserved from legacy landing page */}
                <div className="flex flex-wrap gap-x-6 gap-y-2 pt-4 text-xs font-semibold text-[#071B3A]">
                  <button
                    type="button"
                    onClick={onOpenCheckCoopRequest}
                    className="hover:text-[#D71920] underline underline-offset-4 cursor-pointer"
                  >
                    Check my cooperative request
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCheckInvite}
                    className="hover:text-[#D71920] underline underline-offset-4 cursor-pointer"
                  >
                    Check my invite
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-xl border border-[#E2E6EC] p-6 space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-[#071B3A]">
                  Showroom Information
                </h3>
                <div className="flex items-start gap-3 text-sm text-[#374151]">
                  <MapPin className="w-4 h-4 text-[#D71920] shrink-0 mt-1" />
                  <span>{storeAddr}</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-[#374151]">
                  <Phone className="w-4 h-4 text-[#071B3A] shrink-0 mt-1" />
                  <span className="tabular-nums">{storePhone}</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-[#374151]">
                  <Clock className="w-4 h-4 text-[#071B3A] shrink-0 mt-1" />
                  <span>{storeHours}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* PROFESSIONAL FOOTER */}
      <footer className="bg-[#071B3A] text-white border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
            <div className="space-y-3 lg:col-span-1">
              <HitechLogo variant="on-navy" size="md" />
              <p className="text-xs text-white/75 leading-relaxed">
                The Home of Digital Technology Equipment and Solar Solutions.
              </p>
              <p className="text-xs text-white/60 leading-relaxed">{storeAddr}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#FACC15] mb-3">
                Explore
              </h4>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={onEnterShowroom}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Product Showroom
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSolar}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Solar Sizing Engine
                  </button>
                </li>
                <li>
                  <a href="#editorial-section" className="hover:text-white transition-colors">
                    Buying Guides
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTenantDirectory}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    HubTenant Shops
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenAllyDirectory}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    HubAlly Partners
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#FACC15] mb-3">
                Information
              </h4>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("about")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("contact")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("editorial")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Editorial Transparency
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("privacy")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("terms")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Terms & Conditions
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalPage("cookies")}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Cookie Preferences
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#FACC15] mb-3">
                Operations
              </h4>
              <ul className="space-y-2 text-sm text-white/80">
                <li>
                  <button
                    type="button"
                    onClick={onOpenOwnerAccess}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Tenant Owner Access
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenCoopDesk}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Cooperative Desk
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenStaffRoom}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Staff Room
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenManagerHub}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Manager Hub
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <p>© {new Date().getFullYear()} HiTech Distributors. All rights reserved.</p>
            <p>Orders & payments confirmed directly via WhatsApp or in-store desk.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default HiTechHomePage;
