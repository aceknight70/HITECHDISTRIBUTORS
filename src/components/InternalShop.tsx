import React, { useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Box,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FolderPlus,
  Laptop,
  Monitor,
  Network,
  Plus,
  Printer,
  Search,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sun,
  Tv,
  X,
} from "lucide-react";
import { CATEGORIES, Product, SolarProduct } from "../data/catalog";
import * as db from "../lib/supabase";

import heroShowroomImg from "../assets/images/hitech_hero_showroom_1797769444339.jpg";
import catLaptopsImg from "../assets/images/hitech_cat_laptops_1797769443850.jpg";
import catSolarImg from "../assets/images/hitech_cat_solar_1797769443141.jpg";
import catPrintersImg from "../assets/images/hitech_cat_printers_1797769445806.jpg";
import catDesktopsImg from "../assets/images/shop_cat_desktops_1797771197914.jpg";
import catMonitorsImg from "../assets/images/shop_cat_monitors_1797771197157.jpg";
import catCamerasImg from "../assets/images/shop_cat_cameras_1797771198233.jpg";
import catCctvImg from "../assets/images/shop_cat_cctv_1797771196128.jpg";

interface InternalShopProps {
  products: Product[];
  displayedProducts: Product[];
  solarProducts: SolarProduct[];
  activeCategory: string | null;
  onSelectCategory: (catId: string | null) => void;
  onOpenSolar: () => void;
  onAddToCart: (p: Product | SolarProduct) => void;
  onViewProduct: (p: Product | SolarProduct) => void;
  onAskCoop?: (p: Product | SolarProduct) => void;
  onOpenInvoice: () => void;
  cartCount: number;
  getDisplayPrice: (p: Product | SolarProduct) => string;
  storefrontImage?: string;
  storeAddr: string;
  managerAvailable: boolean;
  currentPreset: string;
  presetSlot?: React.ReactNode;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  hideDuplicateTopControls?: boolean;
}

type SortOption = "order" | "name-asc" | "price-asc" | "price-desc";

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
  solar: Sun,
};

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  laptops: catLaptopsImg,
  solar: catSolarImg,
  printers: catPrintersImg,
  desktops: catDesktopsImg,
  monitors: catMonitorsImg,
  cameras: catCamerasImg,
  cctv: catCctvImg,
};

function parseSortablePrice(priceText: string): number | null {
  if (!priceText || priceText.trim().toUpperCase() === "CALL") return null;
  const numeric = db.parseNairaNumeric(priceText);
  return numeric > 0 ? numeric : null;
}

function isNeedsVerification(p: Product): boolean {
  const val = (p.needsVerification || "").trim().toLowerCase();
  return Boolean(val && val !== "false" && val !== "no" && val !== "0");
}

interface ShopProductCardProps {
  product: Product;
  displayPrice: string;
  onAdd: (p: Product) => void;
  onView: (p: Product) => void;
  onAskCoop?: (p: Product) => void;
  addedId: string | null;
}

