import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  HelpCircle,
  Home,
  KeyRound,
  Lock,
  Search,
  Settings,
  ShoppingCart,
  Store,
  User,
  X,
} from "lucide-react";
import { HitechLogo } from "./HitechLogo";
import * as db from "../lib/supabase";

interface HubletTopNavProps {
  currentRoom: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onBack: () => void;
  onGoHome: () => void;
  onGoShop: () => void;
  onOpenInvoice: () => void;
  onOpenGuide: () => void;
  onOpenOwnerAccess: () => void;
  onOpenStaffRoom: () => void;
  onOpenManagerHub: () => void;
  onOpenCoopRequestCheck: () => void;
  onOpenInviteCheck: () => void;
  cartCount: number;
  enteredTenant: db.HubTenant | null;
  activeTenantSpace: db.HubTenant | null;
  onReturnToTenant: () => void;
  hitechSession: db.HiTechSession | null;
  authenticatedMerchantSession: db.HubTenant | null;
}

const ROOM_LABELS: Record<string, string> = {
  showroom: "Shop",
  solar: "Solar Hub",
  gallery: "Gallery",
  video: "Videos",
  display: "Display",
  invoice: "Order",
  deals: "Deals",
  livesheet: "Prices",
  channels: "Channels",
  operational: "Ops",
  repair: "Repair",
  info: "AI Help",
  contact: "Contact",
  compare: "Compare",
  feedback: "Reviews",
  pickup: "Pickup",
  staff: "Staff",
  manager: "Manager",
  master: "Master",
  school: "School",
};

/**
 * Polished responsive Top Navigation Bar rendered strictly inside the internal
 * Hublet application (inStore === true). Complements the preserved bottom
 * navigation bar with brand identity, live search, account/access menu,
 * help guide, and cart/order shortcut. Never rendered on the original landing screen.
 */