const ShopProductCard: React.FC<ShopProductCardProps> = ({
  product,
  displayPrice,
  onAdd,
  onView,
  onAskCoop,
  addedId,
}) => {
  const [imgBroken, setImgBroken] = useState(false);
  const rawImg =
    product.imgFront ||
    product.imgManual ||
    product.imgSide ||
    product.imgBack ||
    product.imgTop ||
    "";
  const imgUrl = !imgBroken ? rawImg : "";
  const isCall = !displayPrice || displayPrice.trim().toUpperCase() === "CALL";
  const isToOrder = Boolean(product.stock && product.stock.toLowerCase().includes("order"));
  const needsCheck = isNeedsVerification(product);
  const isJustAdded = addedId === product.id;
  const FallbackIcon = CATEGORY_ICON_MAP[product.cat] || Box;

  return (
    <article className="group bg-white rounded-xl border border-[#E2E6ED] hover:border-[#071B3A] hover:shadow-[0_8px_24px_rgba(7,27,58,0.08)] transition-all duration-200 flex flex-col overflow-hidden">
      {/* Uniform 4:3 Image Stage */}
      <button
        type="button"
        onClick={() => onView(product)}
        aria-label={`View details for ${product.n}`}
        className="relative aspect-[4/3] w-full bg-[#F4F6F9] flex items-center justify-center overflow-hidden p-3 cursor-pointer"
      >
        {imgUrl ? (
          <img
            src={imgUrl}
            alt={product.n}
            referrerPolicy="no-referrer"
            onError={() => setImgBroken(true)}
            className="w-full h-full object-contain group-hover:scale-[1.04] transition-transform duration-300"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 text-[#6B7280] px-2 text-center">
            <FallbackIcon className="w-9 h-9 text-[#071B3A]/35" />
            <span className="text-[11px] text-[#6B7280] truncate max-w-full">
              {product.cat}
            </span>
          </div>
        )}

        {/* Single subtle status tag (max 1) */}
        {(product.newp || product.promo) && (
          <span
            className={`absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
              product.promo
                ? "bg-[#D71920] text-white"
                : "bg-[#071B3A] text-[#FACC15]"
            }`}
          >
            {product.promo ? "Promo" : "New"}
          </span>
        )}
      </button>

      {/* Content */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 gap-1.5">
        <p className="text-[11px] text-[#4B5563] uppercase tracking-wider truncate">
          {product.brand || "HiTech"}
          {" · "}
          {product.cat}
        </p>

        <h3 className="text-[13px] sm:text-[15px] font-bold text-[#071B3A] leading-snug line-clamp-2 min-h-[2.45em]">
          <button
            type="button"
            onClick={() => onView(product)}
            className="text-left hover:text-[#D71920] transition-colors cursor-pointer"
          >
            {product.n}
          </button>
        </h3>

        {product.sp && (
          <p className="text-[11px] sm:text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
            {product.sp}
          </p>
        )}

        {/* Honest availability / verification notes */}
        {(isToOrder || needsCheck) && (
          <p className="text-[11px] font-medium text-[#D71920]">
            {isToOrder ? "To Order" : "Verify spec before order"}
          </p>
        )}

        {/* Aligned price & action footer */}
        <div className="mt-auto pt-3 border-t border-[#E2E6ED] flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm sm:text-base font-bold text-[#071B3A] tabular-nums">
              {isCall ? "Ask for price" : displayPrice}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAdd(product)}
              className={`flex-1 h-9 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                isJustAdded
                  ? "bg-[#0F766E] text-white"
                  : "bg-[#071B3A] hover:bg-[#0D2A58] text-white"
              }`}
            >
              {isJustAdded ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>Add</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onView(product)}
              className="h-9 px-2.5 rounded-lg border border-[#CBD2DC] hover:border-[#071B3A] text-[#071B3A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Details
            </button>
          </div>

          {onAskCoop && (
            <button
              type="button"
              onClick={() => onAskCoop(product)}
              className="text-[11px] font-medium text-[#4B5563] hover:text-[#071B3A] underline underline-offset-2 text-left cursor-pointer"
            >
              Ask via cooperative
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export const InternalShop: React.FC<InternalShopProps> = ({
  products,
  displayedProducts,
  solarProducts,
  activeCategory,
  onSelectCategory,
  onOpenSolar,
  onAddToCart,
  onViewProduct,
  onAskCoop,
  onOpenInvoice,
  cartCount,
  getDisplayPrice,
  storefrontImage,
  storeAddr,
  managerAvailable,
  currentPreset,
  presetSlot,
  searchQuery: controlledSearchQuery,
  onSearchQueryChange,
  hideDuplicateTopControls = false,
}) => {
  const [internalSearchQuery, setInternalSearchQuery] = useState("");
  const searchQuery =
    controlledSearchQuery !== undefined ? controlledSearchQuery : internalSearchQuery;
  const setSearchQuery = (next: string) => {
    if (onSearchQueryChange) {
      onSearchQueryChange(next);
    } else {
      setInternalSearchQuery(next);
    }
  };
  const [sortBy, setSortBy] = useState<SortOption>("order");
  const [heroIndex, setHeroIndex] = useState(0);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [showAllPopular, setShowAllPopular] = useState(false);
  const [bannerImgBroken, setBannerImgBroken] = useState(false);
  const catalogueRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleAdd = (p: Product) => {
    onAddToCart(p);
    setAddedId(p.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === p.id ? null : prev));
    }, 1200);
  };

  const scrollToCatalogue = () => {
    window.setTimeout(() => {
      catalogueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  const handleCategorySelect = (catId: string | null) => {
    if (catId === "solar") {
      onOpenSolar();
      return;
    }
    onSelectCategory(catId);
    scrollToCatalogue();
  };

  // Ordered quick-category strip covering all 11 existing categories
  const quickCategories = useMemo(() => {
    const solarItem = {
      id: "solar",
      name: "Solar",
      count: solarProducts.length,
    };
    const laptops = CATEGORIES.find((c) => c.id === "laptops");
    const printers = CATEGORIES.find((c) => c.id === "printers");
    const rest = CATEGORIES.filter((c) => c.id !== "laptops" && c.id !== "printers");
    const ordered = [laptops, solarItem, printers, ...rest].filter(Boolean) as {
      id: string;
      name: string;
      description?: string;
      count?: number;
    }[];
    return ordered.map((item) => ({
      ...item,
      count:
        item.id === "solar"
          ? solarProducts.length
          : displayedProducts.filter((p) => p.cat === item.id).length,
    }));
  }, [displayedProducts, solarProducts.length]);

  // Featured Products (honest label — no fabricated sales rankings)
  const featuredProducts = useMemo(() => {
    const promo = displayedProducts.filter((p) => p.promo);
    const withImg = displayedProducts.filter((p) => Boolean(p.imgFront || p.imgManual));
    const priced = displayedProducts.filter(
      (p) => p.price && p.price.trim() !== "" && p.price.toUpperCase() !== "CALL"
    );
    const out: Product[] = [];
    const seen = new Set<string>();
    for (const pool of [promo, withImg, priced, displayedProducts]) {
      for (const p of pool) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
        if (out.length >= 8) return out;
      }
    }
    return out;
  }, [displayedProducts]);

  // Actual New Arrivals strictly from existing `newp` flag
  const newArrivals = useMemo(
    () => displayedProducts.filter((p) => Boolean(p.newp)).slice(0, 8),
    [displayedProducts]
  );

  // Campaign Hero Slides driven solely by real store data & editable banner image
  const heroSlides = useMemo(() => {
    const promoCount = displayedProducts.filter((p) => p.promo).length;
    const newCount = displayedProducts.filter((p) => p.newp).length;
    const liveBanner =
      !bannerImgBroken && storefrontImage ? storefrontImage : heroShowroomImg;

    const slides: {
      id: string;
      kicker: string;
      title: string;
      subtitle: string;
      ctaLabel: string;
      image: string;
      onAction: () => void;
    }[] = [
      {
        id: "showroom-banner",
        kicker: `HiTech Shop · ${currentPreset}`,
        title: "Digital Technology & Office Equipment",
        subtitle: `Explore ${displayedProducts.length} live catalogue entries across laptops, printers, desktops, CCTV, networking, and accessories.`,
        ctaLabel: "Browse Catalogue",
        image: liveBanner,
        onAction: () => {
          onSelectCategory(null);
          scrollToCatalogue();
        },
      },
      {
        id: "solar-campaign",
        kicker: "Solar Infrastructure",
        title: "Inverters, Batteries & Panels for Reliable Power",
        subtitle: `${solarProducts.length} solar hardware entries ready for enquiry, plus our interactive Solar Sizing Engine.`,
        ctaLabel: "Open Solar Hub",
        image: catSolarImg,
        onAction: onOpenSolar,
      },
    ];

    if (newCount > 0 || promoCount > 0) {
      slides.push({
        id: "highlights",
        kicker: promoCount > 0 ? "Featured & New" : "New Arrivals",
        title:
          promoCount > 0
            ? `${promoCount} Promotional Items & ${newCount} New Listings`
            : `${newCount} New Catalogue Additions`,
        subtitle:
          "Prices reflect your current view preset. Confirm stock and final pricing via WhatsApp or Raise Invoice.",
        ctaLabel: "View Highlights",
        image: catLaptopsImg,
        onAction: () => {
          onSelectCategory(null);
          scrollToCatalogue();
        },
      });
    }

    return slides;
  }, [
    bannerImgBroken,
    currentPreset,
    displayedProducts,
    onOpenSolar,
    onSelectCategory,
    solarProducts.length,
    storefrontImage,
  ]);

  const activeSlide = heroSlides[heroIndex % heroSlides.length];

  // Full catalogue list preserving exact legacy printers data rule
  const baseCatalogueList = useMemo(() => {
    const source = activeCategory === "printers" ? products : displayedProducts;
    if (!activeCategory) return source;
    return source.filter((p) => p.cat === activeCategory);
  }, [activeCategory, displayedProducts, products]);

  const filteredCatalogue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = baseCatalogueList;
    if (q) {
      list = list.filter((p) => {
        const hay = [
          p.n,
          p.sp,
          p.brand,
          p.pn,
          p.cat,
          p.desc,
          p.searchKeywords,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      });
    }

    const sorted = [...list];
    if (sortBy === "name-asc") {
      sorted.sort((a, b) => (a.n || "").localeCompare(b.n || ""));
    } else if (sortBy === "price-asc") {
      sorted.sort((a, b) => {
        const pa = parseSortablePrice(getDisplayPrice(a));
        const pb = parseSortablePrice(getDisplayPrice(b));
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pa - pb;
      });
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => {
        const pa = parseSortablePrice(getDisplayPrice(a));
        const pb = parseSortablePrice(getDisplayPrice(b));
        if (pa === null && pb === null) return 0;
        if (pa === null) return 1;
        if (pb === null) return -1;
        return pb - pa;
      });
    }
    return sorted;
  }, [baseCatalogueList, getDisplayPrice, searchQuery, sortBy]);

  const popularCategories = showAllPopular ? quickCategories : quickCategories.slice(0, 8);
  const showEditorialLandingBlocks = !activeCategory && !searchQuery.trim();

  return (
    <div className="bg-white text-[#071B3A] rounded-2xl border border-[#E2E6ED] overflow-hidden shadow-[0_2px_16px_rgba(7,27,58,0.04)]">
      {/* A. COMPACT SHOP HEADER */}
      <div className="px-4 sm:px-6 py-4 bg-white border-b border-[#E2E6ED] flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2
              className="text-lg sm:text-2xl font-bold text-[#071B3A] tracking-tight leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              HiTech Shop
            </h2>
            <p className="text-xs text-[#4B5563] mt-0.5 truncate">
              {storeAddr}
              {" · "}
              {managerAvailable ? "Manager in-store" : "Manager on-site"}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSolar}
              className="h-9 px-3 rounded-lg bg-[#F4F6F9] hover:bg-[#E2E6ED] text-[#071B3A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sun className="w-3.5 h-3.5 text-[#D71920]" />
              <span>Solar Hub</span>
            </button>
            {!hideDuplicateTopControls && (
              <button
                type="button"
                onClick={onOpenInvoice}
                className="h-9 px-3 rounded-lg bg-[#071B3A] hover:bg-[#0D2A58] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Order</span>
                {cartCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded bg-[#D71920] text-white text-[10px] font-bold tabular-nums leading-none">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Integrated Search Input — hidden on desktop when HubletTopNav provides live search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scrollToCatalogue();
          }}
          className={`relative flex items-center ${hideDuplicateTopControls ? "md:hidden" : ""}`}
          role="search"
          aria-label="Search internal Shop catalogue"
        >
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search laptops, printers, inverters, part numbers..."
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#F4F6F9] border border-[#E2E6ED] text-sm text-[#071B3A] placeholder-[#6B7280] focus:bg-white focus:border-[#071B3A] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3 p-1 rounded-md text-[#6B7280] hover:text-[#071B3A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Active search filter indicator when searching via top navigation bar */}
        {hideDuplicateTopControls && searchQuery.trim() && (
          <div className="hidden md:flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F4F6F9] border border-[#E2E6ED] text-xs text-[#071B3A]">
            <span>
              Filtering Shop for <strong className="font-semibold">&ldquo;{searchQuery.trim()}&rdquo;</strong>
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-[#D71920] font-semibold hover:underline cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}

        {/* Preserve existing PresetSelector inside Shop seamlessly */}
        {presetSlot && <div className="pt-1">{presetSlot}</div>}
      </div>

      {/* Main White Storefront Body */}
      <div className="px-4 sm:px-6 py-5 sm:py-7 space-y-8">
        {/* B. PROMOTIONAL HERO BANNER */}
        {showEditorialLandingBlocks && activeSlide && (
          <section
            aria-label="Shop highlights"
            className="relative rounded-2xl overflow-hidden bg-[#071B3A] text-white grid md:grid-cols-12 items-stretch min-h-[220px] sm:min-h-[260px]"
          >
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-center gap-3 z-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FACC15]">
                {activeSlide.kicker}
              </p>
              <h3
                className="text-xl sm:text-3xl font-bold leading-[1.12] tracking-tight text-white"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {activeSlide.title}
              </h3>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-md">
                {activeSlide.subtitle}
              </p>
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={activeSlide.onAction}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D71920] hover:bg-[#B8141A] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{activeSlide.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="md:col-span-6 relative min-h-[180px] md:min-h-full bg-[#0D2A58] overflow-hidden">
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (activeSlide.id === "showroom-banner") {
                    setBannerImgBroken(true);
                  }
                }}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-[#071B3A]/70 via-transparent to-transparent pointer-events-none" />
            </div>

            {/* Slide Controls */}
            {heroSlides.length > 1 && (
              <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                  }
                  aria-label="Previous slide"
                  className="w-8 h-8 rounded-full bg-[#071B3A]/85 border border-white/25 text-white hover:border-[#FACC15] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1 px-1">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Show slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === heroIndex % heroSlides.length
                          ? "w-5 bg-[#FACC15]"
                          : "w-1.5 bg-white/45 hover:bg-white/80"
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroIndex((prev) => (prev + 1) % heroSlides.length)}
                  aria-label="Next slide"
                  className="w-8 h-8 rounded-full bg-[#071B3A]/85 border border-white/25 text-white hover:border-[#FACC15] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* C. QUICK CATEGORY NAVIGATION (Horizontal Scroll Strip) */}
        <section aria-label="Quick categories" className="-mx-4 sm:mx-0">
          <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto hide-scrollbar px-4 sm:px-0 pb-1">
            {quickCategories.map((cat) => {
              const Icon = CATEGORY_ICON_MAP[cat.id] || Box;
              const thumb = CATEGORY_IMAGE_MAP[cat.id];
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  className="flex flex-col items-center gap-2 shrink-0 w-[76px] sm:w-[88px] group cursor-pointer"
                >
                  <div
                    className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl overflow-hidden flex items-center justify-center border transition-all ${
                      isSelected
                        ? "border-[#D71920] ring-2 ring-[#D71920]/25 bg-white"
                        : "border-[#E2E6ED] bg-[#F4F6F9] group-hover:border-[#071B3A]"
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={cat.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    ) : (
                      <Icon
                        className={`w-6 h-6 transition-colors ${
                          isSelected
                            ? "text-[#D71920]"
                            : "text-[#071B3A] group-hover:text-[#D71920]"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold leading-tight text-center line-clamp-2 ${
                      isSelected ? "text-[#D71920]" : "text-[#071B3A]"
                    }`}
                  >
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* D. POPULAR CATEGORIES */}
        {showEditorialLandingBlocks && (
          <section aria-labelledby="shop-popular-categories">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <h3
                  id="shop-popular-categories"
                  className="text-base sm:text-xl font-bold text-[#071B3A] tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Popular Categories
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Browse live inventory by department
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllPopular((prev) => !prev)}
                className="text-xs font-semibold text-[#D71920] hover:text-[#071B3A] whitespace-nowrap cursor-pointer"
              >
                {showAllPopular ? "Show less" : `All ${quickCategories.length}`}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {popularCategories.map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.id] || Box;
                const thumb = CATEGORY_IMAGE_MAP[cat.id];
                const isSolar = cat.id === "solar";
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategorySelect(cat.id)}
                    className={`group text-left rounded-xl overflow-hidden border transition-all flex flex-col cursor-pointer ${
                      isSolar
                        ? "bg-[#071B3A] text-white border-[#071B3A] hover:border-[#FACC15]"
                        : "bg-white text-[#071B3A] border-[#E2E6ED] hover:border-[#071B3A]"
                    }`}
                  >
                    <div
                      className={`aspect-[4/3] w-full flex items-center justify-center overflow-hidden ${
                        isSolar ? "bg-[#0D2A58]" : "bg-[#F4F6F9]"
                      }`}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={cat.name}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <Icon className="w-9 h-9 text-[#071B3A] group-hover:text-[#D71920] transition-colors" />
                      )}
                    </div>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-bold truncate ${
                            isSolar ? "text-white" : "text-[#071B3A]"
                          }`}
                        >
                          {cat.name}
                        </p>
                        <p
                          className={`text-[11px] tabular-nums ${
                            isSolar ? "text-[#FACC15]" : "text-[#6B7280]"
                          }`}
                        >
                          {cat.count} {cat.count === 1 ? "item" : "items"}
                        </p>
                      </div>
                      <ArrowRight
                        className={`w-4 h-4 shrink-0 ${
                          isSolar
                            ? "text-[#FACC15]"
                            : "text-[#6B7280] group-hover:text-[#071B3A]"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* E. FEATURED PRODUCTS (honest label — no fabricated sales rankings) */}
        {showEditorialLandingBlocks && featuredProducts.length > 0 && (
          <section aria-labelledby="shop-featured-products">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <h3
                  id="shop-featured-products"
                  className="text-base sm:text-xl font-bold text-[#071B3A] tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Featured Products
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Highlighted items from the live catalogue
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToCatalogue}
                className="text-xs font-semibold text-[#D71920] hover:text-[#071B3A] whitespace-nowrap cursor-pointer"
              >
                View all
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {featuredProducts.slice(0, 4).map((p) => (
                <ShopProductCard
                  key={`feat-${p.id}`}
                  product={p}
                  displayPrice={getDisplayPrice(p)}
                  onAdd={handleAdd}
                  onView={(prod) => onViewProduct(prod)}
                  onAskCoop={onAskCoop ? (prod) => onAskCoop(prod) : undefined}
                  addedId={addedId}
                />
              ))}
            </div>
          </section>
        )}

        {/* F. NEW ARRIVALS (strictly actual `newp` records) */}
        {showEditorialLandingBlocks && newArrivals.length > 0 && (
          <section aria-labelledby="shop-new-arrivals">
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <h3
                  id="shop-new-arrivals"
                  className="text-base sm:text-xl font-bold text-[#071B3A] tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  New Arrivals
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Recently marked additions in the catalogue
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {newArrivals.slice(0, 4).map((p) => (
                <ShopProductCard
                  key={`new-${p.id}`}
                  product={p}
                  displayPrice={getDisplayPrice(p)}
                  onAdd={handleAdd}
                  onView={(prod) => onViewProduct(prod)}
                  onAskCoop={onAskCoop ? (prod) => onAskCoop(prod) : undefined}
                  addedId={addedId}
                />
              ))}
            </div>
          </section>
        )}

        {/* G. FULL CATALOGUE (2-col mobile, 3-col tablet, 4-col desktop) */}
        <section
          ref={catalogueRef}
          id="shop-full-catalogue"
          aria-labelledby="shop-catalogue-heading"
          className="pt-4 border-t border-[#E2E6ED] scroll-mt-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
            <div>
              <h3
                id="shop-catalogue-heading"
                className="text-base sm:text-xl font-bold text-[#071B3A] tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {activeCategory
                  ? CATEGORIES.find((c) => c.id === activeCategory)?.name || "Catalogue"
                  : "Full Catalogue"}
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                Showing {filteredCatalogue.length}{" "}
                {filteredCatalogue.length === 1 ? "product" : "products"}
                {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ""}
              </p>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <SlidersHorizontal className="w-4 h-4 text-[#4B5563] shrink-0" />
              <label htmlFor="shop-sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="shop-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 px-3 rounded-lg bg-[#F4F6F9] border border-[#E2E6ED] text-xs font-semibold text-[#071B3A] focus:border-[#071B3A] focus:outline-none cursor-pointer"
              >
                <option value="order">Catalogue Order</option>
                <option value="name-asc">Name: A to Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Interactive Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-3 mb-4">
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === null
                  ? "bg-[#071B3A] text-white"
                  : "bg-[#F4F6F9] text-[#374151] hover:bg-[#E2E6ED]"
              }`}
            >
              All ({displayedProducts.length})
            </button>
            {CATEGORIES.map((cat) => {
              const count = displayedProducts.filter((p) => p.cat === cat.id).length;
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(isSelected ? null : cat.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-[#071B3A] text-white"
                      : "bg-[#F4F6F9] text-[#374151] hover:bg-[#E2E6ED]"
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenSolar}
              className="h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 bg-[#F4F6F9] text-[#D71920] hover:bg-[#071B3A] hover:text-white transition-colors cursor-pointer"
            >
              Solar Hub ({solarProducts.length}) →
            </button>
          </div>

          {/* 2-col Mobile / 3-col Tablet / 4-col Desktop Product Grid */}
          {filteredCatalogue.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {filteredCatalogue.map((p) => (
                <ShopProductCard
                  key={p.id}
                  product={p}
                  displayPrice={getDisplayPrice(p)}
                  onAdd={handleAdd}
                  onView={(prod) => onViewProduct(prod)}
                  onAskCoop={onAskCoop ? (prod) => onAskCoop(prod) : undefined}
                  addedId={addedId}
                />
              ))}
            </div>
          ) : (
            <div className="py-12 px-6 text-center rounded-xl bg-[#F4F6F9] border border-[#E2E6ED]">
              <p className="text-sm font-bold text-[#071B3A]">No matching products found</p>
              <p className="text-xs text-[#4B5563] mt-1">
                Try another search term or clear your category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  onSelectCategory(null);
                }}
                className="mt-4 px-4 py-2 rounded-lg bg-[#071B3A] text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}
        </section>

        {/* Bottom Order List Reminder Strip (keeps WhatsApp / Invoice workflow obvious) */}
        {cartCount > 0 && (
          <div className="rounded-xl bg-[#071B3A] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">
                {cartCount} {cartCount === 1 ? "item" : "items"} in your order list
              </p>
              <p className="text-xs text-white/75">
                Review quantities, raise an invoice, or send directly to WhatsApp.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInvoice}
              className="px-4 py-2.5 rounded-lg bg-[#D71920] hover:bg-[#B8141A] text-white text-xs font-bold uppercase tracking-wider cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Order & Invoice →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default InternalShop;