export const HubletTopNav: React.FC<HubletTopNavProps> = ({
  currentRoom,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onBack,
  onGoHome,
  onGoShop,
  onOpenInvoice,
  onOpenGuide,
  onOpenOwnerAccess,
  onOpenStaffRoom,
  onOpenManagerHub,
  onOpenCoopRequestCheck,
  onOpenInviteCheck,
  cartCount,
  enteredTenant,
  activeTenantSpace,
  onReturnToTenant,
  hitechSession,
  authenticatedMerchantSession,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (mobileSearchOpen) {
      window.setTimeout(() => mobileInputRef.current?.focus(), 40);
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!accountOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [accountOpen]);

  const activeAccountName = hitechSession
    ? (hitechSession.name || hitechSession.role || "Staff").split(/\s+/)[0]
    : authenticatedMerchantSession
    ? (authenticatedMerchantSession.tenant_name || "Owner").split(/\s+/)[0]
    : "";

  const roomLabel = ROOM_LABELS[currentRoom] || currentRoom;

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    setMobileSearchOpen(false);
  };

  return (
    <header
      className="ht-top-nav sticky top-0 z-40 w-full bg-[#071B3A] text-white border-b border-white/10 shadow-[0_4px_16px_rgba(7,27,58,0.2)]"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* LEFT: Back, Home (to original landing screen), Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="h-9 px-2 sm:px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">Back</span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Return to Hublet cover screen"
            title="Return to Hublet cover"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onGoShop}
            aria-label="HiTech Shop"
            className="flex items-center gap-2 pl-0.5 cursor-pointer shrink-0 min-w-0"
          >
            <HitechLogo variant="on-navy" size="sm" />
          </button>

          <span className="hidden xl:inline-flex items-center pl-2 ml-1 border-l border-white/20 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FACC15] whitespace-nowrap shrink-0">
            {roomLabel}
          </span>
        </div>

        {/* CENTER: Desktop live search bar */}
        <form
          onSubmit={submitSearch}
          role="search"
          aria-label="Search HiTech catalogue"
          className="hidden md:flex items-center relative flex-1 max-w-md mx-2"
        >
          <Search className="w-4 h-4 text-white/60 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search laptops, printers, inverters, P/N..."
            className="w-full h-9 pl-9 pr-8 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder-white/60 focus:bg-white focus:text-[#071B3A] focus:placeholder-[#6B7280] focus:border-[#FACC15] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2.5 text-white/60 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* RIGHT: Search toggle (mobile), Guide, Tenant return, Account, Cart/Order */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={mobileSearchOpen ? "Close search" : "Search catalogue"}
            aria-expanded={mobileSearchOpen}
            className={`md:hidden w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              mobileSearchOpen
                ? "bg-[#FACC15] text-[#071B3A]"
                : "bg-white/10 hover:bg-white/20 text-white"
            }`}
          >
            {mobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {/* Active HubTenant shortcut (if visiting via referral) */}
          {enteredTenant && !activeTenantSpace && (
            <button
              type="button"
              onClick={onReturnToTenant}
              title={`Return to ${enteredTenant.tenant_name}'s storefront`}
              className="hidden sm:inline-flex h-9 px-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span className="max-w-[96px] truncate">
                {enteredTenant.tenant_name.split(" ")[0]}
              </span>
            </button>
          )}

          {/* Hublet Guide */}
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="How to use Hublet"
            title="Guide"
            className="hidden sm:flex w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Account / Portal Access Menu */}
          <div ref={accountRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              aria-label="Account and access menu"
              className={`h-9 px-2 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                accountOpen || activeAccountName
                  ? "bg-white/20 text-white border border-[#FACC15]/70"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <User className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline max-w-[80px] truncate">
                {activeAccountName || "Account"}
              </span>
            </button>

            {accountOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 mt-2 w-60 rounded-xl bg-white text-[#071B3A] border border-[#E2E6ED] shadow-[0_14px_38px_rgba(7,27,58,0.28)] py-2 z-50"
              >
                <div className="px-3.5 py-2 border-b border-[#E2E6ED]">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    {activeAccountName ? "Signed In" : "Hublet Access"}
                  </p>
                  <p className="text-sm font-bold text-[#071B3A] truncate mt-0.5">
                    {hitechSession
                      ? `${hitechSession.name} (${hitechSession.role})`
                      : authenticatedMerchantSession
                      ? authenticatedMerchantSession.tenant_name
                      : "Guest Visitor"}
                  </p>
                </div>

                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenOwnerAccess();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#071B3A] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-[#071B3A] shrink-0" />
                    <span>Tenant Owner Access (PIN)</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenCoopRequestCheck();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#071B3A] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Building2 className="w-4 h-4 text-[#071B3A] shrink-0" />
                    <span>Check Cooperative Request</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenInviteCheck();
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs font-semibold text-[#071B3A] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 text-[#071B3A] shrink-0" />
                    <span>Check My Invite</span>
                  </button>
                </div>

                <div className="border-t border-[#E2E6ED] py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenStaffRoom();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#374151] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Staff Room</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenManagerHub();
                    }}
                    className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#374151] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 shrink-0" />
                    <span>Manager Hub</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenGuide();
                    }}
                    className="sm:hidden w-full px-3.5 py-2 text-left text-xs font-medium text-[#374151] hover:bg-[#F4F6F9] flex items-center gap-2.5 cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>How to Use Hublet</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Cart / Order Button */}
          <button
            type="button"
            onClick={onOpenInvoice}
            aria-label={`Order list, ${cartCount} items`}
            className={`relative h-9 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              currentRoom === "invoice"
                ? "bg-[#D71920] text-white"
                : "bg-white text-[#071B3A] hover:bg-[#F4F6F9]"
            }`}
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Order</span>
            {cartCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold leading-none tabular-nums ${
                  currentRoom === "invoice"
                    ? "bg-white text-[#D71920]"
                    : "bg-[#D71920] text-white"
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Expandable Search Strip */}
      {mobileSearchOpen && (
        <form
          onSubmit={submitSearch}
          role="search"
          aria-label="Search HiTech catalogue"
          className="md:hidden px-3 pb-3 pt-1 border-t border-white/10 flex items-center gap-2 bg-[#071B3A]"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={mobileInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products, brands, part numbers..."
              className="w-full h-10 pl-9 pr-8 rounded-lg bg-white text-sm text-[#071B3A] placeholder-[#6B7280] focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#071B3A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="h-10 px-3.5 rounded-lg bg-[#D71920] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Go
          </button>
        </form>
      )}
    </header>
  );
};

export default HubletTopNav;
