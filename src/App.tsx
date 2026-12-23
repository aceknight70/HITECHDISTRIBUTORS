import React, { useState, useEffect, useRef } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import {
  Laptop,
  Printer,
  Monitor,
  Camera,
  Shield,
  Network,
  Tv,
  Cpu,
  FolderPlus,
  Sun,
  Home,
  MessageSquare,
  ShoppingCart,
  Wrench,
  Tag,
  FileText,
  HelpCircle,
  Mail,
  Star,
  Clock,
  Lock,
  ChevronLeft,
  ChevronRight,
  Upload,
  AlertTriangle,
  Send,
  Calendar,
  CheckCircle,
  Search,
  Sliders,
  PhoneCall,
  User,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  Video,
  Eye,
  MapPin,
  Building,
  Info,
  Database,
  X,
  Zap,
  Smartphone,
  Box,
  Loader2,
  Settings,
  Save,
  GitCompare,
  Facebook,
  Instagram,
  Globe,
  Download,
  MessageCircle,
  GraduationCap,
  Play,
  Edit,
  Moon,
  Users,
  Store, Handshake, ExternalLink, Bot, ArrowLeft, Phone, DollarSign, PackageCheck, Copy, Check, AlertCircle, Share2, Link,
  Truck, Key, LogOut, ClipboardList, Building2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ManagerManageStaff from "./components/ManagerManageStaff";
import ManagerPeopleSection from "./components/ManagerPeopleSection";
import ChangeMyPinModal from "./components/ChangeMyPinModal";
import AdminReAuthDialog from "./components/AdminReAuthDialog";
import LockoutCountdownBanner, { useLockoutRemainingSeconds } from "./components/LockoutCountdownBanner";
import CustomerQuestionLog from "./components/CustomerQuestionLog";
import ManagerQuestionLogReview from "./components/ManagerQuestionLogReview";
import CoopRequestModal from "./components/CoopRequestModal";
import CoopMyRequestModal from "./components/CoopMyRequestModal";
import CooperativeDesk from "./components/CooperativeDesk";
import StaffCoopRequestsSection from "./components/StaffCoopRequestsSection";
import ManagerCooperativesSection from "./components/ManagerCooperativesSection";
import CoopInvitePublicPage from "./components/CoopInvitePublicPage";
import StorefrontEnquirySection from "./components/StorefrontEnquirySection";
import StorefrontEnquirySettingsCard from "./components/StorefrontEnquirySettingsCard";
import { supabase, base64ToBlob, uploadToSupabaseStorage, fetchHubAllies, saveHubAlly, deleteHubAlly, fetchHubTenants, saveHubTenant, deleteHubTenant, logAllyReferral, logTenantTraffic, findMatchingTenant, HubAlly, HubTenant, HubTenantProduct, HubTenantCommission, HubTenantOrder, MasterTenantNotification } from "./lib/supabase";
import * as db from "./lib/supabase";
import { PRODUCTS as initialProducts, SOLAR_PRODUCTS as initialSolarProducts, CATEGORIES, SOLAR_CATEGORIES, Product, SolarProduct, DEFAULT_CSV_DATA } from "./data/catalog";
import { HitechLogo } from "./components/HitechLogo";
import MasterSection from "./MasterSection";
import TenantSelfService from "./TenantSelfService";
import TenantPhotoLightbox from "./components/TenantPhotoLightbox";
import { GalleryCard, getCategoryFallbackImage } from "./components/GalleryCard";
import { InternalShop } from "./components/InternalShop";
import { HubletTopNav } from "./components/HubletTopNav";
import { TenantFloatingMenu } from "./components/TenantFloatingMenu";
import { TenantShowroomBanners } from "./components/TenantShowroomBanners";
import TenantPhotoManagerModal from "./components/TenantPhotoManagerModal";
import { LegalPageModal, LegalPageId } from "./components/LegalPageModal";
import { ArticleModal } from "./components/ArticleModal";
import { EDITORIAL_ARTICLES, EditorialArticle } from "./data/articles";

// Global constant fallback config
const WA_SALES = "2348065210611"; 
const WA_INVENTORY = "2348034832773";
const WA_GM = "2348032175552";
const WA_GEN = "2347032724432";
const STORE = {
  name: "HiTech Emporium",
  legalName: "HiTech Distributors",
  addr: "6 Airport Road, Warri, Delta State, Nigeria",
  phone: "08032175552",
  hours: "Mon–Sat 8am–6pm",
  site: "hitechd.com"
};

// Types for app state
interface CartItem {
  product: Product | SolarProduct;
  quantity: number;
}

interface RepairSubmission {
  id: string;
  name: string;
  phone: string;
  email?: string;
  productName: string;
  modelSerial: string;
  problem: string;
  method: string;
  ref: string;
  status: "Received" | "Under Review" | "Being Repaired" | "Ready for Collection" | "Collected";
  submittedAt: string;
}

interface GMRequest {
  id: string;
  type: string;
  message: string;
  name: string;
  phone: string;
  preferredTime: string;
  status: "pending" | "resolved";
  timestamp: string;
}

interface FeedbackReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  timestamp: string;
}

interface PickupSlot {
  id: string;
  name: string;
  phone: string;
  items: string;
  date: string;
  timeSlot: string;
  status: "scheduled" | "completed" | "cancelled";
  timestamp: string;
}

interface CustomDeal {
  id: string;
  title: string;
  desc: string;
  oldPrice: string;
  newPrice: string;
  badge: string;
}

interface VideoGalleryItem {
  id: string;
  title: string;
  description: string;
  url: string;
  thumbnailUrl?: string;
  category: string;
  timestamp: string;
  views?: string;
  duration?: string;
}

const Teleprompter = ({ text }: { text: string }) => {
  return (
    <div className="bg-[#1a2a4a] text-white py-2 border-4 border-[#1a2a4a] mb-6 overflow-hidden flex items-center shadow-[4px_4px_0px_0px_rgba(26,42,74,1)] relative group select-none">
      <span className="flex-shrink-0 z-10 bg-[#1a2a4a] pr-3 pl-4 flex items-center gap-2 font-black uppercase tracking-widest text-[10px]">
        <span className="text-sm">📢</span> <span className="hidden sm:inline">NOTICE:</span>
      </span>
      <div className="flex-grow overflow-hidden relative">
        <div className="whitespace-nowrap animate-marquee pause-marquee text-xs font-mono">
          {text}
        </div>
      </div>
    </div>
  );
};

const ProductCard = ({ p, onAdd, onView, onAskCoop, index, displayPrice }: { p: Product; onAdd: (p: Product) => void; onView: (p: Product) => void; onAskCoop?: (p: Product) => void; index: number; displayPrice?: string; key?: any }) => {
  const [imgSrc, setImgSrc] = React.useState<string>("");

  React.useEffect(() => {
    if (p) {
      setImgSrc(p.imgFront || p.imgManual || p.imgSide || p.imgBack || p.imgTop || getCategoryFallbackImage(p.cat || ""));
    }
  }, [p]);

  return (
    <div className="bg-white border-2 border-[#1a2a4a] p-3 flex flex-col gap-1.5 relative group hover:shadow-[6px_6px_0px_0px_rgba(26,42,74,1)] transition-all">
      <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-widest">
        <span className="bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded flex items-center gap-1 border border-slate-300">
          <span className="opacity-60 text-[8px]">No.</span> {p.displayOrder || index + 1}
        </span>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map(dot => (
            <div key={dot} className={`w-1.5 h-1.5 rounded-full ${dot === 1 ? 'bg-amber-500' : 'bg-blue-500'} opacity-70`} />
          ))}
        </div>
      </div>
      
      <div className="w-full h-[128px] bg-slate-50 flex items-center justify-center border border-dashed border-slate-300 rounded shadow-sm overflow-hidden relative cursor-pointer group-hover:bg-slate-100/80 transition-all" onClick={() => onView(p)}>
        {imgSrc ? (
          <img 
            src={imgSrc} 
            alt={p.n} 
            className="w-full h-full object-contain hover:scale-110 transition-transform duration-300 drop-shadow-sm bg-white" 
            referrerPolicy="no-referrer"
            onError={() => {
              setImgSrc("");
            }}
          />
        ) : (
          <div className="text-slate-400 opacity-80 flex flex-col items-center justify-center gap-1 p-3 text-center">
            {p.cat === "laptops" ? (
              <Laptop className="w-8 h-8 text-slate-400" />
            ) : p.cat === "printers" ? (
              <Printer className="w-8 h-8 text-slate-400" />
            ) : (
              <Box className="w-8 h-8 text-slate-400" />
            )}
            <span className="text-[9px] font-black tracking-wider uppercase text-slate-500">No Image Uploaded</span>
            <span className="text-[8px] text-slate-400 font-medium">(Click to Add Photo)</span>
          </div>
        )}
      </div>

      <div className="flex gap-1.5 flex-wrap">
        <span className="px-1.5 py-0.5 bg-[#1a2a4a] text-white text-[9px] font-bold uppercase tracking-wider">{p.brand || "HITECH"}</span>
        <span className={`px-1.5 py-0.5 border border-[#1a2a4a] text-[9px] font-bold uppercase tracking-wider ${SOLAR_CATEGORIES.some(sc => sc.id === p.cat) ? 'bg-red-100 text-[#dc3545]' : 'bg-slate-200 text-black'}`}>{p.cat}</span>
        <span className={`px-1.5 py-0.5 bg-slate-100 border border-slate-300 text-[9px] font-mono tracking-wider truncate max-w-[120px] ${SOLAR_CATEGORIES.some(sc => sc.id === p.cat) ? 'text-[#dc3545]' : 'text-slate-600'}`}>CODE: {p.pn || "—"}</span>
      </div>

      <div>
        <h3 className="font-bold text-sm text-[#1a1a2e] leading-tight">{p.n}</h3>
      </div>

      <div className="border-t border-[#1a2a4a] pt-1.5">
        <p className={`text-[11px] leading-tight line-clamp-2 ${SOLAR_CATEGORIES.some(sc => sc.id === p.cat) ? 'text-[#dc3545]' : 'text-slate-800'}`}>{p.desc}</p>
      </div>

      {p.bullets && (
        <div className="border-t border-[#1a2a4a] pt-1.5">
          <p className={`text-[10px] font-mono line-clamp-1 ${SOLAR_CATEGORIES.some(sc => sc.id === p.cat) ? 'text-[#dc3545]' : 'text-slate-600'}`}>{p.bullets}</p>
        </div>
      )}

      <div className="border-t border-[#1a2a4a] pt-1.5 flex items-start gap-1">
        <span className="text-xs">⚙️</span>
        <p className={`text-[11px] font-serif italic line-clamp-1 ${SOLAR_CATEGORIES.some(sc => sc.id === p.cat) ? 'text-[#dc3545]' : 'text-slate-800'}`}>{p.sp}</p>
      </div>

      <div className="border-t border-[#1a2a4a] pt-1.5 flex justify-between items-center gap-2">
        <span className="price text-sm font-bold font-mono text-[#1a1a2e]">{db.formatNaira(displayPrice || p.price)}</span>
        <div className="flex items-center gap-2">
          {p.assurance && <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider flex items-center gap-1">⭐ {p.assurance}</span>}
          <span className="text-[10px] text-green-600 font-bold uppercase tracking-wider flex items-center gap-1">🟢 {p.stock || "In Stock"}</span>
        </div>
      </div>

      <div className="bg-[#1a2a4a] px-3 py-1.5 mt-0.5 -mx-3">
        <a href="#" className="text-[10px] text-white font-bold hover:underline flex items-center gap-1">👥 See what others think → Visit Website</a>
      </div>

      <div className="pt-0.5">
        <span className="text-[9px] text-slate-500 font-mono flex items-center gap-1">
          📅 Viewed: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
        </span>
      </div>

      <div className="border-t border-[#1a2a4a] pt-2 flex flex-wrap gap-1.5">
        {p.price !== "CALL" && (
          <button onClick={(e) => { e.stopPropagation(); onAdd(p); }} className="flex-1 min-w-[110px] py-1.5 bg-[#1a2a4a] hover:bg-slate-800 text-white text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer">
            🛒 ADD TO ORDER
          </button>
        )}
        <button onClick={(e) => { e.stopPropagation(); onView(p); }} className="flex-1 min-w-[110px] py-1.5 bg-white hover:bg-slate-100 border border-[#1a2a4a] text-black text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer">
          🔍 VIEW DETAILS
        </button>
        {onAskCoop && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onAskCoop(p); }}
            className="w-full py-1.5 border border-[#1a2a4a] text-black text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
            style={{ backgroundColor: "#facc15", color: "#0f172a" }}
          >
            <Building2 className="w-3.5 h-3.5 text-black shrink-0" />
            <span>Ask my cooperative to pay</span>
          </button>
        )}
      </div>
    </div>
  );
};

const compressImageToBase64 = (file: File, maxWidth = 1024, maxHeight = 1024, quality = 0.85): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedBase64 = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedBase64);
        } else {
          resolve(e.target?.result as string);
        }
      };
      img.onerror = () => reject(new Error("Image load error"));
    };
    reader.onerror = (error) => reject(error);
  });
};

const MediaUploadButton = ({ type, label, onUploadSuccess }: { type: "image" | "video", label: string, onUploadSuccess?: (url: string) => void, key?: any }) => {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setStatus("📤 Processing...");

    try {
      if (type === "image") {
        // Step 1: Compress locally to lightweight Base64 instantly
        const compressedBase64 = await compressImageToBase64(file);
        
        // Step 2: Convert to Blob and upload to Supabase Storage
        const blob = await base64ToBlob(compressedBase64);
        const publicUrl = await uploadToSupabaseStorage(blob, file.name);

        setStatus("✅ Image uploaded to Supabase Storage!");
        if (onUploadSuccess) onUploadSuccess(publicUrl);
      } else {
        // Video Uploads: upload directly to Supabase Storage
        const publicUrl = await uploadToSupabaseStorage(file, file.name);
        setStatus("✅ Video uploaded successfully!");
        if (onUploadSuccess) onUploadSuccess(publicUrl);
      }
    } catch (err: any) {
      console.error("General upload error:", err);
      setStatus("❌ Upload failed: " + err.message);
    } finally {
      setUploading(false);
      setTimeout(() => setStatus(null), 3000);
    }
  };

  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="bg-slate-800 hover:bg-slate-700 text-white px-2 py-1.5 rounded text-[8px] sm:text-[9px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer border border-slate-700 transition-colors text-center w-full min-h-[32px]">
        {uploading ? <Loader2 className="w-3 h-3 flex-shrink-0 animate-spin" /> : <Upload className="w-3 h-3 flex-shrink-0" />}
        <span className="truncate">{uploading ? "📤 Processing..." : label}</span>
        <input
          type="file"
          accept={type === "image" ? "image/jpeg,image/png,image/webp" : "video/*"}
          className="hidden"
          onChange={handleUpload}
          disabled={uploading}
          id="file_input"
        />
      </label>
      {status && (
        <p className={`text-[8px] font-mono mt-0.5 text-center px-1 ${status.startsWith("✅") ? "text-emerald-400" : status.startsWith("❌") ? "text-red-400" : "text-amber-400"}`}>
          {status}
        </p>
      )}
    </div>
  );
};

const ProductDetailOverlay = ({ 
  selectedProduct, 
  setSelectedProduct, 
  products, 
  setProducts, 
  solarProducts,
  setSolarProducts,
  getDisplayPrice, 
  addToCart,
  onAskCoop,
  canManage = false,
  WA_SALES,
  referralCode,
}: {
  selectedProduct: Product | SolarProduct | null;
  setSelectedProduct: (p: Product | SolarProduct | null) => void;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  solarProducts?: SolarProduct[];
  setSolarProducts?: React.Dispatch<React.SetStateAction<SolarProduct[]>>;
  getDisplayPrice: (p: Product | SolarProduct) => string;
  addToCart: (p: Product | SolarProduct) => void;
  onAskCoop?: (p: Product | SolarProduct) => void;
  canManage?: boolean;
  WA_SALES: string;
  referralCode?: string;
}) => {
  const [activeView, setActiveView] = useState<"Manual" | "Front" | "Side" | "Back" | "Top">("Manual");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);
  
  const isSolarItem = selectedProduct ? (solarProducts && solarProducts.some(item => item.id === selectedProduct.id)) || SOLAR_CATEGORIES.some(sc => sc.id === selectedProduct.cat) : false;

  // Helper for closing & checking unsaved changes
  const handleClose = () => {
    if (canManage && hasUnsavedChanges) {
      if (window.confirm("You have unsaved changes. Are you sure you want to discard them?")) {
        setSelectedProduct(null);
      }
    } else {
      setSelectedProduct(null);
    }
  };

  // Reset view when product changes — auto-pick first available photo
  useEffect(() => {
    if (selectedProduct?.id) {
      const p = selectedProduct as Product;
      const firstAvailable =
        p.imgFront ? "Front" :
        p.imgManual ? "Manual" :
        p.imgSide ? "Side" :
        p.imgBack ? "Back" :
        p.imgTop ? "Top" : "Manual";
      setActiveView(firstAvailable);
      setHasUnsavedChanges(false);
      setSaveStatus(null);
      setImgLoadFailed(false);
    }
  }, [selectedProduct?.id]);

  // Keyboard shortcuts (Ctrl+S / Cmd+S to save/close, Escape to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedProduct) return;
      
      // Escape key to close
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }

      // Ctrl+S or Cmd+S to save
      if (canManage && (e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (hasUnsavedChanges) {
          handleSaveChanges();
        } else {
          handleClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProduct, hasUnsavedChanges, canManage]);

  if (!selectedProduct) return null;

  const views = ["Manual", "Front", "Side", "Back", "Top"] as const;

  const getImageUrl = (view: typeof activeView) => {
    const p = selectedProduct as Product;
    switch (view) {
      case "Manual": return p.imgManual;
      case "Front": return p.imgFront;
      case "Side": return p.imgSide;
      case "Back": return p.imgBack;
      case "Top": return p.imgTop;
    }
  };

  const handleImageUpdate = async (view: typeof activeView, url: string) => {
    const p = selectedProduct as any;
    let updatedProduct = { ...p };
    
    switch (view) {
      case "Manual": updatedProduct.imgManual = url; break;
      case "Front": updatedProduct.imgFront = url; break;
      case "Side": updatedProduct.imgSide = url; break;
      case "Back": updatedProduct.imgBack = url; break;
      case "Top": updatedProduct.imgTop = url; break;
    }
    
    setSelectedProduct(updatedProduct as any);
    const isSolar = solarProducts && solarProducts.some(item => item.id === updatedProduct.id);
    if (isSolar && setSolarProducts) {
      setSolarProducts(prev => prev.map(item => item.id === updatedProduct.id ? updatedProduct as any : item));
    } else {
      setProducts(prev => prev.map(item => item.id === updatedProduct.id ? updatedProduct as Product : item));
    }
    setActiveView(view);
    
    // Automatically save to Supabase as requested
    setSaveStatus("Saving image...");
    try {
      const docId = String(updatedProduct.id);
      const mapped = {
        row_number: updatedProduct.displayOrder ? Number(updatedProduct.displayOrder) : undefined,
        brand: updatedProduct.brand,
        product_code: updatedProduct.pn,
        category: updatedProduct.cat,
        description_headline: updatedProduct.n,
        extra_details: updatedProduct.desc,
        description_bullets: updatedProduct.bullets,
        technical_specs: updatedProduct.sp,
        price: updatedProduct.price,
        assurance_layer: updatedProduct.assuranceLayer,
        assurance_text: updatedProduct.assuranceText,
        laggard_layer: updatedProduct.laggardLayer,
        laggard_promo_text: updatedProduct.laggardPromoText,
        main_image_url: updatedProduct.imgManual,
        front_image_url: updatedProduct.imgFront,
        side_image_url: updatedProduct.imgSide,
        back_image_url: updatedProduct.imgBack,
        top_image_url: updatedProduct.imgTop,
        video_url: updatedProduct.imgVideo,
        stock_status: updatedProduct.stock,
        staff_notes: updatedProduct.staffNotes,
        search_keywords: updatedProduct.searchKeywords,
        color_variant: updatedProduct.color,
        needs_verification: updatedProduct.needsVerification === "Yes",
        floor_display: updatedProduct.floorDisplay === "Yes",
        show_in_sale_room: !!updatedProduct.promo,
        show_in_seasonal_promo: !!updatedProduct.newp
      };
      const saved = await db.updateProduct(docId, mapped);
      if (saved) {
        updatedProduct.id = String(saved.id);
        updatedProduct.imgManual = saved.main_image_url || updatedProduct.imgManual;
        updatedProduct.imgFront = saved.front_image_url || updatedProduct.imgFront;
        updatedProduct.imgSide = saved.side_image_url || updatedProduct.imgSide;
        updatedProduct.imgBack = saved.back_image_url || updatedProduct.imgBack;
        updatedProduct.imgTop = saved.top_image_url || updatedProduct.imgTop;
        
        setSelectedProduct(updatedProduct as any);
        if (isSolar && setSolarProducts) {
          setSolarProducts(prev => prev.map(item => item.id === selectedProduct.id ? updatedProduct as any : item));
        } else {
          setProducts(prev => prev.map(item => item.id === selectedProduct.id ? updatedProduct as Product : item));
        }
      }
      setSaveStatus("✅ Image saved successfully!");
      setHasUnsavedChanges(false);
      setTimeout(() => setSaveStatus(null), 3000);
    } catch (e: any) {
      console.error("Supabase auto-save error:", e);
      setSaveStatus("❌ Failed to save image.");
    }
  };

  const handleSaveChanges = async () => {
    if (!selectedProduct) return;
    setSaveStatus("Saving...");
    try {
      if (!selectedProduct.id) {
        throw new Error("Cannot save: Product ID is missing.");
      }

      const docId = String(selectedProduct.id);
      const prod = selectedProduct as any;
      const mapped = {
        row_number: prod.displayOrder ? Number(prod.displayOrder) : undefined,
        brand: prod.brand,
        product_code: prod.pn,
        category: prod.cat,
        description_headline: prod.n,
        extra_details: prod.desc,
        description_bullets: prod.bullets,
        technical_specs: prod.sp,
        price: prod.price,
        assurance_layer: prod.assuranceLayer,
        assurance_text: prod.assuranceText,
        laggard_layer: prod.laggardLayer,
        laggard_promo_text: prod.laggardPromoText,
        main_image_url: prod.imgManual,
        front_image_url: prod.imgFront,
        side_image_url: prod.imgSide,
        back_image_url: prod.imgBack,
        top_image_url: prod.imgTop,
        video_url: prod.imgVideo,
        stock_status: prod.stock,
        staff_notes: prod.staffNotes,
        search_keywords: prod.searchKeywords,
        color_variant: prod.color,
        needs_verification: prod.needsVerification === "Yes",
        floor_display: prod.floorDisplay === "Yes",
        show_in_sale_room: !!prod.promo,
        show_in_seasonal_promo: !!prod.newp
      };

      const saved = await db.updateProduct(docId, mapped);
      
      const isSolar = solarProducts && solarProducts.some(item => item.id === selectedProduct.id);
      let updatedProduct = { ...prod };
      if (saved) {
        updatedProduct.id = String(saved.id);
        updatedProduct.imgManual = saved.main_image_url || updatedProduct.imgManual;
        updatedProduct.imgFront = saved.front_image_url || updatedProduct.imgFront;
        updatedProduct.imgSide = saved.side_image_url || updatedProduct.imgSide;
        updatedProduct.imgBack = saved.back_image_url || updatedProduct.imgBack;
        updatedProduct.imgTop = saved.top_image_url || updatedProduct.imgTop;
      }

      if (isSolar && setSolarProducts) {
        setSolarProducts(prev => prev.map(item => item.id === selectedProduct.id ? updatedProduct as any : item));
      } else {
        setProducts(prev => prev.map(item => item.id === selectedProduct.id ? updatedProduct as Product : item));
      }

      setSelectedProduct(updatedProduct);
      setSaveStatus("✅ Changes saved successfully!");
      setHasUnsavedChanges(false);
      
      // Smoothly close after short delay for satisfying confirmation
      setTimeout(() => {
        setSaveStatus(null);
        setSelectedProduct(null);
      }, 1000);
    } catch (e: any) {
      console.error("Supabase save error:", e);
      console.error("Data that failed to save:", selectedProduct);
      setSaveStatus("❌ Failed to save. Please try again.");
    }
  };

  const rawViewUrl = getImageUrl(activeView);
  const availableViews = views.filter((v) => Boolean(getImageUrl(v)));
  const currentImageUrl = canManage
    ? rawViewUrl
    : rawViewUrl ||
      getImageUrl("Front") ||
      getImageUrl("Manual") ||
      getImageUrl("Side") ||
      getImageUrl("Back") ||
      getImageUrl("Top") ||
      getCategoryFallbackImage(selectedProduct.cat || "");
  const formattedDisplayPrice = db.formatNaira(getDisplayPrice(selectedProduct));

  return (
    <AnimatePresence>
      {selectedProduct && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className="fixed inset-0 z-[1050] bg-[#1a2a4a]/60 backdrop-blur-sm flex justify-center items-end"
          onClick={handleClose}
        >
          <div className="w-full max-w-[430px] bg-[var(--dk2)] border-t border-slate-800 rounded-t-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
               onClick={(e) => e.stopPropagation()}>
            
            {/* Drag Handle & Close */}
            <div className="h-8 w-full flex items-center justify-between px-4 border-b border-slate-900 flex-shrink-0 cursor-pointer"
                 onClick={handleClose}>
              <div className="w-6" />
              <div className="w-12 h-1 bg-slate-600 rounded-full" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleClose();
                }}
                className="text-[#374151] hover:text-[#111111] p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-grow flex flex-col gap-3">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest flex-shrink-0">
                <span className="bg-slate-800 text-slate-200 px-2 py-0.5 rounded flex items-center gap-1 border border-slate-700">
                  <span className="opacity-60 text-[8px]">No.</span> {(selectedProduct as any).displayOrder || products.indexOf(selectedProduct as Product) + 1}
                </span>
                <div className="flex gap-1.5">
                  {(canManage ? views : availableViews).map((view) => (
                    <button
                      type="button"
                      key={view}
                      onClick={() => {
                        setImgLoadFailed(false);
                        setActiveView(view);
                      }}
                      className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase cursor-pointer transition-colors ${
                        activeView === view
                          ? "bg-amber-400 text-black"
                          : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Photo Gallery at top (flex-shrink-0 so it is always visible) */}
              <div className="w-full h-[200px] bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-center text-slate-500 overflow-hidden relative flex-shrink-0">
                {currentImageUrl && !imgLoadFailed ? (
                  <img 
                    src={currentImageUrl} 
                    alt={`${selectedProduct.n} ${activeView}`} 
                    className="w-full h-full object-contain drop-shadow-sm hover:scale-105 transition-transform duration-300 bg-white"
                    referrerPolicy="no-referrer"
                    onError={() => setImgLoadFailed(true)}
                  />
                ) : (
                  <div className="text-slate-400 opacity-80 flex flex-col items-center justify-center gap-1.5 p-4 text-center">
                    {selectedProduct.cat === "laptops" ? (
                      <Laptop className="w-10 h-10 text-slate-400" />
                    ) : selectedProduct.cat === "printers" ? (
                      <Printer className="w-10 h-10 text-slate-400" />
                    ) : (
                      <Box className="w-10 h-10 text-slate-400" />
                    )}
                    <span className="text-[9px] font-black tracking-wider uppercase text-[#374151] mt-1">
                      {canManage ? `No ${activeView} Photo Uploaded` : "No Photo Available"}
                    </span>
                  </div>
                )}
              </div>

              {/* Staff/Manager/Master-only photo uploads & Save/Done controls BELOW photo */}
              {canManage && (
                <>
                  <div className="grid grid-cols-5 gap-1 mt-1 flex-shrink-0">
                    {views.map(view => (
                      <MediaUploadButton 
                        key={view}
                        type="image" 
                        label={`Upload ${view}`} 
                        onUploadSuccess={(url) => handleImageUpdate(view, url)}
                      />
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 bg-slate-900 p-3 rounded-xl border border-slate-700 flex-shrink-0">
                    <div className="flex gap-2">
                      <button 
                        onClick={hasUnsavedChanges ? handleSaveChanges : handleClose}
                        disabled={saveStatus === "Saving..." || saveStatus === "Saving image..."}
                        className={`flex-1 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg transition-colors text-white cursor-pointer ${
                          saveStatus === "Saving..." || saveStatus === "Saving image..."
                            ? "bg-slate-700 cursor-wait text-slate-300"
                            : hasUnsavedChanges
                            ? "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 shadow-[0_0_10px_rgba(16,185,129,0.3)]"
                            : "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 shadow-[0_0_10px_rgba(99,102,241,0.3)]"
                        }`}
                      >
                        {saveStatus === "Saving..." || saveStatus === "Saving image..." ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Saving...
                          </>
                        ) : hasUnsavedChanges ? (
                          <>
                            💾 SAVE CHANGES
                          </>
                        ) : (
                          <>
                            ✅ DONE & CLOSE
                          </>
                        )}
                      </button>
                      <button 
                        onClick={handleClose}
                        className="py-2 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {hasUnsavedChanges ? "❌ DISCARD" : "❌ CLOSE"}
                      </button>
                    </div>
                    {saveStatus && (
                      <p className={`text-[10px] font-mono text-center animate-pulse ${saveStatus.includes("✅") ? "text-emerald-400 font-bold" : saveStatus.includes("❌") ? "text-red-400 font-bold" : "text-amber-400"}`}>
                        {saveStatus}
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* Title, Price & Specs */}
              {canManage ? (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <input 
                      type="text" 
                      value={selectedProduct.n || ""} 
                      onChange={(e) => {
                        setSelectedProduct({ ...selectedProduct, n: e.target.value } as any);
                        setHasUnsavedChanges(true);
                        setSaveStatus(null);
                      }}
                      placeholder="Product Name"
                      className="font-black text-base text-[#111111] bg-transparent border-b border-transparent focus:border-slate-700 hover:border-slate-800 focus:outline-none w-full transition-colors pb-1" 
                    />
                    <input 
                      type="text"
                      value={selectedProduct.price || ""}
                      onChange={(e) => {
                        setSelectedProduct({ ...selectedProduct, price: e.target.value } as any);
                        setHasUnsavedChanges(true);
                        setSaveStatus(null);
                      }}
                      placeholder="Price"
                      className="text-sm font-mono font-bold text-[#071B3A] flex-shrink-0 bg-transparent border-b border-transparent focus:border-slate-700 hover:border-slate-800 focus:outline-none w-28 text-right transition-colors pb-1"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#374151] font-mono">CODE:</span>
                    <input 
                      type="text"
                      value={(selectedProduct as any).pn || ""}
                      onChange={(e) => {
                        setSelectedProduct({ ...selectedProduct, pn: e.target.value } as any);
                        setHasUnsavedChanges(true);
                        setSaveStatus(null);
                      }}
                      placeholder="Product Code"
                      className={`text-[10px] font-mono bg-transparent border-b border-transparent focus:border-slate-700 hover:border-slate-800 focus:outline-none w-full transition-colors ${isSolarItem ? 'text-[#dc3545]' : 'text-[#374151]'}`}
                    />
                  </div>
                  <input 
                    type="text"
                    value={selectedProduct.sp || ""}
                    onChange={(e) => {
                      setSelectedProduct({ ...selectedProduct, sp: e.target.value } as any);
                      setHasUnsavedChanges(true);
                      setSaveStatus(null);
                    }}
                    placeholder="Specs"
                    className={`text-xs leading-relaxed font-mono bg-transparent border-b border-transparent focus:border-slate-700 hover:border-slate-800 focus:outline-none w-full transition-colors mt-1 pb-1 ${isSolarItem ? 'text-[#dc3545]' : 'text-[#111111]'}`}
                  />
                  <div className="border-t border-slate-200 pt-3 mt-1">
                    <textarea 
                      value={selectedProduct.desc || ""}
                      onChange={(e) => {
                        setSelectedProduct({ ...selectedProduct, desc: e.target.value } as any);
                        setHasUnsavedChanges(true);
                        setSaveStatus(null);
                      }}
                      placeholder="Description..."
                      className={`text-xs leading-relaxed bg-transparent border border-transparent focus:border-slate-700 hover:border-slate-800 focus:outline-none w-full resize-none min-h-[60px] transition-colors p-1 rounded ${isSolarItem ? 'text-[#dc3545]' : 'text-[#111111]'}`}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="font-black text-base text-[#111111] leading-snug">
                      {selectedProduct.n}
                    </h3>
                    <span className="text-base font-mono font-bold text-[#071B3A] flex-shrink-0">
                      {formattedDisplayPrice}
                    </span>
                  </div>
                  {(selectedProduct as any).pn && (
                    <span className="text-[10px] font-mono text-[#374151]">
                      CODE: {(selectedProduct as any).pn}
                    </span>
                  )}
                  {selectedProduct.sp && (
                    <p className={`text-xs leading-relaxed font-mono ${isSolarItem ? 'text-[#dc3545]' : 'text-[#111111]'}`}>
                      {selectedProduct.sp}
                    </p>
                  )}
                  {selectedProduct.desc && (
                    <p className={`text-xs leading-relaxed border-t border-slate-200 pt-2.5 ${isSolarItem ? 'text-[#dc3545]' : 'text-[#111111]'}`}>
                      {selectedProduct.desc}
                    </p>
                  )}
                </div>
              )}

              <div className="border-t border-slate-200 pt-2">
                <span className="text-[10px] text-[#374151] font-mono flex items-center gap-1">
                  📅 Viewed: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 mt-auto">
                <button
                  onClick={() => {
                    const cleanRef = (referralCode || "").trim().toUpperCase();
                    const text = cleanRef
                      ? `Hello HiTech Distributors, I am interested in ${selectedProduct.n}, ${formattedDisplayPrice}. Referral code: ${cleanRef}`
                      : `Hello HiTech Distributors, I am interested in ${selectedProduct.n}, ${formattedDisplayPrice}.`;
                    if (cleanRef) {
                      db.logTenantInterest({
                        referralCode: cleanRef,
                        productId: selectedProduct.id,
                        productName: selectedProduct.n,
                        action: "whatsapp",
                      });
                    }
                    window.open(`https://wa.me/${WA_SALES}?text=${encodeURIComponent(text)}`, "_blank");
                  }}
                  className="flex-1 min-w-[120px] py-3 bg-[#25D366] hover:bg-[#1da851] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </button>
                {selectedProduct.price !== "CALL" && (
                  <button
                    onClick={() => { addToCart(selectedProduct as Product); setSelectedProduct(null); }}
                    className="flex-1 min-w-[120px] py-3 bg-[var(--bl)] hover:bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add to Order
                  </button>
                )}
                {onAskCoop && (
                  <button
                    type="button"
                    onClick={() => onAskCoop(selectedProduct)}
                    className="w-full py-3 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg cursor-pointer border border-[#1a2a4a] hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: "#facc15", color: "#0f172a" }}
                  >
                    <Building2 className="w-4 h-4 text-black shrink-0" />
                    <span>Ask my cooperative to pay</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const MOCKUP_GALLERY_IMAGES = [
  {
    category: "Laptops",
    title: "HP Laptop Models",
    description: "HP 250, HP 240, HP Pavilion, HP Envy (front, side, back, top views)",
    img: "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Desktops",
    title: "HP Desktops",
    description: "HP All-in-One, HP ProDesk (front, side, back views)",
    img: "https://images.unsplash.com/photo-1593640495253-23196b27a87f?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Printers",
    title: "HP Printers",
    description: "HP LaserJet, HP Smart Tank, HP DeskJet (front, side views; size reference)",
    img: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Monitors",
    title: "HP Monitors",
    description: "HP monitors (front and side views)",
    img: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Solar",
    title: "Solar Solutions",
    description: "Solar panels, inverters, batteries, charge controllers (full product view, installation reference)",
    img: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "UPS/Inverters",
    title: "Power Backup",
    description: "Bluegate, Evergood (front view, size reference)",
    img: "https://images.unsplash.com/photo-1585246231149-bc91a43a0889?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "CCTV",
    title: "Surveillance",
    description: "Cameras, DVRs, cables (front and side views)",
    img: "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Cameras",
    title: "Digital Cameras",
    description: "Digital cameras, webcams (front, side, and lens views)",
    img: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Accessories",
    title: "Tech Accessories",
    description: "Flash drives, cables, adapters (close-up, size reference)",
    img: "https://images.unsplash.com/photo-1621259182978-fbf93132d53d?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Inks/Toners",
    title: "Inks & Toners",
    description: "HP ink cartridges, toners (packaging, label view)",
    img: "https://images.unsplash.com/photo-1587614295999-6c1c13675117?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Phones",
    title: "Mobile Phones",
    description: "Various mobile phones (front and side views)",
    img: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Tablets",
    title: "Tablets",
    description: "Various tablets (front and side views)",
    img: "https://images.unsplash.com/photo-1544228428-c9fc2c4b8b6a?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Networking",
    title: "Networking Gear",
    description: "Routers, switches, cables, access points (front and port views)",
    img: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
  },
  {
    category: "Repairs/Services",
    title: "Professional Repairs",
    description: "People servicing computers, cameras, printers (professional repair/workshop images)",
    img: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=800&q=80",
  }
];

export default function App() {
  // App navigation state
  const [inStore, setInStore] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [currentRoom, _setCurrentRoom] = useState("showroom");
  const [roomHistory, setRoomHistory] = useState<string[]>([]);

  const setCurrentRoom = (newRoom: string) => {
    if (newRoom !== currentRoom) {
      setRoomHistory(prev => [...prev, currentRoom]);
      _setCurrentRoom(newRoom);
    }
  };

  const handleBack = () => {
    // Priority order for closing overlays/modals before navigating back
    if (activeAllyModal) {
      setActiveAllyModal(null);
      return;
    }
    if (activeTenantSpace) {
      setActiveTenantSpace(null);
      return;
    }
    if (showAllyDirectory) {
      setShowAllyDirectory(false);
      return;
    }
    if (showTenantDirectory) {
      setShowTenantDirectory(false);
      return;
    }
    if (selectedProduct) {
      setSelectedProduct(null);
      return;
    }
    if (compareSelectMode) {
      setCompareSelectMode(null);
      return;
    }
    if (showComparison) {
      setShowComparison(false);
      return;
    }
    
    // Normal back navigation
    if (roomHistory.length > 0) {
      const prevRoom = roomHistory[roomHistory.length - 1];
      setRoomHistory(prev => prev.slice(0, -1));
      _setCurrentRoom(prevRoom);
    } else {
      // If customer entered through a specific tenant storefront, return them directly to it
      if (enteredTenant && !activeTenantSpace) {
        setActiveTenantSpace(enteredTenant);
        return;
      }
      setInStore(false);
    }
  };

  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | SolarProduct | null>(null);
  
  // Compare Room State
  const [compareProduct1, setCompareProduct1] = useState<Product | SolarProduct | null>(null);
  const [compareProduct2, setCompareProduct2] = useState<Product | SolarProduct | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [compareSelectMode, setCompareSelectMode] = useState<1 | 2 | null>(null);
  const [compareSearch1, setCompareSearch1] = useState("");
  const [compareSearch2, setCompareSearch2] = useState("");

  // Unified Staff / Manager / Master session (no PIN ever stored)
  const [hitechSession, setHitechSession] = useState<db.HiTechSession | null>(() => db.getHiTechSession());
  const [showQuestionLog, setShowQuestionLog] = useState(false);
  const [showStaffCoopRequests, setShowStaffCoopRequests] = useState(false);

  // Pay with my Cooperative UI state (no PINs or requests stored in localStorage/sessionStorage)
  const [publicInviteCode, setPublicInviteCode] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const match = window.location.pathname.match(/^\/invite\/([^/?#]+)/i);
    return match ? decodeURIComponent(match[1]) : null;
  });
  const [coopRequestTarget, setCoopRequestTarget] = useState<{
    id: string;
    name: string;
    displayPrice: string;
  } | null>(null);
  const [showCheckMyInvite, setShowCheckMyInvite] = useState(false);
  const [showCoopMyRequest, setShowCoopMyRequest] = useState(false);
  const [coopMyRequestPrefill, setCoopMyRequestPrefill] = useState("");
  const [showCoopDesk, setShowCoopDesk] = useState(false);

  const handleOpenCoopRequest = (prod: Product | SolarProduct) => {
    const activeRef = (enteredTenant?.referral_code || invoiceTenantCode || "").trim().toUpperCase();
    if (activeRef) {
      db.logTenantInterest({
        referralCode: activeRef,
        productId: (prod as any).id || (prod as any).pn || prod.n,
        productName: prod.n,
        action: "cooperative",
      });
    }
    setCoopRequestTarget({
      id: String((prod as any).id || (prod as any).pn || prod.n),
      name: prod.n,
      displayPrice: getDisplayPrice(prod),
    });
  };

  const handleViewProduct = (prod: Product | SolarProduct) => {
    setSelectedProduct(prod);
    const activeRef = (enteredTenant?.referral_code || invoiceTenantCode || "").trim().toUpperCase();
    if (activeRef) {
      db.logTenantInterest({
        referralCode: activeRef,
        productId: (prod as any).id || (prod as any).pn || prod.n,
        productName: prod.n,
        action: "view_product",
      });
    }
  };

  useEffect(() => {
    if (currentRoom !== "staff" && showStaffCoopRequests) {
      setShowStaffCoopRequests(false);
    }
  }, [currentRoom, showStaffCoopRequests]);

  const updateHiTechSession = (next: db.HiTechSession | null) => {
    db.setHiTechSession(next);
    setHitechSession(next);
    if (!next) {
      setShowQuestionLog(false);
      setShowStaffCoopRequests(false);
    }
  };
  const staffIsLoggedIn = Boolean(
    hitechSession && ["staff", "manager", "master"].includes((hitechSession.role || "").toLowerCase())
  );
  const managerIsLoggedIn = Boolean(
    hitechSession && ["manager", "master"].includes((hitechSession.role || "").toLowerCase())
  );

  // Manager Hub State
  const [partnerAds, setPartnerAds] = useState<Record<string, boolean>>({
    hp: true,
    dell: true,
    lenovo: true,
    apc: true,
    felicity: true
  });
  const [activeArticle, setActiveArticle] = useState<EditorialArticle | null>(null);
  const [activeLegalPage, setActiveLegalPage] = useState<LegalPageId | null>(null);
  const [shopSearchQuery, setShopSearchQuery] = useState("");
  const [managerLoginCode, setManagerLoginCode] = useState("");
  const [managerLoginPin, setManagerLoginPin] = useState("");
  const [managerError, setManagerError] = useState("");
  const [managerIsLocked, setManagerIsLocked] = useState(false);
  const [managerLockedUntil, setManagerLockedUntil] = useState<string | null>(null);
  const [managerLoginLoading, setManagerLoginLoading] = useState(false);
  const managerLockRemaining = useLockoutRemainingSeconds(managerLockedUntil, () => {
    setManagerLockedUntil(null);
    setManagerIsLocked(false);
  });
  const [showChangeMyPinModal, setShowChangeMyPinModal] = useState(false);
  const [activeManagerTab, setActiveManagerTab] = useState<"menu" | "ally" | "tenant" | "people" | "cooperatives" | "manage-staff" | "sheets" | "store-settings" | "question-log">("menu");

  const [hubAllies, setHubAllies] = useState<HubAlly[]>([]);
  const [hubTenants, setHubTenants] = useState<HubTenant[]>([]);
  const [activeTenantSpace, setActiveTenantSpace] = useState<HubTenant | null>(null);
  const [hitechContactWhatsapp, setHitechContactWhatsapp] = useState<string>(db.HITECH_CONTACT_FALLBACK_WHATSAPP);
  const [hitechContactNotice, setHitechContactNotice] = useState<string | null>(null);
  const [storefrontEnquiryWhatsapp, setStorefrontEnquiryWhatsapp] = useState<string>(db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP);
  const [storefrontEnquiryLoaded, setStorefrontEnquiryLoaded] = useState<boolean>(false);
  const [storefrontEnquiryNotice, setStorefrontEnquiryNotice] = useState<string | null>(null);
  const [activeAllyModal, setActiveAllyModal] = useState<HubAlly | null>(null);
  const [showAllyDirectory, setShowAllyDirectory] = useState(false);
  const [showTenantDirectory, setShowTenantDirectory] = useState(false);
  const [tenantEntryCode, setTenantEntryCode] = useState("");
  // Confirmation screen state
  const [pendingTenantConfirmation, setPendingTenantConfirmation] = useState<{ tenant: HubTenant; source: 'referral' | 'discovery' } | null>(null);
  const [pendingShowroomConfirm, setPendingShowroomConfirm] = useState<HubTenant | null>(null);
  const [tenantLookupOverlay, setTenantLookupOverlay] = useState<{ active: boolean; tenantName: string | null }>({ active: false, tenantName: null });
  const [tenantLookupError, setTenantLookupError] = useState<string>("");
  const [invoiceTenantCode, setInvoiceTenantCode] = useState("");
  const [currentTenantProducts, setCurrentTenantProducts] = useState<HubTenantProduct[]>([]);
  const [loadingTenantProducts, setLoadingTenantProducts] = useState(false);
  const [tenantCommissions, setTenantCommissions] = useState<HubTenantCommission[]>([]);
  const [selectedTenantForProducts, setSelectedTenantForProducts] = useState<HubTenant | null>(null);
  const [tenantProductsList, setTenantProductsList] = useState<HubTenantProduct[]>([]);
  const [addingProductToTenant, setAddingProductToTenant] = useState(false);
  const [copiedTenantCode, setCopiedTenantCode] = useState(false);
  // Manager Hub forms
  const [addingAlly, setAddingAlly] = useState(false);
  const [addingTenant, setAddingTenant] = useState(false);
  const [tenantCodeError, setTenantCodeError] = useState("");
  const [showTenantSelfService, setShowTenantSelfService] = useState(false);
  const [tenantSelfServiceInitialTenant, setTenantSelfServiceInitialTenant] = useState<HubTenant | null>(null);
  const [tenantSelfServiceTab, setTenantSelfServiceTab] = useState<"gallery" | "products" | "orders" | "earnings" | "settings">("gallery");
  const [managerPhotoTenant, setManagerPhotoTenant] = useState<HubTenant | null>(null);
  const [tenantProductLightbox, setTenantProductLightbox] = useState<{ product: HubTenantProduct; photos: string[]; index: number } | null>(null);
  const [activeProductPhotoIndex, setActiveProductPhotoIndex] = useState<Record<string, number>>({});
  const [activeTenantCategoryFilter, setActiveTenantCategoryFilter] = useState<string>("All");
  const [mgrEditingProduct, setMgrEditingProduct] = useState<HubTenantProduct | null>(null);
  const [mgrProdName, setMgrProdName] = useState("");
  const [mgrProdPrice, setMgrProdPrice] = useState("");
  const [mgrProdCategory, setMgrProdCategory] = useState("");
  const [mgrProdDesc, setMgrProdDesc] = useState("");
  const [mgrProdPhotos, setMgrProdPhotos] = useState<string[]>([]);
  const [mgrProdPhotoUrlInput, setMgrProdPhotoUrlInput] = useState("");
  const [mgrProdUploading, setMgrProdUploading] = useState(false);
  const [mgrProdError, setMgrProdError] = useState("");
  const [mgrNewTenantPin, setMgrNewTenantPin] = useState("");
  const [mgrTenantFormError, setMgrTenantFormError] = useState("");
  const [authenticatedMerchantSession, setAuthenticatedMerchantSession] = useState<HubTenant | null>(null);
  const [tenantUrlNotice, setTenantUrlNotice] = useState<string>("");
  const [copiedMainShowroomLink, setCopiedMainShowroomLink] = useState(false);
  const [copiedStorefrontLink, setCopiedStorefrontLink] = useState(false);

  // Customer Product Order Modal state
  const [orderingProduct, setOrderingProduct] = useState<{
    product: HubTenantProduct;
    tenant: HubTenant;
  } | null>(null);
  const [orderQty, setOrderQty] = useState<string>("1");
  const [orderCustomerName, setOrderCustomerName] = useState("");
  const [orderCustomerPhone, setOrderCustomerPhone] = useState("");
  const [orderIsDelivery, setOrderIsDelivery] = useState(false);
  const [orderDeliveryAddress, setOrderDeliveryAddress] = useState("");
  const [orderCustomerNotes, setOrderCustomerNotes] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderSuccessNotice, setOrderSuccessNotice] = useState<string | null>(null);
  const [placedOrderReference, setPlacedOrderReference] = useState<string | null>(null);
  const [masterEditingPinTenant, setMasterEditingPinTenant] = useState<HubTenant | null>(null);
  const [tenantPinFirst, setTenantPinFirst] = useState("");
  const [tenantPinConfirm, setTenantPinConfirm] = useState("");
  const [tenantPinModalError, setTenantPinModalError] = useState("");
  const [pendingManagerTenantPinSet, setPendingManagerTenantPinSet] = useState<{ referralCode: string; tenantName: string; newPin: string } | null>(null);
  const [tenantPinNotice, setTenantPinNotice] = useState<{ ok: boolean; message: string } | null>(null);

  // Customer visit referral code: strictly IN MEMORY ONLY (cleared when tab closes; never loaded from device storage)
  const [enteredTenant, setEnteredTenant] = useState<HubTenant | null>(null);

  const rememberEnteredTenant = (tenant: HubTenant) => {
    setEnteredTenant(tenant);
    setInvoiceTenantCode(tenant.referral_code || "");
  };

  // Clear any legacy saved "last tenant" keys on mount, and sync only authenticated merchant owner session
  useEffect(() => {
    try {
      sessionStorage.removeItem("hitech_entered_tenant");
      sessionStorage.removeItem("hitech_entered_tenant_id");
      sessionStorage.removeItem("hitech_entered_tenant_code");
      sessionStorage.removeItem("hitech_entered_tenant_name");
    } catch (e) {}
  }, []);

  useEffect(() => {
    try {
      const savedMerchantId = sessionStorage.getItem("hitech_auth_merchant_id");
      if (savedMerchantId && hubTenants.length > 0) {
        const found = hubTenants.find(t => t.id === savedMerchantId);
        if (found) {
          setAuthenticatedMerchantSession(found);
        }
      }
    } catch (e) {}
  }, [hubTenants]);

  // FAST SINGLE-TENANT OPEN: Read ?tenant= (or legacy ?ref=) immediately on mount
  // and fetch ONLY that one row straight from Supabase — never waits for full catalogue.
  // Only reports "not recognized" when the DB answers cleanly with no row;
  // on any network/Supabase error, falls back to the full tenant loader.
  const openTenantByCodeFast = async (
    rawCode: string,
    source: 'referral' | 'discovery' = 'referral'
  ): Promise<'found' | 'not_found' | 'error'> => {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) return 'not_found';
    setTenantLookupError("");
    setTenantLookupOverlay({ active: true, tenantName: null });

    const activateTenant = (matched: HubTenant) => {
      setTenantLookupOverlay({ active: true, tenantName: matched.tenant_name });
      rememberEnteredTenant(matched);
      setActiveTenantSpace(matched);
      setPendingTenantConfirmation(null);
      setShowTenantDirectory(false);
      setInStore(true);
      logTenantTraffic(matched.id, matched.referral_code, source).catch(() => {});
      setTenantLookupOverlay({ active: false, tenantName: null });
    };

    try {
      const result = await db.fetchHubTenantByCode(cleanCode);

      if (result.status === "found") {
        activateTenant(result.tenant);
        return 'found';
      }

      if (result.status === "not_found") {
        setTenantLookupOverlay({ active: false, tenantName: null });
        return 'not_found';
      }

      // Request failed (network or Supabase error) — fall back to full tenant loader
      try {
        const allTenants = await db.fetchHubTenants();
        const fallbackMatch = findMatchingTenant(allTenants, cleanCode);
        if (fallbackMatch) {
          activateTenant(fallbackMatch);
          return 'found';
        }
      } catch (fallbackErr: any) {
        console.error("[openTenantByCodeFast] Fallback fetchHubTenants failed:", {
          message: fallbackErr?.message,
          code: fallbackErr?.code,
          details: fallbackErr?.details,
        });
      }

      setTenantLookupOverlay({ active: false, tenantName: null });
      return 'error';
    } catch (e: any) {
      console.error("[openTenantByCodeFast] Unexpected error:", {
        message: e?.message,
        code: e?.code,
        details: e?.details,
      });
      setTenantLookupOverlay({ active: false, tenantName: null });
      return 'error';
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tenantParam = urlParams.get('tenant');
    const refCode = urlParams.get('ref');
    const initialCode = (tenantParam || refCode || "").trim().toUpperCase();
    if (!initialCode) return;

    let cancelled = false;
    (async () => {
      setTenantLookupOverlay({ active: true, tenantName: null });

      const activateTenant = (matched: HubTenant) => {
        if (cancelled) return;
        setTenantLookupOverlay({ active: true, tenantName: matched.tenant_name });
        rememberEnteredTenant(matched);
        setActiveTenantSpace(matched);
        setPendingTenantConfirmation(null);
        setShowTenantDirectory(false);
        setInStore(true);
        logTenantTraffic(matched.id, matched.referral_code, 'referral').catch(() => {});
      };

      try {
        const result = await db.fetchHubTenantByCode(initialCode);
        if (cancelled) return;

        if (result.status === "found") {
          activateTenant(result.tenant);
        } else if (result.status === "not_found") {
          if (tenantParam) {
            setTenantUrlNotice(`Tenant code "${initialCode}" was not recognized. Welcome to HiTech Distributors main showroom.`);
            setTimeout(() => setTenantUrlNotice(""), 7000);
          }
        } else {
          // Request failed — fall back to full tenant loader before showing connection error
          let fallbackMatch: HubTenant | undefined;
          try {
            const allTenants = await db.fetchHubTenants();
            if (cancelled) return;
            fallbackMatch = findMatchingTenant(allTenants, initialCode);
          } catch (fallbackErr: any) {
            console.error("[TenantURL] Fallback fetchHubTenants failed:", {
              message: fallbackErr?.message,
              code: fallbackErr?.code,
              details: fallbackErr?.details,
            });
          }
          if (cancelled) return;
          if (fallbackMatch) {
            activateTenant(fallbackMatch);
          } else if (tenantParam) {
            setTenantUrlNotice("Could not open the storefront. Check your connection and try again.");
            setTimeout(() => setTenantUrlNotice(""), 7000);
          }
        }
      } catch (e: any) {
        console.error("[TenantURL] Unexpected error:", {
          message: e?.message,
          code: e?.code,
          details: e?.details,
        });
        if (!cancelled && tenantParam) {
          setTenantUrlNotice("Could not open the storefront. Check your connection and try again.");
          setTimeout(() => setTenantUrlNotice(""), 7000);
        }
      } finally {
        if (!cancelled) {
          setTenantLookupOverlay({ active: false, tenantName: null });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState<number | null>(null);
  const [rcpPromoCode, setRcpPromoCode] = useState("");
  const [rcpCommissionLogged, setRcpCommissionLogged] = useState<string | null>(null);

  // Meta Pixel tracking effect for active tenant space
  useEffect(() => {
    if (activeTenantSpace?.pixel_id) {
      const pid = activeTenantSpace.pixel_id.trim();
      if (pid && typeof window !== "undefined") {
        try {
          (window as any)._fbq = (window as any)._fbq || [];
          const fbq = function() {
            ((window as any)._fbq).push(arguments);
          };
          (window as any).fbq = (window as any).fbq || fbq;
          (window as any).fbq('init', pid);
          (window as any).fbq('track', 'PageView');
          (window as any).fbq('track', 'ViewContent', {
            content_name: activeTenantSpace.tenant_name,
            content_category: activeTenantSpace.category
          });
        } catch (e) {
          console.warn("Meta Pixel tracking notice:", e);
        }
      }
    }
  }, [activeTenantSpace]);

  // Lock background body scroll whenever tenant space or modal is open to ensure internal scrolling works 100%
  useEffect(() => {
    if (activeTenantSpace || showTenantDirectory || pendingTenantConfirmation || pendingShowroomConfirm || showAllyDirectory || activeAllyModal || showTenantSelfService || showQuestionLog || coopRequestTarget !== null || showCheckMyInvite || showCoopMyRequest || showCoopDesk || lightboxPhotoIndex !== null || tenantProductLightbox !== null || orderingProduct !== null || masterEditingPinTenant !== null) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [activeTenantSpace, showTenantDirectory, pendingTenantConfirmation, pendingShowroomConfirm, showAllyDirectory, activeAllyModal, showTenantSelfService, showQuestionLog, coopRequestTarget, showCheckMyInvite, showCoopMyRequest, showCoopDesk, lightboxPhotoIndex, tenantProductLightbox, orderingProduct, masterEditingPinTenant]);

  const [staffDirectory, setStaffDirectory] = useState([
    { id: "HTD-001", name: "Alice K.", role: "Sales Rep" },
    { id: "HTD-002", name: "Mark T.", role: "Technical Support" },
    { id: "HTD-003", name: "Sarah L.", role: "Manager" }
  ]);

  // Weekly Performance State
  const [performanceLogs, setPerformanceLogs] = useState<any[]>([
    {
      id: "log-1",
      staffName: "Alice K.",
      date: new Date().toISOString().split('T')[0],
      baseTaskCount: 10,
      eduLink: "https://tiktok.com/@hitech/123",
      eduViews: "1.2k",
      entLink: "https://ig.com/p/456",
      entViews: "800",
      conversionNote: "Customer bought an HP Envy from my video",
      approved: false
    }
  ]);
  const [perfForm, setPerfForm] = useState({
    staffName: "",
    baseTaskCount: 0,
    eduLink: "",
    eduViews: "",
    entLink: "",
    entViews: "",
    conversionNote: ""
  });

  const defaultPresets = {
    hitech_preset_1: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80",
    hitech_preset_2: "https://images.unsplash.com/photo-1468495244123-6c6c332eeece?auto=format&fit=crop&w=600&q=80",
    hitech_preset_3: "https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=600&q=80"
  };

  const [presets, setPresets] = useState<{ [key: string]: string }>(() => {
    const local = localStorage.getItem("ht_storefront_presets");
    if (local) {
      try { return JSON.parse(local); } catch (e) {}
    }
    return defaultPresets;
  });

  const defaultTheme = { primary: "#3b82f6", bg: "#f8fafc", accent: "#0284c7" };
  const [theme, setTheme] = useState<{ primary: string, bg: string, accent: string }>(() => {
    const local = localStorage.getItem("ht_theme");
    if (local) {
      try { return JSON.parse(local); } catch (e) {}
    }
    return defaultTheme;
  });

  const [storefrontImage, setStorefrontImage] = useState<string>(() => {
    const local = localStorage.getItem("ht_storefront_image");
    if (local) {
      return local;
    }
    return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80";
  });

  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoUploadStatus, setLogoUploadStatus] = useState("");

  const [bulkPhotos, setBulkPhotos] = useState<File[]>([]);
  const [currentBulkIndex, setCurrentBulkIndex] = useState(0);
  const [bulkTagSearchTerm, setBulkTagSearchTerm] = useState("");
  const [isBulkUploading, setIsBulkUploading] = useState(false);
  const [bulkStatusMsg, setBulkStatusMsg] = useState("");
  const [bulkCompletedCount, setBulkCompletedCount] = useState(0);

  const handleLogoPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingLogo(true);
    setLogoUploadStatus("📤 Processing logo...");

    try {
      const compressedBase64 = await compressImageToBase64(file, 512, 512, 0.9);
      const blob = await base64ToBlob(compressedBase64);
      const publicUrl = await uploadToSupabaseStorage(blob, file.name);

      await db.saveCompanyLogo(publicUrl);
      window.dispatchEvent(new Event("ht_logo_updated"));
      setLogoUploadStatus("✅ Logo saved!");
    } catch (err: any) {
      console.error("Logo upload failed:", err);
      setLogoUploadStatus("❌ Failed: " + err.message);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handlePresetUpload = (presetId: string) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadStatus(`📤 Processing image for ${presetId}...`);

    try {
      const compressedBase64 = await compressImageToBase64(file);
      const blob = await base64ToBlob(compressedBase64);
      const publicUrl = await uploadToSupabaseStorage(blob, file.name);

      await db.saveStorefrontPreset(presetId, publicUrl);
      
      const newPresets = { ...presets, [presetId]: publicUrl };
      setPresets(newPresets);
      localStorage.setItem("ht_storefront_presets", JSON.stringify(newPresets));

      // If this preset was the active banner, update the active banner too
      if (storefrontImage === presets[presetId]) {
        setStorefrontImage(publicUrl);
        localStorage.setItem("ht_storefront_image", publicUrl);
        await db.saveStorefrontBanner(publicUrl);
      }

      setUploadStatus(`✅ Saved! Replaced image for ${presetId}.`);
    } catch (err: any) {
      console.error("Preset upload failed:", err);
      setUploadStatus("❌ Failed to process preset image: " + err.message);
    } finally {
      setIsUploading(false);
    }
  };

  const [productOverrides, setProductOverrides] = useState<Record<string, Partial<Product>>>({});

  // Dynamic Product lists with Preset application
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [solarProducts, setSolarProducts] = useState<SolarProduct[]>(initialSolarProducts);
  const [allDbProducts, setAllDbProducts] = useState<Product[]>([]);
  type PresetType = "DEFAULT" | "NEW ARRIVALS" | "PROMO HIGH" | "SEASONAL DEALS" | "WORKBOOK DISPLAY" | "LAST IMPORTED SHEET";
  const ALL_PRESETS: PresetType[] = [
    "DEFAULT",
    "NEW ARRIVALS",
    "PROMO HIGH",
    "SEASONAL DEALS",
    "WORKBOOK DISPLAY",
    "LAST IMPORTED SHEET",
  ];
  const DEFAULT_STORE_ACTIVE_PRESETS: PresetType[] = ["NEW ARRIVALS", "DEFAULT"];

  const parseActivePresetsCsv = (raw: string | null | undefined): PresetType[] => {
    if (!raw || !raw.trim()) return [...DEFAULT_STORE_ACTIVE_PRESETS];
    const validSet = new Set<string>(ALL_PRESETS);
    const seen = new Set<string>();
    const parsed: PresetType[] = [];
    raw
      .split(",")
      .map(s => s.trim().toUpperCase())
      .forEach(token => {
        if (validSet.has(token) && !seen.has(token)) {
          seen.add(token);
          parsed.push(token as PresetType);
        }
      });
    return parsed.length > 0 ? parsed : [...DEFAULT_STORE_ACTIVE_PRESETS];
  };

  // Store-wide active preset order from Supabase (never stored in localStorage)
  const [storeActivePresets, setStoreActivePresets] = useState<PresetType[]>([...DEFAULT_STORE_ACTIVE_PRESETS]);
  const [draftStorePresets, setDraftStorePresets] = useState<PresetType[]>([...DEFAULT_STORE_ACTIVE_PRESETS]);
  const [activePresetDbValue, setActivePresetDbValue] = useState<string>("");
  const [isSavingStorePresets, setIsSavingStorePresets] = useState<boolean>(false);
  const [storePresetSaveStatus, setStorePresetSaveStatus] = useState<{ ok: boolean; text: string } | null>(null);
  // Session-only single-preset selection when a customer taps an individual preset button
  const [manualRoomPreset, setManualRoomPreset] = useState<Record<string, PresetType | null>>({});

  const [roomPresets, setRoomPresets] = useState<Record<string, PresetType>>(() => {
    try {
      const saved = localStorage.getItem("ht_room_presets");
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    return { showroom: "DEFAULT", display: "DEFAULT", livesheet: "DEFAULT", deals: "DEFAULT", gallery: "DEFAULT", manager: "DEFAULT", master: "DEFAULT" };
  });
  const currentPreset = manualRoomPreset[currentRoom] || (currentRoom === "staff" ? (roomPresets[currentRoom] || "DEFAULT") : "DEFAULT");
  const setCurrentPreset = async (preset: PresetType) => {
    setManualRoomPreset(prev => ({ ...prev, [currentRoom]: preset }));
    const next = { ...roomPresets, [currentRoom]: preset };
    setRoomPresets(next);
    if (currentRoom === "staff") {
      localStorage.setItem("ht_room_presets", JSON.stringify(next));
    }
  };
  
  const [customPresets, setCustomPresets] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem("ht_custom_presets");
      if (saved) return JSON.parse(saved);
    } catch(e) {}
    return {};
  });
  const [presetRangeFrom, setPresetRangeFrom] = useState<string>("131");
  const [presetRangeTo, setPresetRangeTo] = useState<string>("155");
  const [presetAdjusterMsg, setPresetAdjusterMsg] = useState<string>("");

  const getDefaultRangeForPreset = (preset: string): { from: number; to: number } | null => {
    if (preset === "DEFAULT") return { from: 131, to: 155 };
    if (preset === "NEW ARRIVALS") return { from: 1031, to: 1047 };
    return null;
  };

  useEffect(() => {
    const savedList = customPresets[currentPreset];
    if (savedList && savedList.length > 0) {
      const nums = savedList.map(Number).filter(n => !Number.isNaN(n));
      if (nums.length > 0) {
        setPresetRangeFrom(String(Math.min(...nums)));
        setPresetRangeTo(String(Math.max(...nums)));
        return;
      }
    }
    const def = getDefaultRangeForPreset(currentPreset);
    if (def) {
      setPresetRangeFrom(String(def.from));
      setPresetRangeTo(String(def.to));
    } else {
      setPresetRangeFrom("");
      setPresetRangeTo("");
    }
  }, [currentPreset, customPresets]);

  const [displayFloorSelection, setDisplayFloorSelection] = useState<string[]>(() => {
    const saved = localStorage.getItem("ht_display_floor_config");
    if (saved) {
      try { return JSON.parse(saved); } catch(e) {}
    }
    return [
      ...Array.from({ length: 17 }, (_, i) => String(1031 + i)),
      ...Array.from({ length: 25 }, (_, i) => String(131 + i)),
    ];
  });
  const [editingPreset, setEditingPreset] = useState<string | null>(null);
  const [editingNumbers, setEditingNumbers] = useState<string[]>([]);
  const [newNumbersInput, setNewNumbersInput] = useState<string>("");

  useEffect(() => {
    if (editingPreset) {
      if (customPresets[editingPreset]) {
        setEditingNumbers(customPresets[editingPreset]);
      } else {
        let defaultList: string[] = [];
        if (editingPreset === "DEFAULT") {
          defaultList = DEFAULT_CSV_DATA.map(p => String(p.displayOrder));
        } else if (editingPreset === "NEW ARRIVALS") {
          defaultList = Array.from({ length: 17 }, (_, i) => String(1031 + i));
        } else {
          let list = products;
          if (editingPreset === "PROMO HIGH") list = list.filter(p => p.promo);
          else if (editingPreset === "SEASONAL DEALS") list = list.filter(p => p.newp || p.cat === "laptops");
          else if (editingPreset === "LAST IMPORTED SHEET") list = list.filter(p => p.id && (p.id.startsWith("imp-") || p.id.startsWith("csv-")));
          else if (editingPreset === "WORKBOOK DISPLAY") list = list.filter(p => p.id && !(p.id.startsWith("imp-") || p.id.startsWith("csv-")));
          defaultList = list.map(p => {
            if (p.displayOrder) return String(p.displayOrder);
            return String(products.indexOf(p) + 1);
          });
        }
        setEditingNumbers(defaultList);
      }
    }
  }, [editingPreset, customPresets, products]);

  const handleAddNumbers = () => {
    if (!newNumbersInput.trim()) return;
    const parts = newNumbersInput.split(",").map(s => s.trim());
    let toAdd: string[] = [];
    parts.forEach(part => {
      if (part.includes("-")) {
        const [start, end] = part.split("-").map(Number);
        if (!isNaN(start) && !isNaN(end) && start <= end) {
          for (let i = start; i <= end; i++) {
            toAdd.push(String(i));
          }
        }
      } else {
        const num = Number(part);
        if (!isNaN(num)) toAdd.push(String(num));
      }
    });
    
    if (toAdd.length > 0) {
      // Avoid duplicates
      setEditingNumbers(prev => Array.from(new Set([...prev, ...toAdd])));
      setNewNumbersInput("");
    }
  };
  
  const [galleryImages, setGalleryImages] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem("ht_gallery_images");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      { id: "defaults-1", title: "HP Printers Section", url: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?auto=format&fit=crop&w=500&q=80", caption: "All-in-One InkTank and heavy LaserJet workspace scanners in stock." },
      { id: "defaults-2", title: "Solar Inverter Bank", url: "https://images.unsplash.com/photo-1508514177221-188b1cf16e9d?auto=format&fit=crop&w=500&q=80", caption: "Selection of Cworth hybrids and Felicity smart battery storage units." },
      { id: "defaults-3", title: "Desktop Configuration", url: "https://images.unsplash.com/photo-1547082299-de196ea013d6?auto=format&fit=crop&w=500&q=80", caption: "HP EliteDesk and All-in-One workstations configured on display." }
    ];
  });

  const [galleryVideos, setGalleryVideos] = useState<VideoGalleryItem[]>(() => {
    try {
      const saved = localStorage.getItem("ht_gallery_videos");
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      { id: "v1", title: "How to Use the Hublet", description: "Tutorial on navigating the app", url: "", category: "Tutorial", timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), views: "1.2k" },
      { id: "v2", title: "Manager's Address", description: "Message from the General Manager", url: "", category: "Manager's Address", timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), views: "342" },
      { id: "v3", title: "How to Use a Printer", description: "Printer tutorial", url: "", category: "Tutorial", timestamp: new Date(Date.now() - 86400000 * 10).toISOString(), views: "890" },
      { id: "v4", title: "How to Use Solar", description: "Solar installation and usage", url: "", category: "Installation", timestamp: new Date(Date.now() - 86400000 * 15).toISOString(), views: "156" }
    ];
  });
  
  // Storage falls back to localStorage if Firestore hasn't provisioned yet
  const [repairs, setRepairs] = useState<RepairSubmission[]>([]);
  const [gmRequests, setGmRequests] = useState<GMRequest[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackReview[]>([
    { id: "f1", name: "Oghenetega W.", rating: 5, comment: "Excellent service. Got my HP EliteDesk desktop here and the speed is incredible. High quality!", timestamp: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: "f2", name: "Chinedu O.", rating: 4, comment: "Helpful assistant and clean showroom. The choice inverter works great for my office.", timestamp: new Date(Date.now() - 86400000 * 5).toISOString() }
  ]);
  const [pickups, setPickups] = useState<PickupSlot[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [schoolApplications, setSchoolApplications] = useState<any[]>([]);
  const [staffActionStatus, setStaffActionStatus] = useState<string | null>(null);
  const [customDeals, setCustomDeals] = useState<CustomDeal[]>([
    { id: "d1", title: "HP Laser MFP 107w", desc: "Laser, Wireless, Compact, Fast print", oldPrice: "₦330,000", newPrice: "₦250,000", badge: "SPECIAL PROMO" },
    { id: "d2", title: "HP Pavilion 13 Core i3", desc: "Core i3-1115G4, 8GB, 256GB SSD, Silver", oldPrice: "₦780,000", newPrice: "₦650,000", badge: "PROMO LAPTOP" },
    { id: "d3", title: "HP 250 Core i7", desc: "Intel Core i7, 1TB HDD, 8GB RAM, 15.6”", oldPrice: "₦920,000", newPrice: "₦750,000", badge: "PROMO LAPTOP" },
    { id: "d4", title: "HP 15 Core i5", desc: "Core i5-10210U, 12GB, 1TB, Win10", oldPrice: "₦820,000", newPrice: "₦685,000", badge: "PROMO LAPTOP" },
    { id: "d5", title: "460W Solar Panel (Used)", desc: "460W Monocrystalline, Tested", oldPrice: "₦95,000", newPrice: "₦50,000", badge: "BUDGET SOLAR" }
  ]);
  const [managerAvailable, setManagerAvailable] = useState(true);
  const [bankInfo, setBankInfo] = useState("GTBank, Account: 9006163631, Account Name: HiTech Distributors");

  // Receipt Form State
  const [receiptNumber, setReceiptNumber] = useState("");
  const [rcpCustomerName, setRcpCustomerName] = useState("");
  const [rcpCustomerPhone, setRcpCustomerPhone] = useState("");
  const [rcpCustomerEmail, setRcpCustomerEmail] = useState("");
  const [rcpInvoiceNum, setRcpInvoiceNum] = useState("");
  const [rcpAmount, setRcpAmount] = useState("");
  const [rcpMethod, setRcpMethod] = useState("Bank Transfer");
  const [rcpDate, setRcpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [rcpRef, setRcpRef] = useState("");
  const [rcpPaidFor, setRcpPaidFor] = useState("");
  const [rcpBalance, setRcpBalance] = useState("0");
  const [rcpIssuedBy, setRcpIssuedBy] = useState("Lucy");
  const [showReceipt, setShowReceipt] = useState(false);

  // Cart/Invoicing state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [invoiceStatus, setInvoiceStatus] = useState<"draft" | "generated" | "paid">("draft");
  const [invoiceId, setInvoiceId] = useState("");
  const [paymentReceipt, setPaymentReceipt] = useState<string | null>(null);

  // Interactive Sizing state
  const [sizingAppliances, setSizingAppliances] = useState<{ id: string; name: string; watts: number; hours: number; count: number }[]>([
    { id: "1", name: "LED Bulbs", watts: 15, hours: 8, count: 5 },
    { id: "2", name: "Standing Fan", watts: 75, hours: 6, count: 2 },
    { id: "3", name: "Television", watts: 120, hours: 5, count: 1 }
  ]);
  const [sizingRecommendation, setSizingRecommendation] = useState<any | null>(null);
  const [sizingLoading, setSizingLoading] = useState(false);

  // Diagnostics Desk state
  const [repairCustName, setRepairCustName] = useState("");
  const [repairCustPhone, setRepairCustPhone] = useState("");
  const [repairCustEmail, setRepairCustEmail] = useState("");
  const [repairProductName, setRepairProductName] = useState("");
  const [repairModelSerial, setRepairModelSerial] = useState("");
  const [repairProblem, setRepairProblem] = useState("");
  const [repairMethod, setRepairMethod] = useState("In-Store");
  const [submittingRepair, setSubmittingRepair] = useState(false);
  const [repairSuccess, setRepairSuccess] = useState<string | null>(null);
  const [trackRef, setTrackRef] = useState("");
  const [trackResult, setTrackResult] = useState<any | null>(null);
  const [trackError, setTrackError] = useState("");

  // AI Support / Info Booth chat state
  const [chatMessages, setChatMessages] = useState<{ sender: "user" | "ai"; text: string }[]>([
    { sender: "ai", text: "Welcome to HiTech Emporium! I am your AI Support Assistant. Ask me anything about our laptops, printers, custom solar configurations, repairs, or current promotional pricing!" }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // GM Contact form
  const [gmMsgType, setGmMsgType] = useState("Business Partnership/Distributorship");
  const [gmMsgText, setGmMsgText] = useState("");
  const [gmCustName, setGmCustName] = useState("");
  const [gmCustPhone, setGmCustPhone] = useState("");
  const [gmPrefTime, setGmPrefTime] = useState("");
  const [gmMsgSent, setGmMsgSent] = useState(false);

  // Feedback form
  const [feedRating, setFeedRating] = useState(5);
  const [feedName, setFeedName] = useState("");
  const [feedComment, setFeedComment] = useState("");

  // Pickup scheduler form
  const [pickupDate, setPickupDate] = useState("");
  const [pickupTimeSlot, setPickupTimeSlot] = useState("09:00 AM - 11:00 AM");
  const [pickupName, setPickupName] = useState("");
  const [pickupPhone, setPickupPhone] = useState("");
  const [pickupItems, setPickupItems] = useState("");
  const [pickupBooked, setPickupBooked] = useState(false);

  // Escalation request state
  const [escName, setEscName] = useState("");
  const [escPhone, setEscPhone] = useState("");
  const [escEmail, setEscEmail] = useState("");
  const [escRef, setEscRef] = useState("");
  const [escDesc, setEscDesc] = useState("");
  const [escUrgency, setEscUrgency] = useState("Medium");
  const [showEscalationForm, setShowEscalationForm] = useState(false);
  const [escSuccess, setEscSuccess] = useState<string | null>(null);
  const [submittingEsc, setSubmittingEsc] = useState(false);

  // Shadow School application form state
  const [schName, setSchName] = useState("");
  const [schPhone, setSchPhone] = useState("");
  const [schEmail, setSchEmail] = useState("");
  const [schAge, setSchAge] = useState("");
  const [schProgram, setSchProgram] = useState("Computer Repairs");
  const [schReason, setSchReason] = useState("");
  const [submittingSch, setSubmittingSch] = useState(false);
  const [schSuccess, setSchSuccess] = useState<string | null>(null);

  // Staff Room state
  const [staffLoginCode, setStaffLoginCode] = useState("");
  const [staffLoginPin, setStaffLoginPin] = useState("");
  const [staffError, setStaffError] = useState("");
  const [staffIsLocked, setStaffIsLocked] = useState(false);
  const [staffLockedUntil, setStaffLockedUntil] = useState<string | null>(null);
  const [staffLoginLoading, setStaffLoginLoading] = useState(false);
  const staffLockRemaining = useLockoutRemainingSeconds(staffLockedUntil, () => {
    setStaffLockedUntil(null);
    setStaffIsLocked(false);
  });
  const [csvText, setCsvText] = useState("");
  const [csvStatus, setCsvStatus] = useState("");
  const [sheetSearch, setSheetSearch] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Vercel Blob File Upload upload test state (Phase 1)
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState<string | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  
  // Video Gallery states
  const [playingVideo, setPlayingVideo] = useState<VideoGalleryItem | null>(null);
  const [editingVideo, setEditingVideo] = useState<VideoGalleryItem | null>(null);
  const [showVideoForm, setShowVideoForm] = useState(false);
  const [videoSearch, setVideoSearch] = useState("");

  // Initialize Supabase data layer and real-time subscription
  useEffect(() => {
    const loadData = async () => {
      try {
        // Step 1: Seed default products if database is empty on boot
        await db.seedProductsIfEmpty(initialProducts, initialSolarProducts, DEFAULT_CSV_DATA);

        // Step 2: Fetch products fresh from Supabase and split into catalog states
        const supabaseProducts = await db.fetchProducts();
        if (supabaseProducts && supabaseProducts.length > 0) {
          const mapped: Product[] = supabaseProducts.map((p: any) => ({
            id: String(p.id),
            displayOrder: String(p.row_number),
            brand: p.brand || "HITECH",
            pn: p.product_code || "",
            cat: (p.category || "laptops").trim().toLowerCase(),
            n: p.description_headline || "Imported Product",
            desc: p.extra_details || p.description_bullets || "",
            bullets: p.description_bullets || "",
            sp: p.technical_specs || "",
            price: p.price || "CALL",
            assuranceLayer: p.assurance_layer ? "Yes" : "No",
            assuranceText: p.assurance_text || "",
            laggardLayer: p.laggard_layer ? "Yes" : "No",
            laggardPromoText: p.laggard_promo_text || "",
            imgManual: p.main_image_url || "",
            imgFront: p.front_image_url || "",
            imgSide: p.side_image_url || "",
            imgBack: p.back_image_url || "",
            imgTop: p.top_image_url || "",
            imgVideo: p.video_url || "",
            stock: p.stock_status || "In Stock",
            staffNotes: p.staff_notes || "",
            searchKeywords: p.search_keywords || "",
            color: p.color_variant || "",
            needsVerification: p.needs_verification ? "Yes" : "No",
            floorDisplay: p.floor_display ? "Yes" : "No",
            promo: p.show_in_sale_room || false,
            newp: p.show_in_seasonal_promo || false
          }));

          const laptopPrinters = mapped.filter((p) => ["laptops", "printers", "desktops"].includes((p.cat || "").trim().toLowerCase()));
          const solars = mapped.filter((p) => !["laptops", "printers", "desktops"].includes((p.cat || "").trim().toLowerCase()));
          const mappedSolars: SolarProduct[] = solars.map(s => ({
            id: s.id,
            cat: s.cat.charAt(0).toUpperCase() + s.cat.slice(1),
            n: s.n,
            brand: s.brand,
            sp: s.sp,
            price: s.price,
            desc: s.desc,
            displayOrder: s.displayOrder,
            imgManual: s.imgManual,
            imgFront: s.imgFront,
            imgSide: s.imgSide,
            imgBack: s.imgBack,
            imgTop: s.imgTop,
            imgVideo: s.imgVideo
          }));

          setAllDbProducts(mapped);
          setProducts(laptopPrinters);
          if (mappedSolars.length > 0) {
            setSolarProducts(mappedSolars);
          }

          // Store offline fallback copies ONLY after a successful fresh Supabase load
          try {
            localStorage.setItem("ht_all_products_cache", JSON.stringify(mapped));
            localStorage.setItem("ht_products_cache", JSON.stringify(laptopPrinters));
            if (mappedSolars.length > 0) {
              localStorage.setItem("ht_solar_cache", JSON.stringify(mappedSolars));
            }
          } catch (e) {}
        }

        // Step 3: Fetch Invoices (Orders)
        const fetchedInvoices = await db.fetchInvoices();
        const mappedOrders = fetchedInvoices.map((inv: any) => ({
          id: inv.invoice_number,
          db_id: inv.id,
          customerName: inv.customer_name,
          phone: inv.customer_contact,
          email: "",
          total: inv.total,
          status: inv.status,
          timestamp: inv.created_at,
          items: JSON.stringify((inv.invoice_items || []).map((it: any) => ({
            id: String(it.product_id),
            name: it.custom_description,
            quantity: it.quantity,
            price: String(it.price)
          })))
        }));
        setOrders(mappedOrders);

        // Step 4: Fetch Support Tickets (repairs + gm escalations)
        const tickets = await db.fetchSupportTickets();
        
        // Filter repairs
        const mappedRepairs = tickets.filter((t: any) => t.ticket_type === "repair").map((t: any) => {
          let refVal = String(t.id);
          let modelSerialVal = "";
          let methodVal = "In-Store";
          try {
            const meta = JSON.parse(t.staff_notes || "");
            if (meta.ref) refVal = meta.ref;
            if (meta.modelSerial) modelSerialVal = meta.modelSerial;
            if (meta.method) methodVal = meta.method;
          } catch (e) {
            if (t.product_reference && t.product_reference.includes("|")) {
              const parts = t.product_reference.split("|");
              modelSerialVal = parts[1]?.trim() || "";
            }
          }
          return {
            id: String(t.id),
            name: t.customer_name,
            phone: t.customer_contact?.split("|")[0]?.trim() || t.customer_contact,
            email: t.customer_contact?.split("|")[1]?.trim() || "",
            productName: t.product_reference?.split("|")[0]?.trim() || t.product_reference,
            modelSerial: modelSerialVal,
            problem: t.issue_description?.split("|")[0]?.trim() || t.issue_description,
            method: methodVal,
            ref: refVal,
            status: t.status,
            submittedAt: t.created_at,
            staff_notes: t.staff_notes
          };
        });
        setRepairs(mappedRepairs);

        // Filter gm requests & escalations
        const mappedRequests = tickets.filter((t: any) => t.ticket_type === "gm_escalation").map((t: any) => {
          let prefTimeVal = "Anytime";
          try {
            const meta = JSON.parse(t.staff_notes || "");
            if (meta.preferredTime) prefTimeVal = meta.preferredTime;
          } catch (e) {}
          return {
            id: String(t.id),
            type: t.issue_description?.split(":")[0]?.trim() || "General",
            message: t.issue_description?.split(":").slice(1).join(":")?.trim() || t.issue_description,
            name: t.customer_name,
            phone: t.customer_contact,
            preferredTime: prefTimeVal,
            status: t.status,
            timestamp: t.created_at
          };
        });
        setGmRequests(mappedRequests);

        // Step 5: Fetch Pickup Scheduler
        const slots = await db.fetchPickupSlots();
        const mappedSlots = slots.map((s: any) => ({
          id: String(s.id),
          name: s.customer_name,
          phone: s.customer_contact,
          items: s.order_reference,
          date: s.pickup_date,
          timeSlot: s.pickup_time,
          status: s.status,
          timestamp: s.created_at
        }));
        setPickups(mappedSlots);

        // Step 6: Fetch Client Feedback
        const reviews = await db.fetchFeedback();
        const mappedFeedback = reviews.map((r: any) => ({
          id: String(r.id),
          name: r.customer_name,
          rating: r.rating,
          comment: r.comment,
          timestamp: r.created_at
        }));
        setFeedbacks(mappedFeedback);

        // Step 7: Fetch client channels
        try {
          const channels = await db.fetchClientChannels();
          if (channels && channels.whatsapp) {
            localStorage.setItem("ht_whatsapp_channel", channels.whatsapp);
          }
        } catch (e) {}

                // Step 7.5: Fetch HubAllies & HubTenants
        try {
          let allies = await fetchHubAllies();
          let tenants = await fetchHubTenants();
          
          if (allies.length === 0) {
            const seedAllies: HubAlly[] = [
              { id: "ally-1", ally_name: "Jotra Interiors", business_type: "Furniture & Design", description: "Premium furniture and interior design services", logo_or_photo: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=80", contact_info: { phone: "08012345678", whatsapp: "08012345678" }, external_link: "https://jotra-interiors.vercel.app", referral_code: "JOTRA-001", status: "active", date_added: new Date().toISOString(), referral_count: 0 },
              { id: "ally-2", ally_name: "Ugomenz", business_type: "Fashion & Tailoring", description: "Bespoke fashion design and ready-to-wear outfits", logo_or_photo: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=500&q=80", contact_info: { phone: "08098765432", whatsapp: "08098765432" }, external_link: "https://ugomenz.vercel.app", referral_code: "UGOMENZ-002", status: "active", date_added: new Date().toISOString(), referral_count: 0 }
            ];
            for (const a of seedAllies) await saveHubAlly(a);
            allies = seedAllies;
          }
          
          setHubAllies(allies);
          setHubTenants(tenants);
          
          // Handle ally / legacy ref URL parameters (tenant links are handled immediately on mount for speed)
          const urlParams = new URLSearchParams(window.location.search);
          const tenantParam = urlParams.get('tenant');
          const allyParam = urlParams.get('ally');
          const refCode = urlParams.get('ref');

          if (!tenantParam && allyParam) {
            const cleanAlly = allyParam.trim();
            const matchedAlly = allies.find(a => a.referral_code?.toUpperCase() === cleanAlly.toUpperCase());
            if (matchedAlly && !sessionStorage.getItem('logged_ally_ref_' + matchedAlly.id)) {
              await logAllyReferral(matchedAlly.id, matchedAlly.referral_code);
              sessionStorage.setItem('logged_ally_ref_' + matchedAlly.id, 'true');
            }
          } else if (!tenantParam && refCode) {
            const cleanRef = refCode.trim();
            const matchedAlly = allies.find(a => a.referral_code?.toUpperCase() === cleanRef.toUpperCase());
            if (matchedAlly && !sessionStorage.getItem('logged_ally_ref_' + matchedAlly.id)) {
              await logAllyReferral(matchedAlly.id, matchedAlly.referral_code);
              sessionStorage.setItem('logged_ally_ref_' + matchedAlly.id, 'true');
            }
          }
        } catch (e) {
          console.error("Failed to load allies & tenants", e);
        }

        // Step 8: Fetch Storefront Banner & Presets
        try {
          const banner = await db.fetchStorefrontBanner();
          if (banner) {
            setStorefrontImage(banner);
            localStorage.setItem("ht_storefront_image", banner);
          }

          const fetchedPresets = await db.fetchStorefrontPresets();
          if (fetchedPresets && fetchedPresets.length > 0) {
            const presetMap = { ...defaultPresets };
            for (const p of fetchedPresets) {
              if (p.client_id && p.website) {
                presetMap[p.client_id] = p.website;
              }
            }
            setPresets(presetMap);
            localStorage.setItem("ht_storefront_presets", JSON.stringify(presetMap));
          }
        } catch (e) {}

        // Step 9: Fetch Theme Settings
        try {
          const fetchedThemeStr = await db.fetchThemeSettings();
          if (fetchedThemeStr) {
            const fetchedTheme = JSON.parse(fetchedThemeStr);
            setTheme(fetchedTheme);
            localStorage.setItem("ht_theme", JSON.stringify(fetchedTheme));
          }
        } catch (e) {}

        // Step 10: Fetch store-wide active_preset order from hitech_store_settings (never cached in localStorage)
        try {
          const rawActivePreset = await db.fetchActiveStorePresets();
          setActivePresetDbValue(rawActivePreset || "");
          const parsedOrder = parseActivePresetsCsv(rawActivePreset);
          setStoreActivePresets(parsedOrder);
          setDraftStorePresets(parsedOrder);
        } catch (presetErr: any) {
          console.error("Failed to load active_preset from hitech_store_settings:", presetErr);
        }

      } catch (err) {
        console.error("Error loading data from Supabase:", err);
        // Offline fallback only when Supabase fetch fails
        try {
          const cachedAll = localStorage.getItem("ht_all_products_cache");
          const cachedProducts = localStorage.getItem("ht_products_cache");
          const cachedSolar = localStorage.getItem("ht_solar_cache");
          if (cachedAll) {
            const parsedAll = JSON.parse(cachedAll);
            if (Array.isArray(parsedAll) && parsedAll.length > 0) {
              setAllDbProducts(parsedAll);
            }
          }
          if (cachedProducts) {
            const parsedProducts = JSON.parse(cachedProducts);
            if (Array.isArray(parsedProducts) && parsedProducts.length > 0) {
              setProducts(parsedProducts);
            }
          }
          if (cachedSolar) {
            const parsedSolar = JSON.parse(cachedSolar);
            if (Array.isArray(parsedSolar) && parsedSolar.length > 0) {
              setSolarProducts(parsedSolar);
            }
          }
        } catch (cacheErr) {}
      }
    };

    loadData();

    // Set up postgres changes realtime channel
    const channel = supabase
      .channel("postgres-changes-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public" },
        () => {
          console.log("Postgres database change detected! Re-syncing states...");
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Sync to local storage on adjustments (for robust offline fallback)
  const saveLocal = (key: string, data: any) => {
    localStorage.setItem(key, JSON.stringify(data));
  };

  useEffect(() => {
    localStorage.setItem("ht_display_floor_config", JSON.stringify(displayFloorSelection));
  }, [displayFloorSelection]);

  useEffect(() => {
    if (activeTenantSpace) {
      setActiveTenantCategoryFilter("All");
      setActiveProductPhotoIndex({});
      setLoadingTenantProducts(true);
      db.fetchTenantProducts(activeTenantSpace.id)
        .then(prods => {
          setCurrentTenantProducts(prods.filter(p => p.in_stock));
        })
        .catch(err => {
          console.error("Failed to load tenant products:", err);
        })
        .finally(() => {
          setLoadingTenantProducts(false);
        });
    }
  }, [activeTenantSpace]);

  useEffect(() => {
    if (!activeTenantSpace?.id) {
      setHitechContactNotice(null);
      setStorefrontEnquiryNotice(null);
      setStorefrontEnquiryLoaded(false);
      return;
    }
    let cancelled = false;
    setStorefrontEnquiryLoaded(false);
    setStorefrontEnquiryNotice(null);

    db.hitechGetContactWhatsapp().then((res) => {
      if (cancelled) return;
      setHitechContactWhatsapp(res.number || db.HITECH_CONTACT_FALLBACK_WHATSAPP);
      setHitechContactNotice(
        res.usedFallback
          ? res.message || `Could not load HiTech contact WhatsApp number; using fallback (${db.HITECH_CONTACT_FALLBACK_WHATSAPP}).`
          : null
      );
    });

    db.hitechGetEnquiryWhatsapp().then((res) => {
      if (cancelled) return;
      setStorefrontEnquiryWhatsapp(res.number || db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP);
      setStorefrontEnquiryLoaded(true);
      setStorefrontEnquiryNotice(
        res.usedFallback
          ? res.message || `Using fallback enquiry WhatsApp number (${db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP}).`
          : null
      );
    });

    return () => {
      cancelled = true;
    };
  }, [activeTenantSpace?.id]);

  useEffect(() => {
    if (selectedTenantForProducts) {
      db.fetchTenantProducts(selectedTenantForProducts.id)
        .then(prods => {
          setTenantProductsList(prods);
        })
        .catch(err => {
          console.error("Failed to load products list:", err);
        });
    }
  }, [selectedTenantForProducts]);

  useEffect(() => {
    if (activeManagerTab === "tenant") {
      db.fetchTenantCommissions().then(comms => setTenantCommissions(comms));
    }
  }, [activeManagerTab]);

  const displayedProducts = React.useMemo(() => {
    let list: Product[] = [];
    
    // Build a unified map of all database-fetched products by displayOrder (string)
    const productsMap = new Map<string, Product>();
    
    // 0. Add all Supabase products (covers every row_number & category)
    allDbProducts.forEach((p, idx) => {
       const numStr = p.displayOrder ? String(p.displayOrder) : String(idx + 1);
       productsMap.set(numStr, p);
    });

    // 1. Add laptops/printers/desktops
    products.forEach((p, idx) => {
       const numStr = p.displayOrder ? String(p.displayOrder) : String(idx + 1);
       productsMap.set(numStr, p);
    });
    
    // 2. Add solar products mapped to Product format
    solarProducts.forEach((s) => {
       if (s.displayOrder) {
         const numStr = String(s.displayOrder);
         productsMap.set(numStr, {
           id: s.id,
           pn: "",
           cat: s.cat.toLowerCase(),
           n: s.n,
           brand: s.brand,
           sp: s.sp,
           price: s.price,
           desc: s.desc,
           displayOrder: s.displayOrder,
           imgManual: s.imgManual,
           imgFront: s.imgFront,
           imgSide: s.imgSide,
           imgBack: s.imgBack,
           imgTop: s.imgTop,
           imgVideo: (s as any).imgVideo
         } as any);
       }
    });

    // Helper helper to get a product from the database map or fallback to local static
    const getProductWithDbResolve = (p: any, i: number): Product => {
      const numStr = String(p.displayOrder);
      if (productsMap.has(numStr)) {
        return productsMap.get(numStr)!;
      }
      return {
        id: `def-${i}`,
        pn: p.productCode || "—",
        cat: p.category.toLowerCase().includes("laptop") ? "laptops" : p.category.toLowerCase().includes("battery") ? "tubular battery" : p.category.toLowerCase().includes("inverter") ? "inverters" : "laptops",
        n: `${p.brand} ${p.category}`.trim(),
        sp: p.specs,
        price: p.price || "CALL",
        desc: p.description || "Default Description",
        bullets: (p as any).bullets,
        stock: (p as any).stockStatus,
        displayOrder: p.displayOrder,
      } as any;
    };

    // Helper to resolve all products belonging to a single preset while keeping each preset's own row range intact
    const resolveProductsForPreset = (preset: PresetType): Product[] => {
      if (customPresets[preset]) {
        const targetNumbers = customPresets[preset];
        DEFAULT_CSV_DATA.forEach((p, i) => {
          const numStr = String(p.displayOrder);
          if (!productsMap.has(numStr)) {
            productsMap.set(numStr, getProductWithDbResolve(p, i));
          }
        });
        return targetNumbers.map(numStr => productsMap.get(numStr)).filter(Boolean) as Product[];
      }
      if (preset === "DEFAULT") {
        // DEFAULT keeps its own exact row range: rows 131 to 155
        return DEFAULT_CSV_DATA.map((p, i) => getProductWithDbResolve(p, i));
      }
      if (preset === "NEW ARRIVALS") {
        // NEW ARRIVALS keeps its own exact row range: rows 1031 to 1047
        const pool = allDbProducts.length > 0 ? allDbProducts : products;
        return pool
          .filter(p => {
            const rowNum = Number(p.displayOrder);
            return !Number.isNaN(rowNum) && rowNum >= 1031 && rowNum <= 1047;
          })
          .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));
      }
      if (preset === "PROMO HIGH") return products.filter(p => p.promo);
      if (preset === "SEASONAL DEALS") return products.filter(p => p.newp || p.cat === "laptops");
      if (preset === "LAST IMPORTED SHEET") return products.filter(p => p.id && (p.id.startsWith("imp-") || p.id.startsWith("csv-")));
      if (preset === "WORKBOOK DISPLAY") return products.filter(p => p.id && !(p.id.startsWith("imp-") || p.id.startsWith("csv-")));
      return [];
    };

    const combinePresetLists = (order: PresetType[]): Product[] => {
      const combined: Product[] = [];
      const seenKeys = new Set<string>();
      const effectiveOrder = order.length > 0 ? order : DEFAULT_STORE_ACTIVE_PRESETS;
      effectiveOrder.forEach(presetName => {
        const items = resolveProductsForPreset(presetName);
        items.forEach(item => {
          const dedupeKey = item.displayOrder ? `row-${item.displayOrder}` : `id-${item.id}`;
          if (!seenKeys.has(dedupeKey)) {
            seenKeys.add(dedupeKey);
            combined.push(item);
          }
        });
      });
      return combined;
    };

    // For Display Floor, we ignore `currentPreset` and use `displayFloorSelection`
    if (currentRoom === "display") {
      // populate fallbacks for productsMap if needed
      DEFAULT_CSV_DATA.forEach((p, i) => {
         const numStr = String(p.displayOrder);
         if (!productsMap.has(numStr)) {
            productsMap.set(numStr, getProductWithDbResolve(p, i));
         }
      });

      let targetNumbers = new Set<string>();
      displayFloorSelection.forEach(r => targetNumbers.add(r));

      list = Array.from(targetNumbers).map(numStr => productsMap.get(numStr)).filter(Boolean) as Product[];
      
      // Apply sorting by displayOrder to maintain sequence
      list.sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0));
    } else if (manualRoomPreset[currentRoom]) {
      // Visitor tapped one of the single-preset buttons on this screen
      list = resolveProductsForPreset(manualRoomPreset[currentRoom]!);
    } else {
      // Default store-opening view for every customer on every device:
      // follow active_preset order from hitech_store_settings (built-in default: NEW ARRIVALS, DEFAULT)
      list = combinePresetLists(storeActivePresets);
    }

    // Fail-safe: If the list is empty, fall back to built-in NEW ARRIVALS then DEFAULT
    if (list.length === 0) {
      list = combinePresetLists(DEFAULT_STORE_ACTIVE_PRESETS);
    }

    // Apply Firestore overrides
    list = list.map(item => {
      if (productOverrides[item.id]) {
        return { ...item, ...productOverrides[item.id] } as Product;
      }
      return item;
    });

    return list;
  }, [allDbProducts, products, solarProducts, productOverrides, customPresets, currentRoom, displayFloorSelection, manualRoomPreset, storeActivePresets]);


  const displayedSolarProducts = React.useMemo(() => {
    let list = solarProducts;
    // Apply Firestore overrides
    list = list.map(item => {
      if (productOverrides[item.id]) {
        return { ...item, ...productOverrides[item.id] } as SolarProduct;
      }
      return item;
    });
    return list;
  }, [solarProducts, productOverrides]);

  // Preset Price Calculator
  const getDisplayPrice = (item: Product | SolarProduct) => {
    if (!item.price || item.price.trim().toUpperCase() === "CALL") return "CALL";
    const numericValue = Math.round(db.parseNairaNumeric(item.price));
    if (!numericValue) return db.formatNaira(item.price);

    let adjustedValue = numericValue;
    if (currentPreset === "PROMO HIGH") {
      if (item.cat === "laptops" || item.cat === "printers") {
        adjustedValue = Math.round(numericValue * 0.85); // 15% off
      } else {
        adjustedValue = Math.round(numericValue * 0.95); // 5% off
      }
    } else if (currentPreset === "SEASONAL DEALS") {
      const isSolar = SOLAR_CATEGORIES.some(sc => sc.id === item.cat);
      if (isSolar) {
        adjustedValue = Math.round(numericValue * 0.85); // 15% off solar
      } else {
        adjustedValue = Math.round(numericValue * 0.90); // 10% off other
      }
    }

    return "₦" + adjustedValue.toLocaleString();
  };

  // Phase 1: Test file upload to API (Vercel Blob / local fallback)
  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError("Please select a file first.");
      return;
    }

    setUploadLoading(true);
    setUploadError("");
    setUploadUrl(null);

    const formData = new FormData();
    formData.append("file", uploadFile);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await response.json();
        if (response.ok && data.success) {
          setUploadUrl(data.url);
          // Save as receipt if in invoice mode
          if (invoiceStatus === "generated") {
            setPaymentReceipt(data.url);
          }
        } else {
          setUploadError(data.error || "File upload failed.");
        }
      } else {
        const text = await response.text();
        setUploadError(`Upload failed: ${response.status} ${response.statusText} - ${text.slice(0, 30)}`);
      }
    } catch (err: any) {
      setUploadError(err.message || "An error occurred during upload.");
    } finally {
      setUploadLoading(false);
    }
  };

  // Add to shopping cart
  const addToCart = (product: Product | SolarProduct) => {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      setCart(cart.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
    const activeRef = (enteredTenant?.referral_code || invoiceTenantCode || "").trim().toUpperCase();
    if (activeRef) {
      db.logTenantInterest({
        referralCode: activeRef,
        productId: product.id,
        productName: product.n,
        action: "add_to_order",
      });
    }
  };

  const updateCartQty = (productId: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.product.id === productId) {
        const nextQty = item.quantity + delta;
        return { ...item, quantity: nextQty < 1 ? 1 : nextQty };
      }
      return item;
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const calculateCartTotal = () => {
    return cart.reduce((sum, item) => {
      const priceStr = getDisplayPrice(item.product);
      if (priceStr === "CALL") return sum;
      const num = parseInt(priceStr.replace(/[^\d]/g, ""), 10);
      return sum + (num * item.quantity);
    }, 0);
  };

  // Generate Invoice (FATAP-CT Style)
  const handleGenerateInvoice = async () => {
    if (!customerName || !customerPhone || cart.length === 0) {
      alert("Please enter your name and phone, and ensure the cart is not empty.");
      return;
    }

    const today = new Date();
    const dateStr = `${String(today.getDate()).padStart(2, '0')}-${String(today.getMonth() + 1).padStart(2, '0')}-${today.getFullYear()}`;
    const seq = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
    const newInvoiceId = `INV-${dateStr}-[${seq}]`;
    setInvoiceId(newInvoiceId);
    
    const totalAmount = calculateCartTotal();
    
    let cartItemsText = "";
    cart.map(item => {
      const priceStr = getDisplayPrice(item.product);
      let priceNum = 0;
      if (priceStr !== "CALL") {
        priceNum = parseInt(priceStr.replace(/[^\d]/g, ""), 10);
      }
      cartItemsText += `• ${item.product.n} (${item.quantity}) - ₦${(priceNum * item.quantity).toLocaleString()}\n`;
    });

    const orderRecord = {
      id: newInvoiceId,
      db_id: undefined as any,
      customerName,
      phone: customerPhone,
      email: customerEmail,
      items: JSON.stringify(cart.map(item => ({ id: item.product.id, name: item.product.n, quantity: item.quantity, price: getDisplayPrice(item.product) }))),
      total: totalAmount,
      paid: false,
      timestamp: new Date().toISOString(),
      status: "Pending Payment" as any,
    };

    const invoiceRecord = {
      invoice_number: newInvoiceId,
      customer_name: customerName,
      customer_contact: customerPhone + (customerEmail ? ` | ${customerEmail}` : ""),
      discount: 0,
      total: totalAmount,
      status: "Pending Payment"
    };

    const invoiceItems = cart.map(item => {
      const priceStr = getDisplayPrice(item.product);
      let priceNum = 0;
      if (priceStr !== "CALL") {
        priceNum = parseInt(priceStr.replace(/[^\d]/g, ""), 10);
      }
      const prodIdNum = isNaN(Number(item.product.id)) ? 0 : Number(item.product.id);
      return {
        product_id: prodIdNum,
        custom_description: item.product.n,
        price: priceNum,
        quantity: item.quantity
      };
    });

    try {
      const inserted = await db.insertInvoice(invoiceRecord, invoiceItems);
      orderRecord.db_id = inserted.id;
    } catch (e) {
      console.error("Supabase save failed, falling back to local list:", e);
      const localOrders = JSON.parse(localStorage.getItem("ht_orders") || "[]");
      localStorage.setItem("ht_orders", JSON.stringify([orderRecord, ...localOrders]));
    }

    // Auto-record Tenant Commission if promo code used
    const effectiveRefCode = (invoiceTenantCode || enteredTenant?.referral_code || "").trim().toUpperCase();
    if (effectiveRefCode) {
      const matchedTenant =
        (enteredTenant && enteredTenant.referral_code?.toUpperCase() === effectiveRefCode ? enteredTenant : undefined) ||
        hubTenants.find(t => t.referral_code?.toUpperCase() === effectiveRefCode);
      if (matchedTenant) {
        const rate = matchedTenant.commission_rate ?? 1.0;
        const commAmount = (totalAmount * rate) / 100;
        try {
          await db.logTenantCommission({
            tenant_id: matchedTenant.id,
            tenant_name: matchedTenant.tenant_name,
            invoice_reference: newInvoiceId,
            customer_name: customerName,
            sale_amount: totalAmount,
            commission_rate_applied: rate,
            commission_amount: commAmount,
            status: "Pending",
            logged_by_staff: "Point of Sale"
          });
        } catch (err) {
          console.error("Failed to log tenant commission:", err);
        }
      }
    }

    const referralLine = effectiveRefCode ? `\nReferral code: ${effectiveRefCode}\n` : "";
    const waText = `Hello HiTech Distributors,
📋 New Invoice #${newInvoiceId} from ${customerName}
Total: ₦${totalAmount.toLocaleString()}${referralLine}
Customer: ${customerName}
Phone: ${customerPhone}
Email: ${customerEmail || "N/A"}

Items:
${cartItemsText}
Total: ₦${totalAmount.toLocaleString()}

📎 View Full Invoice:
https://hitechdistributors.com/invoice/${newInvoiceId}

Please confirm receipt of this invoice.`;

    // Launch WhatsApp to Lucy
    const waLink = `https://wa.me/2349166241953?text=${encodeURIComponent(waText)}`;
    window.open(waLink, "_blank");
    
    // Launch Email
    window.location.href = `mailto:hitechdistributors@gmail.com,hitechd@hitechd.com?subject=New Invoice ${newInvoiceId}&body=${encodeURIComponent(waText)}`;

    setInvoiceStatus("generated");
  };

  const submitRepairDesk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repairCustName || !repairCustPhone || !repairProductName || !repairModelSerial || !repairProblem) {
      alert("Please fill in all required repair details.");
      return;
    }

    setSubmittingRepair(true);

    // Generate unique daily sequential ticket ID (e.g. RPR-2026-06-28-001)
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    const todayPrefix = `RPR-${dateStr}`;

    const todayCount = repairs.filter(r => r.ref && r.ref.startsWith(todayPrefix)).length;
    const seq = String(todayCount + 1).padStart(3, '0');
    const refCode = `${todayPrefix}-${seq}`;

    const newRepair: RepairSubmission = {
      id: refCode,
      name: repairCustName,
      phone: repairCustPhone,
      email: repairCustEmail,
      productName: repairProductName,
      modelSerial: repairModelSerial,
      problem: repairProblem,
      method: repairMethod,
      ref: refCode,
      status: "Received",
      submittedAt: new Date().toISOString(),
    };

    const ticketPayload = {
      ticket_type: "repair",
      customer_name: repairCustName,
      customer_contact: repairCustPhone + (repairCustEmail ? ` | ${repairCustEmail}` : ""),
      product_reference: repairProductName + (repairModelSerial ? ` | ${repairModelSerial}` : ""),
      issue_description: repairProblem,
      status: "Received",
      staff_notes: JSON.stringify({ ref: refCode, modelSerial: repairModelSerial, method: repairMethod })
    };

    try {
      const inserted = await db.insertSupportTicket(ticketPayload);
      newRepair.id = String(inserted.id);
    } catch (err) {
      console.error("Supabase save failed for repair, falling back to local list:", err);
      const updatedList = [newRepair, ...repairs];
      setRepairs(updatedList);
      saveLocal("ht_repairs", updatedList);
    }

    // Send separate, clean WhatsApp notification to Ruth
    const waText = `🔧 New Repair Ticket #${refCode} from ${repairCustName}
Product: ${repairProductName}
Model/Serial: ${repairModelSerial}
Fault Description: ${repairProblem}
Preferred Pickup Method: ${repairMethod}
Contact Phone: ${repairCustPhone}`;
    const link = `https://wa.me/2348034832773?text=${encodeURIComponent(waText)}`;
    window.open(link, "_blank");

    // Email link
    window.location.href = `mailto:hitechdistributors@gmail.com?subject=Repair Request ${refCode}&body=${encodeURIComponent(waText)}`;

    // Reset Form
    setRepairCustName("");
    setRepairCustPhone("");
    setRepairCustEmail("");
    setRepairProductName("");
    setRepairModelSerial("");
    setRepairProblem("");
    setRepairMethod("In-Store");
    setSubmittingRepair(false);

    // Set Track Ref to the generated ticket for easy subsequent check
    setTrackRef(refCode);

    setRepairSuccess(`✅ Your repair ticket #${refCode} has been received. Our repairs team (Ruth) will contact you within 24 hours.`);
  };

  // Track My Repair
  const handleTrackRepair = (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError("");
    setTrackResult(null);

    if (!trackRef) {
      setTrackError("Please enter your repair reference number.");
      return;
    }

    const match = repairs.find(r => r.ref.toLowerCase() === trackRef.trim().toLowerCase());
    if (match) {
      setTrackResult(match);
    } else {
      setTrackError("Repair reference not found. Please verify and try again.");
    }
  };

  // Interactive Solar Sizing
  const handleSizingRecommendation = async () => {
    setSizingLoading(true);
    setSizingRecommendation(null);

    try {
      const res = await fetch("/api/gemini/solar-sizing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appliances: sizingAppliances }),
      });
      if (res.ok) {
        const data = await res.json();
        setSizingRecommendation(data);
      } else {
        alert("Sizing estimation service temporary busy. Please try again.");
      }
    } catch (e) {
      alert("Failed to connect to solar sizing calculation engine.");
    } finally {
      setSizingLoading(false);
    }
  };

  const updateApplianceCount = (id: string, delta: number) => {
    setSizingAppliances(sizingAppliances.map(a => {
      if (a.id === id) {
        const count = a.count + delta;
        return { ...a, count: count < 0 ? 0 : count };
      }
      return a;
    }));
  };

  // Escalation Submit
  const submitEscalation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!escName || !escPhone || !escDesc || !escUrgency) return;
    setSubmittingEsc(true);
    
    const ticketNum = "MGR-" + Math.floor(100 + Math.random() * 900);
    const newEsc = {
      id: ticketNum,
      name: escName,
      phone: escPhone,
      email: escEmail,
      ref: escRef,
      desc: escDesc,
      urgency: escUrgency,
      timestamp: Date.now()
    };
    
    const ticketPayload = {
      ticket_type: "gm_escalation",
      customer_name: escName,
      customer_contact: escPhone + (escEmail ? ` | ${escEmail}` : ""),
      product_reference: escRef || "General Escalation",
      issue_description: `${escUrgency}: ${escDesc}`,
      status: "pending",
      staff_notes: JSON.stringify({ ref: ticketNum, urgency: escUrgency })
    };

    try {
      const inserted = await db.insertSupportTicket(ticketPayload);
      newEsc.id = String(inserted.id);
    } catch(err) {
      console.error("Supabase save failed for escalation:", err);
    }

    const eseText = `⭐ New Escalation Request from ${escName}
Inquiry Type: ${escUrgency}
Issue: ${escDesc}
Please review and generate escalation code.`;

    const lucyText = `⭐ New Escalation Request from ${escName}
Inquiry Type: ${escUrgency}
Issue: ${escDesc}
Please review and generate escalation code. (Backup)`;

    const emailText = `⭐ New Escalation Request #${ticketNum} from ${escName}
Inquiry Type: ${escUrgency}
Customer: ${escName}
Phone: ${escPhone}
Email: ${escEmail || "N/A"}
Issue: ${escDesc}`;

    // Open WhatsApp to Ese
    window.open(`https://wa.me/2347032724432?text=${encodeURIComponent(eseText)}`, "_blank");
    
    // Open WhatsApp to Lucy (with delay to prevent popup blocking)
    setTimeout(() => {
      window.open(`https://wa.me/2349166241953?text=${encodeURIComponent(lucyText)}`, "_blank");
    }, 500);

    // Forward to GM (with delay)
    setTimeout(() => {
      const gmText = `⭐ Escalation Forwarded #${ticketNum}
Inquiry Type: ${escUrgency}
Customer: ${escName}
Phone: ${escPhone}
Issue: ${escDesc}`;
      window.open(`https://wa.me/2348032175552?text=${encodeURIComponent(gmText)}`, "_blank");
    }, 1000);

    // Launch Email (with delay to prevent popup blocking)
    setTimeout(() => {
      window.location.href = `mailto:hitechdistributors@gmail.com,hitechd@hitechd.com?subject=New Escalation Request ${ticketNum}&body=${encodeURIComponent(emailText)}`;
    }, 1500);
    
    setEscSuccess(`Your ticket #${ticketNum} has been received. A Service Advisor will contact you within 24 hours.`);
    setSubmittingEsc(false);
    setEscName("");
    setEscPhone("");
    setEscEmail("");
    setEscRef("");
    setEscDesc("");
    setEscUrgency("Medium");
  };

  // GM Message Queue Submit
  const submitGMContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gmMsgText || !gmCustName || !gmCustPhone) {
      alert("Please fill out your name, contact phone, and message.");
      return;
    }

    const requestRecord: GMRequest = {
      id: "GMR-" + Date.now().toString().slice(-6),
      type: gmMsgType,
      message: gmMsgText,
      name: gmCustName,
      phone: gmCustPhone,
      preferredTime: gmPrefTime || "Anytime",
      status: "pending",
      timestamp: new Date().toISOString(),
    };

    const ticketPayload = {
      ticket_type: "gm_escalation",
      customer_name: gmCustName,
      customer_contact: gmCustPhone,
      product_reference: "GM Direct Contact",
      issue_description: `${gmMsgType}: ${gmMsgText}`,
      status: "pending",
      staff_notes: JSON.stringify({ ref: requestRecord.id, preferredTime: gmPrefTime })
    };

    try {
      const inserted = await db.insertSupportTicket(ticketPayload);
      requestRecord.id = String(inserted.id);
    } catch (e) {
      console.error("Supabase save failed for GM contact:", e);
      const list = [requestRecord, ...gmRequests];
      setGmRequests(list);
      saveLocal("ht_gm_requests", list);
    }

    setGmMsgSent(true);
    setGmMsgText("");
    setGmCustName("");
    setGmCustPhone("");
    setGmPrefTime("");
  };

  // AI Chat message sender
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = { sender: "user" as const, text: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...chatMessages, userMsg] }),
      });
      if (res.ok) {
        const data = await res.json();
        
        // Render answer
        setChatMessages(prev => [...prev, { sender: "ai", text: data.text }]);

        // Handle tool use / function calling
        if (data.functionCalls) {
          for (const call of data.functionCalls) {
            if (call.name === "add_to_cart") {
              const { productId } = call.args;
              const prod = products.find(p => p.id === productId) || solarProducts.find(s => s.id === productId);
              if (prod) {
                addToCart(prod);
                setChatMessages(prev => [...prev, { sender: "ai", text: `[System Action]: successfully added "${prod.n}" to your quote/cart!` }]);
              }
            } else if (call.name === "open_whatsapp") {
              const { enquiryText } = call.args;
              const activeRef = (enteredTenant?.referral_code || invoiceTenantCode || "").trim().toUpperCase();
              const fullText = activeRef && !String(enquiryText || "").includes(activeRef)
                ? `${enquiryText}\nReferral code: ${activeRef}`
                : enquiryText;
              if (activeRef) {
                db.logTenantInterest({ referralCode: activeRef, action: "whatsapp" });
              }
              const link = `https://wa.me/${WA_SALES}?text=${encodeURIComponent(fullText)}`;
              setChatMessages(prev => [...prev, { sender: "ai", text: `[System Action]: Opening WhatsApp enquiry link for you...` }]);
              window.open(link, "_blank");
            }
          }
        }
      } else {
        setChatMessages(prev => [...prev, { sender: "ai", text: "I'm experiencing slightly higher latency right now. Let me know if you want me to try again!" }]);
      }
    } catch (error) {
      setChatMessages(prev => [...prev, { sender: "ai", text: "Oops, my solar circuits dropped for a split second. Let me re-tackle that question." }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Feedback submit
  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedName || !feedComment) {
      alert("Please specify review name and comments.");
      return;
    }

    const review: FeedbackReview = {
      id: "REV-" + Date.now().toString().slice(-6),
      name: feedName,
      rating: feedRating,
      comment: feedComment,
      timestamp: new Date().toISOString(),
    };

    const feedbackPayload = {
      customer_name: feedName,
      rating: feedRating,
      comment: feedComment
    };

    try {
      const inserted = await db.insertFeedback(feedbackPayload);
      review.id = String(inserted.id);
    } catch (e) {
      console.error("Supabase feedback insert failed:", e);
      const list = [review, ...feedbacks];
      setFeedbacks(list);
      saveLocal("ht_feedbacks", list);
    }

    setFeedName("");
    setFeedComment("");
    alert("Thank you so much for your premium review and score!");
  };

  // Pickup Booking
  const handlePickupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupDate || !pickupName || !pickupPhone || !pickupItems) {
      alert("Please complete the schedule inputs.");
      return;
    }

    const booking: PickupSlot = {
      id: "PKP-" + Date.now().toString().slice(-6),
      name: pickupName,
      phone: pickupPhone,
      items: pickupItems,
      date: pickupDate,
      timeSlot: pickupTimeSlot,
      status: "scheduled",
      timestamp: new Date().toISOString(),
    };

    const slotPayload = {
      customer_name: pickupName,
      customer_contact: pickupPhone,
      order_reference: pickupItems,
      pickup_date: pickupDate,
      pickup_time: pickupTimeSlot,
      status: "scheduled"
    };

    try {
      const inserted = await db.insertPickupSlot(slotPayload);
      booking.id = String(inserted.id);
    } catch (e) {
      console.error("Supabase pickup insert failed:", e);
      const list = [booking, ...pickups];
      setPickups(list);
      saveLocal("ht_pickups", list);
    }

    setPickupBooked(true);
    setPickupName("");
    setPickupPhone("");
    setPickupItems("");
  };

  // Shadow School application submit
  const handleShadowSchoolSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schName || !schPhone || !schEmail || !schAge || !schProgram || !schReason) {
      alert("Please fill in all required fields.");
      return;
    }

    const ageVal = parseInt(schAge, 10);
    if (isNaN(ageVal) || ageVal < 10 || ageVal > 120) {
      alert("Please enter a valid age between 10 and 120.");
      return;
    }

    setSubmittingSch(true);
    setSchSuccess(null);

    const application = {
      id: "SCH-" + Date.now().toString().slice(-6),
      name: schName,
      phone: schPhone,
      email: schEmail,
      age: ageVal,
      program: schProgram,
      reason: schReason,
      timestamp: new Date().toISOString(),
    };

    const ticketPayload = {
      ticket_type: "school_application",
      customer_name: schName,
      customer_contact: schPhone + " | " + schEmail,
      product_reference: schProgram,
      issue_description: schReason,
      status: "pending",
      staff_notes: JSON.stringify({ age: ageVal })
    };

    try {
      const inserted = await db.insertSupportTicket(ticketPayload);
      application.id = String(inserted.id);
    } catch (error) {
      console.error("Failed to save to Supabase, falling back to local storage:", error);
      try {
        const localApps = localStorage.getItem("ht_school_applications");
        const list = localApps ? JSON.parse(localApps) : [];
        list.push(application);
        localStorage.setItem("ht_school_applications", JSON.stringify(list));
      } catch (e) {
        console.error("Local storage fallback failed:", e);
      }
    }

    // Prepare message contents
    const messageText = `🎓 *NEW SHADOW SCHOOL APPLICATION*

👤 *Name:* ${schName}
📞 *Phone:* ${schPhone}
📧 *Email:* ${schEmail}
🎂 *Age:* ${schAge}
🎯 *Program:* ${schProgram}
📝 *Why join?:* ${schReason}`;

    // Send WhatsApp to Ese (+234 703 272 4432)
    const eseWaUrl = `https://wa.me/2347032724432?text=${encodeURIComponent(messageText)}`;
    window.open(eseWaUrl, "_blank");

    // Send confirmation email to hitechdistributors@gmail.com
    setTimeout(() => {
      window.location.href = `mailto:hitechdistributors@gmail.com?subject=Shadow School Application - ${encodeURIComponent(schName)}&body=${encodeURIComponent(messageText)}`;
    }, 1000);

    setSchSuccess("✅ Your application has been received! We will contact you shortly.");
    
    // Reset form fields
    setSchName("");
    setSchPhone("");
    setSchEmail("");
    setSchAge("");
    setSchProgram("Computer Repairs");
    setSchReason("");
    setSubmittingSch(false);
  };

  // Staff Room login authentication (server-side via Supabase RPC)
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError("");
    const codeVal = staffLoginCode.trim().toUpperCase();
    const pinVal = staffLoginPin.trim();
    // Clear PIN from state immediately before making RPC request
    setStaffLoginPin("");

    if (!codeVal || !pinVal) {
      setStaffError("Please enter your Staff ID and PIN.");
      return;
    }

    setStaffLoginLoading(true);
    try {
      const res = await db.hitechLogin(codeVal, pinVal);
      if (!res.ok) {
        setStaffError(db.formatConnectionErrorMessage(res.message, "Authentication failed."));
        setStaffIsLocked(Boolean(res.locked));
        setStaffLockedUntil(res.locked ? (res.locked_until || null) : null);
        return;
      }
      const roleLower = (res.role || "").toLowerCase();
      if (!["staff", "manager", "master"].includes(roleLower)) {
        setStaffError("Access denied. Staff, Manager, or Master role required.");
        setStaffIsLocked(false);
        setStaffLockedUntil(null);
        return;
      }
      updateHiTechSession({
        id: res.id || "",
        code: res.code || codeVal,
        name: res.name || codeVal,
        role: res.role || "staff",
      });
      setStaffLoginCode("");
      setStaffError("");
      setStaffIsLocked(false);
      setStaffLockedUntil(null);
    } catch (err: any) {
      setStaffError(db.formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."));
      setStaffIsLocked(false);
      setStaffLockedUntil(null);
    } finally {
      setStaffLoginLoading(false);
    }
  };

  // Manager Hub login authentication (server-side via Supabase RPC; manager & master only)
  const handleManagerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setManagerError("");
    const codeVal = managerLoginCode.trim().toUpperCase();
    const pinVal = managerLoginPin.trim();
    // Clear PIN from state immediately before making RPC request
    setManagerLoginPin("");

    if (!codeVal || !pinVal) {
      setManagerError("Please enter your Staff ID and PIN.");
      return;
    }

    setManagerLoginLoading(true);
    try {
      const res = await db.hitechLogin(codeVal, pinVal);
      if (!res.ok) {
        setManagerError(db.formatConnectionErrorMessage(res.message, "Authentication failed."));
        setManagerIsLocked(Boolean(res.locked));
        setManagerLockedUntil(res.locked ? (res.locked_until || null) : null);
        return;
      }
      const roleLower = (res.role || "").toLowerCase();
      if (!["manager", "master"].includes(roleLower)) {
        setManagerError("Access denied. Manager or Master role is required.");
        setManagerIsLocked(false);
        setManagerLockedUntil(null);
        return;
      }
      updateHiTechSession({
        id: res.id || "",
        code: res.code || codeVal,
        name: res.name || codeVal,
        role: res.role || "manager",
      });
      setManagerLoginCode("");
      setManagerError("");
      setManagerIsLocked(false);
      setManagerLockedUntil(null);
    } catch (err: any) {
      setManagerError(db.formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."));
      setManagerIsLocked(false);
      setManagerLockedUntil(null);
    } finally {
      setManagerLoginLoading(false);
    }
  };

  // CSV Google Sheets sheet importer parser
  const parseCsvRow = (text: string) => {
    const rows: string[][] = [];
    let inQuotes = false;
    let currentWord = '';
    let currentRow: string[] = [];
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        if (inQuotes && text[i+1] === '"') {
          currentWord += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        currentRow.push(currentWord.trim());
        currentWord = '';
      } else if (char === '\n' && !inQuotes) {
        currentRow.push(currentWord.trim());
        rows.push(currentRow);
        currentRow = [];
        currentWord = '';
      } else {
        currentWord += char;
      }
    }
    if (currentWord || currentRow.length > 0) {
      currentRow.push(currentWord.trim());
      rows.push(currentRow);
    }
    return rows;
  };

  const handleThemeSave = async () => {
    setStaffActionStatus("📤 Saving theme...");
    try {
      await db.saveThemeSettings(JSON.stringify(theme));
      localStorage.setItem("ht_theme", JSON.stringify(theme));
      setStaffActionStatus("✅ Theme Saved!");
      setTimeout(() => setStaffActionStatus(null), 3000);
    } catch (err: any) {
      console.error("Theme save failed:", err);
      setStaffActionStatus("❌ Failed to save theme: " + err.message);
    }
  };

  const handleThemeReset = () => {
    setTheme(defaultTheme);
  };

  const handleBulkPhotosSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setBulkPhotos(Array.from(files));
      setCurrentBulkIndex(0);
      setBulkCompletedCount(0);
      setBulkStatusMsg("");
      setBulkTagSearchTerm("");
      // Refresh all products from Supabase so tagging always searches the full live database
      db.fetchProducts()
        .then(supabaseProducts => {
          if (supabaseProducts && supabaseProducts.length > 0) {
            const mapped: Product[] = supabaseProducts.map((p: any) => ({
              id: String(p.id),
              displayOrder: String(p.row_number),
              brand: p.brand || "HITECH",
              pn: p.product_code || "",
              cat: (p.category || "laptops").trim().toLowerCase(),
              n: p.description_headline || "Imported Product",
              desc: p.extra_details || p.description_bullets || "",
              bullets: p.description_bullets || "",
              sp: p.technical_specs || "",
              price: p.price || "CALL",
              assuranceLayer: p.assurance_layer ? "Yes" : "No",
              assuranceText: p.assurance_text || "",
              laggardLayer: p.laggard_layer ? "Yes" : "No",
              laggardPromoText: p.laggard_promo_text || "",
              imgManual: p.main_image_url || "",
              imgFront: p.front_image_url || "",
              imgSide: p.side_image_url || "",
              imgBack: p.back_image_url || "",
              imgTop: p.top_image_url || "",
              imgVideo: p.video_url || "",
              stock: p.stock_status || "In Stock",
              staffNotes: p.staff_notes || "",
              searchKeywords: p.search_keywords || "",
              color: p.color_variant || "",
              needsVerification: p.needs_verification ? "Yes" : "No",
              floorDisplay: p.floor_display ? "Yes" : "No",
              promo: p.show_in_sale_room || false,
              newp: p.show_in_seasonal_promo || false
            }));
            setAllDbProducts(mapped);
            const laptopPrinters = mapped.filter((p) => ["laptops", "printers", "desktops"].includes((p.cat || "").trim().toLowerCase()));
            setProducts(laptopPrinters);
            try {
              localStorage.setItem("ht_all_products_cache", JSON.stringify(mapped));
              localStorage.setItem("ht_products_cache", JSON.stringify(laptopPrinters));
            } catch (err) {}
          }
        })
        .catch(() => {});
    }
    e.target.value = '';
  };

  const handleBulkSkip = () => {
    if (currentBulkIndex < bulkPhotos.length - 1) {
      setCurrentBulkIndex(prev => prev + 1);
      setBulkTagSearchTerm("");
      setBulkStatusMsg("");
    } else {
      setBulkStatusMsg(`All ${bulkCompletedCount} photos saved!`);
      setTimeout(() => {
        setBulkPhotos([]);
      }, 3000);
    }
  };

  const handleBulkConfirm = async (product: Product) => {
    if (isBulkUploading) return;
    
    setIsBulkUploading(true);
    setBulkStatusMsg("📤 Compressing & Uploading...");
    
    try {
      const file = bulkPhotos[currentBulkIndex];
      const compressedBase64 = await compressImageToBase64(file);
      const blob = await base64ToBlob(compressedBase64);
      const publicUrl = await uploadToSupabaseStorage(blob, file.name);

      const dbSlots = ["main_image_url", "front_image_url", "side_image_url", "back_image_url", "top_image_url"];
      const localSlots = ["imgManual", "imgFront", "imgSide", "imgBack", "imgTop"];
      let emptyDbSlot = "";
      let emptyLocalSlot = "";
      for (let i = 0; i < localSlots.length; i++) {
        if (!product[localSlots[i] as keyof Product]) {
          emptyDbSlot = dbSlots[i];
          emptyLocalSlot = localSlots[i];
          break;
        }
      }

      if (!emptyDbSlot) {
        throw new Error("No empty image slots left for this product.");
      }

      const updates = { [emptyDbSlot]: publicUrl };
      await db.updateProduct(product.id, updates);
      
      setAllDbProducts(prev => prev.map(p => p.id === product.id ? { ...p, [emptyLocalSlot]: publicUrl } : p));
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, [emptyLocalSlot]: publicUrl } : p));
      setSolarProducts(prev => prev.map(p => p.id === product.id ? { ...p, [emptyLocalSlot]: publicUrl } : p));
      setBulkCompletedCount(prev => prev + 1);
      
      if (currentBulkIndex < bulkPhotos.length - 1) {
        setCurrentBulkIndex(prev => prev + 1);
        setBulkTagSearchTerm("");
        setBulkStatusMsg("");
      } else {
        setBulkStatusMsg(`✅ All ${bulkCompletedCount + 1} photos saved!`);
      }
    } catch (err: any) {
      console.error("Bulk upload error:", err);
      setBulkStatusMsg(`❌ Failed: ${err.message}`);
    } finally {
      setIsBulkUploading(false);
    }
  };

  const handleCsvImport = async (mode: "replace" | "append" = "replace") => {
    if (!csvText.trim()) {
      setCsvStatus("Please enter CSV sheet text.");
      return;
    }

    try {
      const rows = parseCsvRow(csvText);
      const importedProducts: Product[] = [];
      
      rows.forEach((cols, i) => {
        if (i === 0 || cols.length < 2) return; // skip header or empty rows
        
        // If the first column is a pure number or if the header has "No.", we assume shifted cols
        const isShifted = !isNaN(Number(cols[0]?.trim())) || rows[0][0]?.toLowerCase().startsWith("no");
        const offset = isShifted ? 1 : 0;
        const displayOrder = isShifted ? cols[0]?.trim() : String(i);

        if (cols.length >= 6 + offset) {
          const rawCat = cols[2 + offset]?.trim().toLowerCase() || "laptops";
          // determine a simpler category string for filtering
          let mappedCat = "laptops";
          if (rawCat.includes("printer") || rawCat.includes("copier")) mappedCat = "printers";
          if (rawCat.includes("desktop") || rawCat.includes("all-in-one")) mappedCat = "desktops";
          if (rawCat.includes("solar") || rawCat.includes("inverter") || rawCat.includes("battery") || rawCat.includes("ups") || rawCat.includes("stabilizer")) mappedCat = "solar";

          importedProducts.push({
            id: `csv-${displayOrder}`, // Unique ID for this row to allow merging
            displayOrder: displayOrder,
            brand: cols[0 + offset]?.trim() || "HITECH",
            pn: cols[1 + offset]?.trim() || "—",
            cat: mappedCat,
            n: cols[2 + offset]?.trim() || "Imported Product", // Use the original category as product name/family
            desc: cols[3 + offset]?.trim() || "Imported from CSV Sheet",
            bullets: cols[4 + offset]?.trim() || "",
            sp: cols[5 + offset]?.trim() || "Imported Specifications",
            price: cols[6 + offset]?.trim() || "CALL",
            assuranceLayer: cols[7 + offset]?.trim() || "No",
            assuranceText: cols[8 + offset]?.trim() || "",
            laggardLayer: cols[9 + offset]?.trim() || "No",
            laggardPromoText: cols[10 + offset]?.trim() || "",
            imgManual: cols[11 + offset]?.trim() || "",
            imgFront: cols[12 + offset]?.trim() || "",
            imgSide: cols[13 + offset]?.trim() || "",
            imgBack: cols[14 + offset]?.trim() || "",
            imgTop: cols[15 + offset]?.trim() || "",
            imgVideo: cols[16 + offset]?.trim() || "",
            stock: cols[17 + offset]?.trim() || "In Stock",
            staffNotes: cols[18 + offset]?.trim() || "",
            searchKeywords: cols[19 + offset]?.trim() || "",
            color: cols[20 + offset]?.trim() || "",
            needsVerification: cols[21 + offset]?.trim() || "No",
            floorDisplay: cols[22 + offset]?.trim() || "No",
            promo: cols[18 + offset]?.trim() === "PROMO", 
            newp: cols[18 + offset]?.trim() === "NEW" 
          });
        }
      });

      if (importedProducts.length > 0) {
        setCsvStatus(`Saving ${importedProducts.length} items to Supabase storage...`);
        try {
           // Fetch all existing products for "hitech" to map row_numbers & product_codes to real DB ids
           const { data: existingDbProducts } = await supabase
             .from("products")
             .select("id, row_number, product_code")
             .eq("client_id", "hitech");

           const dbMapByRow = new Map<number, number>();
           const dbMapByCode = new Map<string, number>();
           if (existingDbProducts) {
             existingDbProducts.forEach((item: any) => {
               if (item.row_number) dbMapByRow.set(Number(item.row_number), Number(item.id));
               if (item.product_code) dbMapByCode.set(String(item.product_code).trim(), Number(item.id));
             });
           }

           const mappedProducts = importedProducts.map(p => {
             const rowNum = p.displayOrder ? Number(p.displayOrder) : undefined;
             const prodCode = p.pn ? String(p.pn).trim() : undefined;
             
             let existingId: number | undefined = undefined;
             if (prodCode && prodCode !== "—" && prodCode !== "-" && dbMapByCode.has(prodCode)) {
               existingId = dbMapByCode.get(prodCode);
             } else if (rowNum && dbMapByRow.has(rowNum)) {
               existingId = dbMapByRow.get(rowNum);
             }

             return {
               id: existingId,
               client_id: "hitech",
               row_number: rowNum,
               brand: p.brand,
               product_code: p.pn,
               category: p.cat,
               description_headline: p.n,
               extra_details: p.desc,
               description_bullets: p.bullets,
               technical_specs: p.sp,
               price: p.price,
               assurance_layer: p.assuranceLayer === "Yes" || p.assuranceLayer === "true",
               assurance_text: p.assuranceText,
               laggard_layer: p.laggardLayer === "Yes" || p.laggardLayer === "true",
               laggard_promo_text: p.laggardPromoText,
               main_image_url: p.imgManual,
               front_image_url: p.imgFront,
               side_image_url: p.imgSide,
               back_image_url: p.imgBack,
               top_image_url: p.imgTop,
               video_url: p.imgVideo,
               stock_status: p.stock,
               staff_notes: p.staffNotes,
               search_keywords: p.searchKeywords,
               color_variant: p.color,
               needs_verification: p.needsVerification === "Yes",
               floor_display: p.floorDisplay === "Yes",
               show_in_sale_room: !!p.promo,
               show_in_seasonal_promo: !!p.newp
             };
           });

           let finalProducts = mappedProducts;
           let skippedCount = 0;
           
           if (mode === "append") {
             finalProducts = mappedProducts.filter(p => !p.id);
             skippedCount = mappedProducts.length - finalProducts.length;
           }

           const productsToUpsert = finalProducts.map(p => {
             const copy = { ...p };
             if (copy.id === undefined || copy.id === null) {
               delete copy.id;
             }
             return copy;
           });

           if (productsToUpsert.length > 0) {
             const { error } = await supabase
               .from("products")
               .upsert(productsToUpsert);
             if (error) throw error;
           }
           
           // Fetch the updated list of products from DB to get the new real IDs assigned to them
           const supabaseProducts = await db.fetchProducts();
           if (supabaseProducts && supabaseProducts.length > 0) {
             const mapped = supabaseProducts.map((p: any) => ({
               id: String(p.id),
               displayOrder: String(p.row_number),
               brand: p.brand || "HITECH",
               pn: p.product_code || "",
               cat: p.category || "laptops",
               n: p.description_headline || "Imported Product",
               desc: p.extra_details || p.description_bullets || "",
               bullets: p.description_bullets || "",
               sp: p.technical_specs || "",
               price: p.price || "CALL",
               assuranceLayer: p.assurance_layer ? "Yes" : "No",
               assuranceText: p.assurance_text || "",
               laggardLayer: p.laggard_layer ? "Yes" : "No",
               laggardPromoText: p.laggard_promo_text || "",
               imgManual: p.main_image_url || "",
               imgFront: p.front_image_url || "",
               imgSide: p.side_image_url || "",
               back_image_url: p.back_image_url || "",
               top_image_url: p.top_image_url || "",
               imgVideo: p.video_url || "",
               stock: p.stock_status || "In Stock",
               staffNotes: p.staff_notes || "",
               searchKeywords: p.search_keywords || "",
               color: p.color_variant || "",
               needsVerification: p.needs_verification ? "Yes" : "No",
               floorDisplay: p.floor_display ? "Yes" : "No",
               promo: p.show_in_sale_room || false,
               newp: p.show_in_seasonal_promo || false
             }));

             const laptopPrinters = mapped.filter((p: any) => ["laptops", "printers", "desktops"].includes(p.cat));
             setProducts(laptopPrinters);
           } else {
             setProducts(importedProducts);
           }
           
           setCurrentPreset("LAST IMPORTED SHEET");
           if (mode === "append") {
             setCsvStatus(`✅ Added ${finalProducts.length} new items. Skipped ${skippedCount} existing items.`);
           } else {
             setCsvStatus(`✅ Data saved successfully! All products and images are stored permanently.`);
           }
        } catch (err: any) {
           console.error("Supabase sheet save error:", err);
           setCsvStatus("❌ Failed to save data: " + (err.message || err.code || JSON.stringify(err)));
        }
      } else {
        setCsvStatus("Could not parse any valid rows. Ensure format matches the template.");
      }
    } catch (err: any) {
      setCsvStatus("Error parsing CSV: " + err.message);
    }
  };

  const PresetSelector = () => (
    <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)] mb-4">
      <h4 className="font-bold text-xs text-[var(--yl)] uppercase mb-3 flex items-center gap-2">
        <RefreshCw className="w-3.5 h-3.5" /> PRESETS
      </h4>
      <div className="grid grid-cols-2 gap-2">
        {[
          { id: "DEFAULT", label: "DEFAULT", sub: "131-155", color: "text-blue-400", border: "border-blue-500/30" },
          { id: "NEW ARRIVALS", label: "NEW ARRIVALS", sub: "1031-1047", color: "text-red-400", border: "border-red-500/30" },
          { id: "PROMO HIGH", label: "PROMO HIGH", sub: "DEALS", color: "text-orange-400", border: "border-orange-500/30" },
          { id: "SEASONAL DEALS", label: "SEASONAL", sub: "DEALS", color: "text-amber-400", border: "border-amber-500/30" },
          { id: "WORKBOOK DISPLAY", label: "WORKBOOK DISPLAY", sub: "(CSV Data)", color: "text-purple-400", border: "border-purple-500/30" },
          { id: "LAST IMPORTED SHEET", label: "LAST IMPORTED", sub: "SHEET", color: "text-emerald-400", border: "border-emerald-500/30" }
        ].map(preset => {
          const customList = customPresets[preset.id];
          const customSub = customList && customList.length > 0
            ? (() => {
                const nums = customList.map(Number).filter(n => !Number.isNaN(n)).sort((a, b) => a - b);
                if (nums.length > 1 && nums[nums.length - 1] - nums[0] + 1 === nums.length) {
                  return `${nums[0]}-${nums[nums.length - 1]}`;
                }
                return `${customList.length} Items`;
              })()
            : preset.sub;
          const isSingleSelected = manualRoomPreset[currentRoom] === preset.id;
          return (
          <button
            key={preset.id}
            onClick={() => {
              setCurrentPreset(preset.id as any);
              if (customPresets[preset.id]) {
                setDisplayFloorSelection(customPresets[preset.id]);
                localStorage.setItem("ht_display_floor_config", JSON.stringify(customPresets[preset.id]));
              } else if (preset.id === "DEFAULT") {
                const defSelection = Array.from({ length: 25 }, (_, i) => String(131 + i));
                setDisplayFloorSelection(defSelection);
                localStorage.setItem("ht_display_floor_config", JSON.stringify(defSelection));
              } else if (preset.id === "NEW ARRIVALS") {
                const newArrSelection = Array.from({ length: 17 }, (_, i) => String(1031 + i));
                setDisplayFloorSelection(newArrSelection);
                localStorage.setItem("ht_display_floor_config", JSON.stringify(newArrSelection));
              } else if (preset.id === "LAST IMPORTED SHEET") {
                const impSelection = Array.from({ length: 155 }, (_, i) => String(1 + i));
                setDisplayFloorSelection(impSelection);
                localStorage.setItem("ht_display_floor_config", JSON.stringify(impSelection));
              }
            }}
            className={`p-2 rounded-lg border flex flex-col items-center justify-center text-center relative ${isSingleSelected ? "bg-slate-800 shadow-inner " + preset.border : "bg-slate-950 border-slate-800"}`}
          >
            <span className={`text-[10px] font-black tracking-wider ${preset.color}`}>{preset.label}</span>
            <span className="text-[8px] text-[var(--mu)] font-mono mt-0.5">
               {customSub}
            </span>
            {isSingleSelected && (
              <div 
                className="absolute top-1 right-1 p-1 bg-slate-700/50 rounded hover:bg-slate-600 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingPreset(preset.id);
                }}
              >
                <Settings className="w-3 h-3 text-slate-300" />
              </div>
            )}
          </button>
          );
        })}
      </div>
      
      {/* Preset Editor Modal */}
      <AnimatePresence>
        {editingPreset && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1050] bg-[#1a2a4a]/80 flex items-center justify-center p-4 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ y: 20, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: 0.95 }}
              className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                <h3 className="font-bold text-white uppercase tracking-wider flex items-center gap-2 text-sm">
                  <Settings className="w-4 h-4 text-[var(--yl)]" />
                  Edit Preset: {editingPreset}
                </h3>
                <button onClick={() => setEditingPreset(null)} className="text-slate-400 hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-5">
                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-2 block">Current Numbers:</label>
                  <div className="flex flex-wrap gap-2 bg-slate-950 p-3 rounded-lg border border-slate-800 min-h-[100px] content-start shadow-inner max-h-48 overflow-y-auto">
                    {editingNumbers.map((num, i) => (
                      <div key={`${num}-${i}`} className="bg-slate-800 border border-slate-700 rounded flex items-center overflow-hidden group">
                        <span className="px-2 py-1 text-xs font-mono text-slate-200">{num}</span>
                        <button 
                          onClick={() => setEditingNumbers(prev => prev.filter((_, idx) => idx !== i))}
                          className="px-1.5 py-1 bg-slate-800 text-slate-500 hover:bg-red-500 hover:text-white transition-colors border-l border-slate-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    {editingNumbers.length === 0 && (
                      <span className="text-slate-500 text-xs italic">No numbers in this preset.</span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-2 block">Add Numbers:</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newNumbersInput}
                      onChange={(e) => setNewNumbersInput(e.target.value)}
                      placeholder="e.g. 45, 46, 131-135"
                      className="flex-1 bg-slate-950 border border-slate-800 rounded px-3 py-2 text-white text-sm outline-none focus:border-blue-500 transition-colors font-mono"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddNumbers();
                      }}
                    />
                    <button 
                      onClick={handleAddNumbers}
                      className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white px-4 py-2 rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1.5">Enter comma-separated numbers or ranges (e.g., 45, 46, 50-55)</p>
                </div>
              </div>

              <div className="p-4 border-t border-slate-800 bg-slate-950 flex gap-2">
                <button 
                  onClick={async () => {
                    const newPresets = { ...customPresets, [editingPreset]: editingNumbers };
                    setCustomPresets(newPresets);
                    localStorage.setItem("ht_custom_presets", JSON.stringify(newPresets));
                    setEditingPreset(null);
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded text-xs font-bold uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Save className="w-4 h-4" /> Save Preset
                </button>
                <button 
                  onClick={() => setEditingPreset(null)}
                  className="px-6 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded text-xs font-bold uppercase tracking-wider border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  // Render repair stage dots
  const getStageDotClass = (currentStatus: string, stage: string, index: number, list: string[]) => {
    const activeIndex = list.indexOf(currentStatus);
    if (activeIndex === index) return "bg-[var(--yl)] border-2 border-white scale-125";
    if (activeIndex > index) return "bg-[var(--gr)]";
    return "bg-slate-700";
  };

  if (publicInviteCode) {
    return (
      <CoopInvitePublicPage
        inviteCode={publicInviteCode}
        onExitToStore={() => {
          if (typeof window !== "undefined") {
            window.history.replaceState({}, "", "/");
          }
          setPublicInviteCode(null);
        }}
      />
    );
  }

  return (
    <>
      <style>{`
        :root {
          --rd: ${theme.primary} !important;
          --yl: ${theme.accent} !important;
          --dk: ${theme.bg} !important;
        }
      `}</style>
      <div id="app" className="flex flex-col min-h-screen text-[var(--cr)] overflow-x-hidden font-sans bg-[var(--dk)]">
      
      {!inStore ? (
        // 3.3 Landing Page - Editorial Aesthetic
        <div className="flex flex-col justify-between flex-grow p-6 bg-[var(--dk)] touch-auto">
          
          <div className="pt-8">
            <div className="flex justify-between items-center gap-3 border-b-4 border-[#1a2a4a] pb-4 mb-6">
              <div className="flex flex-col items-start text-left min-w-0">
                <span className="text-[9px] sm:text-[10px] font-bold tracking-[0.2em] sm:tracking-[0.35em] uppercase mb-1.5 opacity-60 font-sans leading-tight">
                  COMPUTER & SOLAR ELECTRONICS HUB
                </span>
                <HitechLogo size="lg" />
              </div>
              <div className="flex flex-col text-right shrink-0">
                <span className="text-[11px] sm:text-xs font-serif italic text-black whitespace-nowrap">v.2.40 Beta</span>
              </div>
            </div>

            {/* Graceful Unrecognized Tenant URL Notice */}
            {tenantUrlNotice && (
              <div className="mb-4 p-3.5 bg-amber-950/90 border border-amber-600/80 text-amber-200 rounded-xl text-xs flex items-center justify-between gap-3 shadow-md">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span className="leading-snug">{tenantUrlNotice}</span>
                </div>
                <button 
                  onClick={() => setTenantUrlNotice("")}
                  className="p-1 hover:bg-amber-900/60 rounded text-amber-300 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            
            <motion.p
              initial={{ y: 15, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-left text-xs font-serif italic text-slate-800 leading-relaxed max-w-sm mb-4"
            >
              HiTech Distributors is an authorized distributor of HP, Dell, and certified solar solutions. We supply computers, laptops, printers, solar equipment, UPS/inverters, networking, CCTV, cameras, phones & tablets & accessories and computer accessories — including inks, toners, cables, and spare parts. We also offer professional repairs, diagnostics, and customer support for all your office technology needs. Built for performance, reliability, and innovation.
            </motion.p>
            
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.7 }}
              transition={{ delay: 0.4 }}
              className="text-left text-[9px] tracking-[2px] text-red-700 uppercase font-bold font-mono"
            >
              Active Deployment: Lagos/Warri SFO_92
            </motion.p>
            
            {/* Partner Badges */}
            <div className="flex gap-2 mt-4 flex-wrap">
              {Object.entries(partnerAds).filter(([brand, isVisible]) => isVisible).map(([brand]) => (
                <span key={brand} className="px-2.5 py-1 text-[9px] font-bold text-white uppercase tracking-wider bg-slate-800 rounded shadow-sm border border-slate-700">
                  {brand}
                </span>
              ))}
            </div>

            {/* HubTenant & HubAlly Discovery Section */}
            <div className="mt-4 flex flex-col gap-2.5">
              <p className="text-[11px] text-center text-slate-700 font-semibold uppercase tracking-wider px-2 flex items-center justify-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-600" />
                <span>Discover our tenant spaces — tap to explore</span>
              </p>
              
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setShowTenantDirectory(true)}
                  className="relative overflow-hidden rounded-xl h-16 border-2 border-emerald-500/60 shadow-[0_4px_15px_rgba(16,185,129,0.3)] group cursor-pointer text-left transition-all active:scale-[0.98]"
                >
                  <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=400&q=80" alt="HubTenant" className="absolute inset-0 w-full h-full object-cover brightness-50 group-hover:scale-105 transition-transform" />
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-emerald-950/85 to-emerald-900/70 group-hover:bg-emerald-900/60 transition-colors p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center border-2 border-white/30 shadow-md flex-shrink-0">
                        <Store className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider drop-shadow-md">
                          HubTenant
                        </h3>
                        <span className="text-[8px] text-emerald-300 font-mono font-bold uppercase tracking-wider block">
                          Explore Stores
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                <button 
                  onClick={() => setShowAllyDirectory(true)}
                  className="relative overflow-hidden rounded-xl h-16 border-2 border-blue-500/50 shadow-[0_4px_15px_rgba(37,99,235,0.25)] group cursor-pointer text-left transition-all active:scale-[0.98]"
                >
                  <img src="https://images.unsplash.com/photo-1556761175-5973dc0f32b7?auto=format&fit=crop&w=400&q=80" alt="HubAlly" className="absolute inset-0 w-full h-full object-cover brightness-50 group-hover:scale-105 transition-transform" />
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-blue-950/85 to-blue-900/70 group-hover:bg-blue-900/60 transition-colors p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center border-2 border-white/30 shadow-md flex-shrink-0">
                        <Handshake className="w-4 h-4 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xs font-black text-white uppercase tracking-wider drop-shadow-md">
                          HubAlly
                        </h3>
                        <span className="text-[8px] text-blue-300 font-mono font-bold uppercase tracking-wider block">
                          Partnerships
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* HiTech Distributors Storefront Facade - Styled with a beautiful glowing dark blue border */}
          <div className="my-6 overflow-hidden rounded-xl border-2 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)] relative h-[220px] bg-slate-900 flex justify-center items-center">
            <img
              src={storefrontImage}
              alt="HiTech Distributors Facade"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center brightness-95 hover:brightness-100 transition-all duration-300"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                const primaryFallback = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80";
                if (target.src !== primaryFallback) {
                  target.src = primaryFallback;
                }
              }}
            />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent p-3 pt-8 flex justify-between items-end">
              <div>
                <span className="text-[8px] font-bold uppercase tracking-widest text-blue-400 bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800/50">Flagship Outlet</span>
                <h4 className="text-xs font-black uppercase text-white mt-1">HiTech Distributors</h4>
              </div>
              <span className="text-[9px] font-mono text-slate-300 bg-slate-950/80 px-2 py-0.5 rounded">Nigeria</span>
            </div>
          </div>

          <div className="flex flex-col gap-4 pb-6">
            <div className="flex flex-wrap gap-1.5 justify-start py-2">
              {["Laptops", "Printers", "☀ Solar Hub", "Desktops", "CCTV", "Repairs"].map((tag, idx) => (
                <span key={idx} className="text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 border border-[#1a2a4a] bg-white text-black">
                  {tag}
                </span>
              ))}
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => { setInStore(true); setCurrentRoom("showroom"); }}
              className="w-full py-4 bg-[#1a2a4a] text-white font-bold uppercase tracking-widest text-xs border-2 border-[#1a2a4a] hover:bg-white hover:text-black transition-all shadow-[4px_4px_0px_0px_rgba(26,42,74,1)] hover:shadow-none cursor-pointer"
            >
              Enter Showroom →
            </motion.button>

            {/* Active Session Tenant Resume Card */}
            {enteredTenant && (
              <div className="p-3.5 bg-emerald-950/90 border-2 border-emerald-500/60 rounded-xl flex items-center justify-between gap-3 shadow-lg">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-600/30 border border-emerald-400 flex items-center justify-center flex-shrink-0">
                    <Store className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="truncate">
                    <span className="text-xs font-black text-white block truncate">
                      Your Active Merchant: <strong className="text-emerald-300">{enteredTenant.tenant_name}</strong>
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono">
                      Promo Code: {enteredTenant.referral_code}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setActiveTenantSpace(enteredTenant);
                    setInStore(true);
                  }}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow-md transition-all flex-shrink-0 cursor-pointer"
                >
                  <span>Enter Storefront</span>
                  <span>→</span>
                </button>
              </div>
            )}

            {/* Enter Tenant ID Flow */}
            <div className="mt-4 p-4 border-2 border-emerald-600/40 bg-slate-900/95 rounded-xl shadow-lg text-slate-200 select-text touch-auto">
              <h4 className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-400"/> Enter Tenant ID
              </h4>
              <p className="text-[11px] text-slate-300 mb-3 leading-relaxed">
                Have a merchant or field agent code? Enter it below to visit their personalized storefront.
              </p>
              <div className="flex flex-col gap-2 w-full">
                <input 
                  type="text" 
                  value={tenantEntryCode}
                  onChange={(e) => {
                    setTenantEntryCode(e.target.value.toUpperCase());
                    if (tenantCodeError) setTenantCodeError("");
                  }}
                  placeholder="Enter your referral code"
                  className="w-full min-w-0 box-border bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-white uppercase focus:border-emerald-500 focus:outline-none placeholder-slate-500 tracking-wider"
                  onKeyDown={async (e) => {
                    if (e.key === "Enter") {
                      const code = tenantEntryCode.trim().toUpperCase();
                      if (!code) return;
                      const outcome = await openTenantByCodeFast(code, 'referral');
                      if (outcome === 'found') {
                        setTenantEntryCode("");
                        setTenantCodeError("");
                      } else if (outcome === 'not_found') {
                        setTenantCodeError(`Referral code "${code}" not found.`);
                      } else {
                        setTenantCodeError("Could not open the storefront. Check your connection and try again.");
                      }
                    }
                  }}
                />
                <button 
                  onClick={async () => {
                    const code = tenantEntryCode.trim().toUpperCase();
                    if (!code) return;
                    const outcome = await openTenantByCodeFast(code, 'referral');
                    if (outcome === 'found') {
                      setTenantEntryCode("");
                      setTenantCodeError("");
                    } else if (outcome === 'not_found') {
                      setTenantCodeError(`Referral code "${code}" not found.`);
                    } else {
                      setTenantCodeError("Could not open the storefront. Check your connection and try again.");
                    }
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2 rounded-lg text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-md"
                >
                  Verify & Enter
                </button>
              </div>

              {tenantCodeError && (
                <div className="mt-2.5 p-2.5 bg-red-950/80 border border-red-800 text-red-300 rounded text-[11px] font-mono flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                  <span>{tenantCodeError}</span>
                </div>
              )}
              <div className="mt-3 pt-2.5 border-t border-slate-800 flex flex-wrap justify-between items-center gap-2 text-[10px]">
                <span className="text-slate-400">Rented space owner?</span>
                <button
                  onClick={() => {
                    setTenantSelfServiceInitialTenant(null);
                    setShowTenantSelfService(true);
                  }}
                  className="text-emerald-400 hover:text-emerald-300 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Lock className="w-3 h-3 text-emerald-400" />
                  <span>Owner Access (Direct PIN)</span>
                  <span>→</span>
                </button>
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex flex-wrap justify-between items-center gap-2 text-[10px]">
                <span className="text-slate-400">Partner cooperative?</span>
                <button
                  type="button"
                  onClick={() => setShowCoopDesk(true)}
                  className="text-amber-300 hover:text-amber-200 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Building2 className="w-3 h-3 text-amber-300" />
                  <span>Cooperative Desk</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <p className="text-[9px] text-slate-500 font-mono tracking-wider uppercase text-center mt-2">
              {STORE.addr} · {STORE.phone}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 mt-2">
              <button 
                onClick={() => setShowGuide(true)}
                className="text-blue-500 text-xs font-bold hover:text-blue-400 transition-colors cursor-pointer"
              >
                ℹ️ How to Use the Hublet
              </button>
              <button
                type="button"
                onClick={() => {
                  setCoopMyRequestPrefill("");
                  setShowCoopMyRequest(true);
                }}
                className="text-amber-400 text-xs font-bold hover:text-amber-300 transition-colors cursor-pointer underline"
              >
                Check my cooperative request
              </button>
              <button
                type="button"
                onClick={() => setShowCheckMyInvite(true)}
                className="text-amber-300 text-xs font-bold hover:text-amber-200 transition-colors cursor-pointer underline"
              >
                Check my invite
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Main App Experience
        <div className="ht-legacy-shell flex flex-col flex-grow bg-[var(--dk)]">
          
          {/* Dual Navigation — Complementary Top Navigation Bar (inStore only) */}
          <HubletTopNav
            currentRoom={currentRoom}
            searchQuery={shopSearchQuery}
            onSearchChange={(q) => {
              setShopSearchQuery(q);
              if (currentRoom !== "showroom" && q.trim().length > 0) {
                setCurrentRoom("showroom");
              }
            }}
            onSearchSubmit={(q) => {
              setShopSearchQuery(q);
              setCurrentRoom("showroom");
              window.setTimeout(() => {
                document
                  .getElementById("shop-full-catalogue")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 80);
            }}
            onBack={handleBack}
            onGoHome={() => setInStore(false)}
            onGoShop={() => {
              setActiveCategory(null);
              setCurrentRoom("showroom");
            }}
            onOpenInvoice={() => setCurrentRoom("invoice")}
            onOpenGuide={() => setShowGuide(true)}
            onOpenOwnerAccess={() => {
              setTenantSelfServiceInitialTenant(null);
              setShowTenantSelfService(true);
            }}
            onOpenStaffRoom={() => setCurrentRoom("staff")}
            onOpenManagerHub={() => setCurrentRoom("manager")}
            onOpenCoopRequestCheck={() => {
              setCoopMyRequestPrefill("");
              setShowCoopMyRequest(true);
            }}
            onOpenInviteCheck={() => setShowCheckMyInvite(true)}
            cartCount={cart.length}
            enteredTenant={enteredTenant}
            activeTenantSpace={activeTenantSpace}
            onReturnToTenant={() => {
              if (enteredTenant) {
                setActiveTenantSpace(enteredTenant);
                setInStore(true);
              }
            }}
            hitechSession={hitechSession}
            authenticatedMerchantSession={authenticatedMerchantSession}
          />

          {/* Single small showroom referral banner (in-memory only for this visit) */}
          {enteredTenant && !activeTenantSpace && (
            <div className="w-full bg-[#071B3A] border-b border-amber-400/50 px-4 py-1.5 flex items-center justify-center gap-2 text-center z-30">
              <p className="text-xs font-semibold text-white truncate">
                Browsing with {enteredTenant.tenant_name}&apos;s code{" "}
                <strong className="font-mono text-amber-300">{enteredTenant.referral_code}</strong>
              </p>
            </div>
          )}

          {/* Dynamic Room Content */}
          <main
            className={`content-area flex-grow overflow-y-auto mx-auto w-full ${
              currentRoom === "showroom"
                ? "max-w-7xl px-3 sm:px-6 lg:px-8 py-4"
                : "max-w-[430px] p-4"
            }`}
          >
            
            {/* Showroom Room — Redesigned Internal Electronics Shop */}
            {currentRoom === "showroom" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <InternalShop
                  products={products}
                  displayedProducts={displayedProducts}
                  solarProducts={displayedSolarProducts}
                  activeCategory={activeCategory}
                  onSelectCategory={(catId) => setActiveCategory(catId)}
                  onOpenSolar={() => setCurrentRoom("solar")}
                  onAddToCart={addToCart}
                  onViewProduct={handleViewProduct}
                  onAskCoop={handleOpenCoopRequest}
                  onOpenInvoice={() => setCurrentRoom("invoice")}
                  cartCount={cart.length}
                  getDisplayPrice={getDisplayPrice}
                  storefrontImage={storefrontImage}
                  storeAddr={STORE.addr}
                  managerAvailable={managerAvailable}
                  currentPreset={currentPreset}
                  presetSlot={<PresetSelector />}
                  searchQuery={shopSearchQuery}
                  onSearchQueryChange={setShopSearchQuery}
                  hideDuplicateTopControls={true}
                />
              </motion.div>
            )}

            {/* Display Floor Room */}
            {currentRoom === "display" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Display Floor! This room mirrors our physical store layout. The products shown here are exactly what you'll find on our actual shop floor. Each card has a number (#1 to #42) to help you identify products quickly." />
                <PresetSelector />
                <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-950 border border-[var(--border)] text-center relative overflow-hidden shadow-2xl">
                  <div className="absolute top-0 right-0 p-3 text-emerald-400">
                    <SparklesIcon className="w-5 h-5 animate-pulse" />
                  </div>
                  <h3 className="text-[var(--yl)] font-bold mb-1">Display Floor Highlights</h3>
                  <p className="text-[11px] text-[var(--mu)] mb-2">Virtual interactive showroom display stand. Tap any product to view premium live specifications.</p>
                  <p className="text-[10px] text-white bg-slate-800/50 p-2 rounded border border-slate-700/50 inline-block font-medium">💡 Tap any preset above to change the view.</p>
                </div>

                <div className="flex flex-col gap-4">
                  {displayedProducts.slice(0, 42).map((p, index) => (
                    <ProductCard key={p.id} p={p} index={products.indexOf(p)} onAdd={addToCart} onView={handleViewProduct} onAskCoop={handleOpenCoopRequest} displayPrice={getDisplayPrice(p)} />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Hit Deals Room */}
            {currentRoom === "deals" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6">
                <Teleprompter text="Welcome to Hot Deals! Don't miss out on our best promotions and discounts. These products are available at special prices. Act fast — these deals won't last long!" />
                <PresetSelector />
                <div className="p-6 bg-[#1a2a4a] border-4 border-[#1a2a4a] mb-2 shadow-[8px_8px_0px_0px_rgba(26,42,74,1)]">
                  <h3 className="text-white font-black uppercase tracking-tighter text-2xl flex items-center gap-2 mb-2">
                    <Tag className="w-6 h-6 text-red-500" /> Active Flash Deals
                  </h3>
                  <p className="text-xs font-mono tracking-widest uppercase text-white">Exclusive promotional flash discounts. Claim to reserve on WhatsApp before stock finishes.</p>
                </div>

                <div className="flex flex-col gap-4">
                  {displayedProducts.filter(p => p.promo).map((p, index) => (
                    <ProductCard key={p.id} p={p} index={products.indexOf(p)} onAdd={addToCart} onView={handleViewProduct} onAskCoop={handleOpenCoopRequest} displayPrice={getDisplayPrice(p)} />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Price List Room (Live Price-Sheet) */}
            {currentRoom === "livesheet" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3">
                <Teleprompter text="Welcome to the Complete Price List! View our full product catalogue with all prices. Use the search bar to find specific products, or filter by category. This list is updated live from our Google Sheets data." />
                <PresetSelector />
                <div className="p-3 rounded-xl bg-slate-900 border border-[var(--border)] flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--yl)]">Complete Live Price Sheet</h3>
                    <p className="text-[10px] text-[var(--mu)] font-mono">Current Preset: {currentPreset}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs bg-slate-800 px-2 py-1.5 rounded border border-slate-700">
                    <Sliders className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-[10px] text-slate-300 uppercase">{currentPreset}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <div className="flex border-b border-slate-800 pb-2 text-[10px] uppercase tracking-wider text-[var(--mu)] font-mono">
                    <span className="w-2/3">Item Details</span>
                    <span className="w-1/3 text-right">Live Price</span>
                  </div>
                  {displayedProducts.map(p => (
                    <div key={p.id} className="flex justify-between items-center py-1.5 border-b border-slate-800/40 hover:bg-slate-900/30 px-1 cursor-pointer rounded"
                         onClick={() => handleViewProduct(p)}>
                      <div className="min-w-0 w-2/3 pr-2">
                        <p className="font-bold text-xs text-slate-200 truncate">{p.n}</p>
                        <p className="text-[9px] text-[var(--mu)] truncate font-mono">{p.sp}</p>
                      </div>
                      <div className="price w-1/3 text-right font-mono font-bold text-[#1a1a2e] text-xs">
                        {getDisplayPrice(p)}
                      </div>
                    </div>
                  ))}

                  <div className="h-[2px] bg-slate-800 my-4" />
                  <p className="text-[10px] uppercase text-[#dc3545] font-mono tracking-wider">☀ Solar Hub Live Sheet</p>
                  
                  {displayedSolarProducts.map(s => (
                    <div key={s.id} className="flex justify-between items-center py-1.5 border-b border-slate-800/40 hover:bg-slate-900/30 px-1 cursor-pointer rounded"
                         onClick={() => handleViewProduct(s)}>
                      <div className="min-w-0 w-2/3 pr-2">
                        <p className="font-bold text-xs text-[#1a1a2e] truncate">{s.n}</p>
                        <p className="text-[9px] text-[#dc3545] truncate font-mono">{s.sp}</p>
                      </div>
                      <div className="price w-1/3 text-right font-mono font-bold text-[#1a1a2e] text-xs">
                        {getDisplayPrice(s)}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Gallery Room */}
            {currentRoom === "gallery" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Gallery! Browse through our product images to get a feel for what HiTech Distributors offers. Click any image to learn more. Prices are shown below each image to give you a quick reference. Enjoy exploring!" />
                
                <PresetSelector />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-blue-400 font-bold text-base flex items-center gap-2">
                    <Camera className="w-5 h-5" /> Media Gallery
                  </h3>
                  <p className="text-xs text-[var(--mu)] mb-3">Walkthrough pictures and visual catalog reviews of HiTech showroom.</p>
                  
                  <MediaUploadButton 
                    type="image" 
                    label="Upload Image to Gallery" 
                    onUploadSuccess={async (url) => {
                      const id = "img-" + Date.now().toString();
                      const payload = {
                        id,
                        title: "New Uploaded Photo",
                        caption: "User uploaded image",
                        url,
                        timestamp: new Date().toISOString()
                      };
                      const next = [payload, ...galleryImages];
                      setGalleryImages(next);
                      localStorage.setItem("ht_gallery_images", JSON.stringify(next));
                    }}
                  />
                </div>

                {/* Showroom Walkthrough Gallery displaying real-time Firestore galleryImages */}
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-white font-bold text-sm mb-3 flex items-center gap-2">
                    <Camera className="w-4 h-4 text-emerald-400" /> Showroom Walkthroughs & Uploads
                  </h3>
                  
                  {galleryImages && galleryImages.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {galleryImages.map((img: any, idx) => (
                        <div key={img.id || idx} className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden flex flex-col relative group">
                          <div className="h-44 bg-slate-900 flex items-center justify-center overflow-hidden relative">
                            <img src={img.url} alt={img.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" referrerPolicy="no-referrer" />
                            {img.id && (
                              <button 
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (confirm("Are you sure you want to delete this walkthrough photo?")) {
                                    const next = galleryImages.filter(g => g.id !== img.id);
                                    setGalleryImages(next);
                                    localStorage.setItem("ht_gallery_images", JSON.stringify(next));
                                  }
                                }}
                                className="absolute top-2 right-2 p-1.5 bg-red-600 hover:bg-red-500 text-white rounded-full shadow transition-colors z-10"
                                title="Delete Photo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="p-3 flex flex-col flex-grow bg-slate-950 text-slate-100">
                            <h4 className="font-bold text-xs text-white leading-tight mb-1">{img.title}</h4>
                            <p className="text-[10px] text-slate-400 leading-relaxed">{img.caption}</p>
                            <span className="text-[8px] font-mono text-slate-500 mt-2">
                              {img.timestamp ? new Date(img.timestamp).toLocaleDateString() : "Preset Walkthrough"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">No custom walkthrough photos uploaded yet.</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(() => {
                    try {
                      if (!displayedProducts || displayedProducts.length === 0) {
                        return (
                          <div className="col-span-full text-center py-12 text-slate-400 font-mono text-sm">
                            No products found in this preset selection.
                          </div>
                        );
                      }
                      return displayedProducts.map((p, index) => (
                        <GalleryCard 
                          key={p.id} 
                          product={p} 
                          index={index} 
                          total={displayedProducts.length} 
                          onView={handleViewProduct} 
                        />
                      ));
                    } catch (error) {
                      console.error("Gallery Render Error:", error);
                      return (
                        <div className="col-span-full text-center py-12 text-red-400 font-mono text-sm bg-red-950/20 border border-red-900 rounded-xl">
                          ⚠️ Unable to load gallery images at this moment.
                        </div>
                      );
                    }
                  })()}
                </div>
              </motion.div>
            )}

            {/* Video Gallery Room */}
            {currentRoom === "video" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Video Gallery! Watch product demos, staff introductions, and tutorials. Click any video to play." />
                
                {/* Header & Controls */}
                <div className="flex justify-between items-center bg-slate-900 p-4 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-3">
                    <Video className="w-6 h-6 text-red-500" />
                    <div>
                      <h3 className="text-white font-bold text-sm">VIDEO GALLERY</h3>
                      <p className="text-xs text-slate-400">Demos, tutorials, and more</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {staffIsLoggedIn && (
                      <button 
                        onClick={() => {
                          setEditingVideo(null);
                          setShowVideoForm(true);
                        }}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
                      >
                        <Plus className="w-4 h-4" /> Add Video
                      </button>
                    )}
                  </div>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input 
                    type="text" 
                    placeholder="Search videos by title or category..." 
                    value={videoSearch}
                    onChange={(e) => setVideoSearch(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-sm text-white rounded-lg pl-9 p-3 outline-none focus:border-red-500/50 transition-colors" 
                  />
                </div>

                {/* Video Form (Staff Only) */}
                {staffIsLoggedIn && showVideoForm && (
                  <div className="p-4 bg-slate-900 border border-emerald-900/30 rounded-xl flex flex-col gap-3">
                    <h4 className="font-bold text-emerald-400 text-xs uppercase flex justify-between items-center">
                      <span>{editingVideo ? "✏️ Edit Video" : "➕ Add New Video"}</span>
                      <button onClick={() => setShowVideoForm(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
                    </h4>
                    
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        const newVideo: VideoGalleryItem = {
                          id: editingVideo ? editingVideo.id : `vid_${Date.now()}`,
                          title: fd.get("title") as string,
                          description: fd.get("description") as string,
                          url: fd.get("url") as string,
                          thumbnailUrl: fd.get("thumbnailUrl") as string,
                          category: fd.get("category") as string,
                          timestamp: editingVideo ? editingVideo.timestamp : new Date().toISOString(),
                          views: editingVideo ? editingVideo.views : "0"
                        };
                        
                        const nextVideos = editingVideo 
                          ? galleryVideos.map(v => v.id === editingVideo.id ? newVideo : v)
                          : [newVideo, ...galleryVideos];
                        
                        setGalleryVideos(nextVideos);
                        localStorage.setItem("ht_gallery_videos", JSON.stringify(nextVideos));
                        
                        setShowVideoForm(false);
                        setEditingVideo(null);
                      }}
                      className="flex flex-col gap-3"
                    >
                      <input name="title" defaultValue={editingVideo?.title} required placeholder="Video Title *" className="w-full bg-slate-950 border border-slate-800 p-2 text-xs rounded text-white" />
                      <textarea name="description" defaultValue={editingVideo?.description} placeholder="Video Description (Optional)" className="w-full bg-slate-950 border border-slate-800 p-2 text-xs rounded text-white min-h-[60px]" />
                      <input name="url" defaultValue={editingVideo?.url} required placeholder="Video URL (YouTube, Vimeo, MP4) *" className="w-full bg-slate-950 border border-slate-800 p-2 text-xs rounded text-white font-mono" />
                      
                      <div className="flex gap-2">
                        <input name="thumbnailUrl" defaultValue={editingVideo?.thumbnailUrl} placeholder="Thumbnail Image URL (Optional)" className="flex-1 bg-slate-950 border border-slate-800 p-2 text-xs rounded text-white font-mono" />
                        <select name="category" defaultValue={editingVideo?.category || "Tutorial"} className="w-[140px] bg-slate-950 border border-slate-800 p-2 text-xs rounded text-white">
                          <option value="Tutorial">Tutorial</option>
                          <option value="Demo">Demo</option>
                          <option value="Manager's Address">Manager's Address</option>
                          <option value="Installation">Installation</option>
                          <option value="Maintenance">Maintenance</option>
                          <option value="General">General</option>
                        </select>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button type="submit" className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider">
                          {editingVideo ? "Update Video" : "Save Video"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Video Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {galleryVideos
                    .filter(v => 
                      v.title.toLowerCase().includes(videoSearch.toLowerCase()) || 
                      v.category.toLowerCase().includes(videoSearch.toLowerCase())
                    )
                    .map((vid) => (
                    <div key={vid.id} className="rounded-xl overflow-hidden border border-slate-800 bg-slate-900 shadow-lg group flex flex-col">
                      <div 
                        className="w-full h-36 bg-slate-950 flex items-center justify-center relative overflow-hidden cursor-pointer"
                        onClick={() => setPlayingVideo(vid)}
                      >
                        {vid.thumbnailUrl ? (
                          <img src={vid.thumbnailUrl} alt={vid.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80 group-hover:opacity-100" />
                        ) : (
                          <div className="w-full h-full bg-slate-900 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                            <Video className="w-10 h-10 text-slate-700" />
                          </div>
                        )}
                        
                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-transparent transition-colors">
                          <div className="w-12 h-12 bg-red-600/90 text-white rounded-full flex items-center justify-center pl-1 shadow-lg backdrop-blur-sm group-hover:scale-110 group-hover:bg-red-500 transition-all">
                            <Play className="w-5 h-5 fill-current" />
                          </div>
                        </div>
                        
                        <span className="absolute top-2 left-2 text-[9px] bg-[#1a2a4a] text-white px-2 py-0.5 rounded font-mono uppercase tracking-wider border border-blue-900/50">
                          {vid.category}
                        </span>
                      </div>
                      
                      <div className="p-3 flex flex-col flex-grow">
                        <h4 className="font-bold text-sm text-white leading-tight mb-1">{vid.title}</h4>
                        <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed mb-2 flex-grow">{vid.description}</p>
                        
                        <div className="flex justify-between items-end mt-auto pt-2 border-t border-slate-800">
                          <span className="text-[9px] text-slate-500 font-mono flex items-center gap-1">
                            📅 {new Date(vid.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                          </span>
                          
                          {staffIsLoggedIn && (
                            <div className="flex gap-2">
                              <button 
                                onClick={(e) => { e.stopPropagation(); setEditingVideo(vid); setShowVideoForm(true); }}
                                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                               <button 
                                onClick={(e) => { 
                                  e.stopPropagation(); 
                                  if (confirm("Delete this video?")) {
                                    const newVids = galleryVideos.filter(v => v.id !== vid.id);
                                    setGalleryVideos(newVids);
                                    localStorage.setItem("ht_gallery_videos", JSON.stringify(newVids));
                                  }
                                }}
                                className="p-1.5 bg-red-900/30 hover:bg-red-800/50 text-red-400 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {galleryVideos.filter(v => 
                      v.title.toLowerCase().includes(videoSearch.toLowerCase()) || 
                      v.category.toLowerCase().includes(videoSearch.toLowerCase())
                    ).length === 0 && (
                    <div className="col-span-1 sm:col-span-2 text-center py-12 bg-slate-900/50 border border-slate-800 rounded-xl border-dashed">
                      <Video className="w-10 h-10 text-slate-600 mx-auto mb-3 opacity-50" />
                      <p className="text-slate-400 text-sm font-medium">No videos found</p>
                      <p className="text-slate-500 text-xs mt-1">Try a different search term or add a new video.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Orders & Invoicing Room */}
            {currentRoom === "invoice" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to Orders & Invoicing! Review your selected items, generate an invoice, and view payment instructions. Once you pay, staff will issue your official receipt." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)] flex items-center justify-between">
                  <div>
                    <h3 className="text-red-500 font-bold text-base flex items-center gap-2" style={{ color: "#ef4444" }}>
                      <ShoppingCart className="w-5 h-5 text-red-500" /> 
                      <span className="text-red-500 font-bold">HiTech Invoice & Orders Desk</span>
                    </h3>
                    <p className="text-xs text-[var(--mu)]">Compile custom items, adjust quantities, review pricing, and generate invoices with automatic payment links.</p>
                  </div>
                  <button
                    onClick={() => setCurrentRoom("showroom")}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-red-500 hover:text-red-400 border border-red-900/60 text-xs font-bold uppercase rounded-lg transition-colors cursor-pointer flex-shrink-0"
                    style={{ color: "#ef4444" }}
                    title="Exit out to showroom"
                  >
                    Exit / Out
                  </button>
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-12 bg-[var(--dk2)] rounded-xl border border-[var(--border)]">
                    <ShoppingCart className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                    <p className="text-xs text-slate-400">Your shopping cart is currently empty.</p>
                    <div className="mt-4 flex gap-2 justify-center">
                      <button onClick={() => setCurrentRoom("showroom")} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border border-slate-700">
                        🛒 Browse to Showroom
                      </button>
                      <button onClick={() => setCurrentRoom("livesheet")} className="px-4 py-2 bg-[var(--bl)] hover:bg-blue-600 rounded-lg text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                        📊 Browse to Price List
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="p-3 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono">Invoice Items</p>
                      {cart.map(item => (
                        <div key={item.product.id} className="flex justify-between items-center border-b border-slate-800/50 pb-2">
                          <div className="min-w-0 pr-2">
                            <h4 className="font-bold text-xs text-slate-200 truncate">{item.product.n}</h4>
                            <p className="price text-[9px] text-[var(--mu)] font-mono">{getDisplayPrice(item.product)} x {item.quantity}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex items-center bg-slate-950 rounded border border-slate-800">
                              <button onClick={() => updateCartQty(item.product.id, -1)} className="p-1 text-slate-400 hover:text-white"><Minus className="w-3 h-3" /></button>
                              <span className="px-2 text-xs font-mono text-slate-200">{item.quantity}</span>
                              <button onClick={() => updateCartQty(item.product.id, 1)} className="p-1 text-slate-400 hover:text-white"><Plus className="w-3 h-3" /></button>
                            </div>
                            <button onClick={() => removeFromCart(item.product.id)} className="p-1 text-red-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      ))}
                      <div className="flex justify-between items-center pt-2">
                        <span className="text-xs font-bold text-slate-400">Invoice Total:</span>
                        <span className="price text-sm font-bold font-mono text-[#1a1a2e]">₦{calculateCartTotal().toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Navigation buttons to continue shopping */}
                    <div className="flex gap-2 justify-center mt-1">
                      <button onClick={() => setCurrentRoom("showroom")} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-[9px] font-bold text-white uppercase tracking-wider flex items-center justify-center gap-1 border border-slate-700 transition-colors">
                        🛒 Browse to Showroom
                      </button>
                      <button onClick={() => setCurrentRoom("livesheet")} className="flex-1 py-2 bg-blue-900 hover:bg-blue-800 rounded-lg text-[9px] font-bold text-white uppercase tracking-wider flex items-center justify-center gap-1 border border-blue-800 transition-colors">
                        📊 Browse to Price List
                      </button>
                    </div>

                    {invoiceStatus === "draft" ? (
                      <div className="p-4 bg-white rounded-xl border border-slate-300 shadow-sm flex flex-col gap-3">
                        <p className="text-xs font-bold text-[#1a1a2e] uppercase mb-1">Customer Information</p>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Full Name *</label>
                          <input
                            type="text"
                            placeholder="John Doe"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full bg-slate-50 rounded border border-slate-300 px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Phone Number *</label>
                          <input
                            type="tel"
                            placeholder="+234 801 234 5678"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="w-full bg-slate-50 rounded border border-slate-300 px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Email (Optional)</label>
                          <input
                            type="email"
                            placeholder="john.doe@email.com"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="w-full bg-slate-50 rounded border border-slate-300 px-3 py-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8]"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                            <span>Tenant / Agent Referral Code (Optional)</span>
                            {invoiceTenantCode && (
                              <div className="flex items-center gap-2">
                                <span className="text-emerald-600 font-mono text-[9px] font-bold">✓ APPLIED: {invoiceTenantCode}</span>
                                <button
                                  type="button"
                                  onClick={() => setInvoiceTenantCode("")}
                                  className="text-[10px] font-bold uppercase text-red-500 hover:text-red-400 underline cursor-pointer"
                                  style={{ color: "#ef4444" }}
                                  title="Change or remove applied code"
                                >
                                  Change / Out
                                </button>
                              </div>
                            )}
                          </label>
                          <input
                            type="text"
                            placeholder="Enter referral code"
                            value={invoiceTenantCode}
                            onChange={(e) => setInvoiceTenantCode(e.target.value.toUpperCase())}
                            className="w-full bg-slate-50 rounded border border-slate-300 px-3 py-2 text-sm text-[#1a1a2e] font-mono uppercase outline-none focus:border-emerald-500"
                          />
                        </div>
                        <button
                          onClick={handleGenerateInvoice}
                          className="w-full py-3 mt-2 bg-red-600 hover:bg-red-700 text-white rounded font-bold uppercase tracking-wider text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-white" /> 
                          <span className="font-bold">Generate HiTech Distributors Invoice</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center shadow-sm">
                          <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                          <p className="text-emerald-800 font-bold text-sm">Your invoice has been sent to our Sales team.</p>
                        </div>
                        
                        <div className="bg-white border-2 border-[#1a1a2e] rounded shadow-md overflow-hidden font-mono text-[#1a1a2e] text-xs">
                          <div className="p-4 flex flex-col gap-1 text-center border-b-2 border-dashed border-[#1a1a2e] bg-slate-50">
                            <h2 className="font-bold text-base text-red-600 flex items-center justify-center gap-1" style={{ color: "#dc2626" }}>
                              <span className="w-3 h-3 rounded-full bg-red-600 inline-block"></span> 
                              HITECH DISTRIBUTORS — INVOICE
                            </h2>
                            <p>Computers · Office Equipment · Solar Sizing Hub</p>
                            <p>6 Airport Road, Warri · Delta State, Nigeria</p>
                          </div>
                          
                          <div className="p-4 flex flex-col gap-4">
                            <h3 className="text-center font-bold text-sm uppercase tracking-widest">Sales Invoice</h3>
                            
                            <div className="flex justify-between font-bold">
                              <span>Invoice #: {invoiceId}</span>
                              <span>Date: {new Date().toLocaleDateString('en-GB')}</span>
                            </div>
                            
                            <div className="flex flex-col gap-1">
                              <p>Customer: {customerName}</p>
                              <p>Phone: {customerPhone}</p>
                              {customerEmail && <p>Email: {customerEmail}</p>}
                              {(invoiceTenantCode || enteredTenant?.referral_code) && (
                                <p>Referral code: {(invoiceTenantCode || enteredTenant?.referral_code || "").trim().toUpperCase()}</p>
                              )}
                            </div>
                            
                            <div className="border-t-2 border-b-2 border-[#1a1a2e] py-2 mt-2">
                              <div className="grid grid-cols-12 gap-1 font-bold pb-2 border-b border-dashed border-[#1a1a2e]">
                                <div className="col-span-6">ITEM</div>
                                <div className="col-span-2 text-center">QTY</div>
                                <div className="col-span-4 text-right">TOTAL</div>
                              </div>
                              <div className="flex flex-col gap-2 pt-2">
                                {cart.map((item, i) => {
                                  const priceStr = getDisplayPrice(item.product);
                                  const priceNum = priceStr === "CALL" ? 0 : parseInt(priceStr.replace(/[^\d]/g, ""), 10);
                                  return (
                                    <div key={i} className="grid grid-cols-12 gap-1 items-start">
                                      <div className="col-span-6 break-words">{item.product.n}</div>
                                      <div className="col-span-2 text-center">{item.quantity}</div>
                                      <div className="col-span-4 text-right font-bold">₦{(priceNum * item.quantity).toLocaleString()}</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                            
                            <div className="flex flex-col items-end gap-1 font-bold text-sm mt-2">
                              <div className="w-full max-w-[200px] flex justify-between">
                                <span>SUBTOTAL:</span>
                                <span>₦{calculateCartTotal().toLocaleString()}</span>
                              </div>
                              <div className="w-full max-w-[200px] flex justify-between text-lg text-[#1a73e8]">
                                <span>TOTAL DUE:</span>
                                <span>₦{calculateCartTotal().toLocaleString()}</span>
                              </div>
                            </div>
                            
                            <div className="border-t-2 border-[#1a1a2e] pt-3 mt-3 flex flex-col gap-1 text-[11px]">
                              <p className="font-bold">Payment Instructions:</p>
                              <p>Please transfer the total amount to {bankInfo}</p>
                              <p className="italic text-slate-600 mt-1">Send payment confirmation to Sales & Orders after transferring.</p>
                            </div>
                            
                            <div className="border-t border-dashed border-slate-300 pt-3 mt-1 text-center font-bold">
                              Thank you for choosing HiTech Distributors!
                            </div>
                          </div>
                        </div>
                        
                        <button
                          onClick={() => {
                            setInvoiceStatus("draft");
                            setCart([]);
                            setCurrentRoom("showroom");
                          }}
                          className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-[#1a1a2e] rounded border border-slate-300 font-bold uppercase tracking-wider text-xs transition-colors"
                        >
                          Start New Order
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Operational Desk Room */}
            {currentRoom === "operational" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Operational Desk! Find the right contact for your needs. Click any card to connect via WhatsApp or email. For escalations, submit a ticket and it will be routed to the right person." />
                
                {escSuccess ? (
                  <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col items-center justify-center text-center gap-3 shadow-sm">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-emerald-800 text-lg">Ticket Received</h3>
                    <p className="text-emerald-700 text-sm leading-relaxed">{escSuccess}</p>
                    <button onClick={() => {setEscSuccess(null); setShowEscalationForm(false);}} className="mt-2 px-6 py-2 bg-emerald-600 text-white font-bold rounded hover:bg-emerald-700 transition-colors">
                      OK
                    </button>
                  </div>
                ) : showEscalationForm ? (
                  <div className="bg-white rounded-xl border-2 border-[#1a2a4a] overflow-hidden shadow-md">
                    <div className="bg-[#1a2a4a] text-white p-3 flex justify-between items-center">
                      <h3 className="font-bold text-sm flex items-center gap-2">
                        <Star className="w-4 h-4 text-amber-400" /> Escalation Request
                      </h3>
                      <button onClick={() => setShowEscalationForm(false)} className="text-white/70 hover:text-white transition-colors"><X className="w-4 h-4" /></button>
                    </div>
                    <form onSubmit={submitEscalation} className="p-4 flex flex-col gap-3">
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Full Name *</label>
                        <input required type="text" value={escName} onChange={(e) => setEscName(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Phone Number *</label>
                        <input required type="tel" value={escPhone} onChange={(e) => setEscPhone(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Email (Optional)</label>
                        <input type="email" value={escEmail} onChange={(e) => setEscEmail(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Order/Product Ref (Optional)</label>
                        <input type="text" value={escRef} onChange={(e) => setEscRef(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Urgency Level *</label>
                        <select value={escUrgency} onChange={(e) => setEscUrgency(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white">
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Issue Description *</label>
                        <textarea required rows={4} value={escDesc} onChange={(e) => setEscDesc(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] resize-none bg-white" />
                      </div>
                      
                      <div className="flex gap-2 mt-2">
                        <button type="submit" disabled={submittingEsc} className="flex-1 py-2.5 bg-[#1a73e8] text-white font-bold uppercase tracking-wider text-xs rounded hover:bg-[#2b85e4] transition-colors flex items-center justify-center gap-1">
                          {submittingEsc ? "Submitting..." : <><Send className="w-4 h-4" /> Submit Escalation</>}
                        </button>
                        <button type="button" onClick={() => setShowEscalationForm(false)} className="flex-1 py-2.5 bg-slate-100 text-slate-600 font-bold uppercase tracking-wider text-xs rounded border border-slate-300 hover:bg-slate-200 transition-colors">
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      { title: "Front Desk & General Support", name: "Ese", num: "+2347032724432", email: "hitechdistributors@gmail.com", color: "bg-[#1a73e8]", icon: <Building className="w-5 h-5 text-white" />, staffId: "HTD-014" },
                      { title: "Sales & Order Department", name: "Lucy", num: "09166241953", email: "hitechdistributors@gmail.com", color: "bg-[#34a853]", icon: <ShoppingCart className="w-5 h-5 text-white" />, staffId: "HTD-027" },
                      { title: "Live Video Call Request", name: "Sophie", num: "+2348144824531", email: "hitechdistributors@gmail.com", color: "bg-[#9c27b0]", icon: <Video className="w-5 h-5 text-white" />, staffId: "HTD-019" },
                      { title: "Repairs & Logistics Tracker", name: "Ruth", num: "+2348034832773", email: "hitechdistributors@gmail.com", color: "bg-[#fa7b17]", icon: <Wrench className="w-5 h-5 text-white" />, staffId: "HTD-031" },
                      { title: "Pocket Store App Support", name: "Fortune", num: "+2349052127886", email: "hitechdistributors@gmail.com", color: "bg-[#009688]", icon: <Smartphone className="w-5 h-5 text-white" />, staffId: "HTD-042" }
                    ].map((card, i) => (
                      <div key={i} className="flex flex-col bg-white border border-[#1a2a4a] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow relative">
                        <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-black/10 rounded text-[8px] font-mono font-bold text-white uppercase backdrop-blur-sm z-10 border border-white/20">
                          ID: {card.staffId}
                        </div>
                        <div className={`${card.color} p-2 flex items-center gap-2 relative z-0 pr-16`}>
                          {card.icon}
                          <h4 className="font-bold text-white text-xs leading-tight">{card.title}</h4>
                        </div>
                        <div className="p-3 flex flex-col gap-1.5 flex-grow">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1a2e]">
                            <User className="w-3.5 h-3.5 text-slate-400" /> {card.name}
                          </div>
                          <div className="flex gap-2 mt-auto pt-2 border-t border-slate-100">
                            <button onClick={() => window.open(`https://wa.me/${card.num.replace('+', '')}?text=Hello ${card.name}, I need assistance.`, '_blank')} className="flex-1 py-1.5 bg-[#25D366] hover:bg-[#1da851] text-white text-[10px] font-bold rounded flex justify-center items-center gap-1 transition-colors">
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </button>
                            <button onClick={() => window.location.href = `mailto:${card.email}`} className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded flex justify-center items-center gap-1 transition-colors">
                              <Mail className="w-3.5 h-3.5" /> Email
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {/* Escalation Card */}
                    <div className="flex flex-col bg-white border border-[#1a2a4a] rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow md:col-span-2">
                      <div className="bg-[#dc3545] p-2 flex items-center gap-2">
                        <Star className="w-5 h-5 text-white" />
                        <h4 className="font-bold text-white text-xs leading-tight">Submit Escalation Request</h4>
                      </div>
                      <div className="p-3 flex flex-col gap-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a1a2e]">
                          <User className="w-3.5 h-3.5 text-slate-400" /> Ese
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight">Fill out the escalation form to generate a priority ticket (MGR-XXX).</p>
                        <div className="mt-1 pt-2 border-t border-slate-100">
                          <button onClick={() => setShowEscalationForm(true)} className="w-full py-2 bg-[#fee2e2] hover:bg-[#fca5a5] text-[#b91c1c] text-[10px] font-bold rounded flex justify-center items-center gap-1 uppercase tracking-wider transition-colors">
                            <FileText className="w-3.5 h-3.5" /> Open Escalation Form
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Diagnostics Desk Room (Repairs) */}
            {currentRoom === "repair" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Diagnostics Desk! Submit a repair request for your device. Fill in the form below, and our repairs team (Ruth) will contact you within 24 hours. You can track your repair status using your ticket number." />
                
                {/* Sub-view switches */}
                <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800">
                  <button onClick={() => setTrackResult(null)} className={`py-1.5 text-xs font-bold rounded ${!trackResult ? "bg-slate-800 text-[var(--yl)]" : "text-slate-400"}`}>
                    Submit Request
                  </button>
                  <button onClick={() => setTrackResult(repairs[0] || null)} className={`py-1.5 text-xs font-bold rounded ${trackResult ? "bg-slate-800 text-[var(--yl)]" : "text-slate-400"}`}>
                    Track Repair
                  </button>
                </div>

                {repairSuccess && !trackResult ? (
                  <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl flex flex-col items-center justify-center text-center gap-3 shadow-sm">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                      <CheckCircle className="w-6 h-6" />
                    </div>
                    <p className="text-emerald-700 text-sm leading-relaxed">{repairSuccess}</p>
                    <button onClick={() => setRepairSuccess(null)} className="mt-2 px-6 py-2 bg-emerald-600 text-white font-bold rounded hover:bg-emerald-700 transition-colors">
                      OK
                    </button>
                  </div>
                ) : !trackResult ? (
                  <form onSubmit={submitRepairDesk} className="p-4 bg-white rounded-xl border border-[#1a2a4a] flex flex-col gap-3 shadow-sm">
                    <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-2">
                      <Wrench className="w-5 h-5 text-[#1a73e8]" />
                      <h3 className="text-[#1a1a2e] font-bold text-base">Repair Ticket Form</h3>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Customer Name *</label>
                      <input required type="text" value={repairCustName} onChange={(e) => setRepairCustName(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Phone Number *</label>
                      <input required type="tel" value={repairCustPhone} onChange={(e) => setRepairCustPhone(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Email (Optional)</label>
                      <input type="email" value={repairCustEmail} onChange={(e) => setRepairCustEmail(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Product Name *</label>
                      <input required type="text" value={repairProductName} onChange={(e) => setRepairProductName(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Model/Serial Number *</label>
                      <input required type="text" value={repairModelSerial} onChange={(e) => setRepairModelSerial(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Fault Description *</label>
                      <textarea required rows={3} value={repairProblem} onChange={(e) => setRepairProblem(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] resize-none bg-white" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[#1a1a2e] uppercase mb-1 block">Preferred Pickup Method *</label>
                      <select value={repairMethod} onChange={(e) => setRepairMethod(e.target.value)} className="w-full border border-slate-300 rounded p-2 text-sm text-[#1a1a2e] outline-none focus:border-[#1a73e8] bg-white">
                        <option value="In-Store">In-Store</option>
                        <option value="Drop-off">Drop-off</option>
                      </select>
                    </div>

                    <div className="flex gap-2 mt-2">
                      <button type="submit" disabled={submittingRepair} className="flex-1 py-2.5 bg-[#1a73e8] text-white font-bold uppercase tracking-wider text-xs rounded hover:bg-[#2b85e4] transition-colors flex items-center justify-center gap-1">
                        {submittingRepair ? "Submitting..." : <><Send className="w-4 h-4" /> Submit Repair Request</>}
                      </button>
                      <button type="button" onClick={() => {
                        setRepairCustName("");
                        setRepairCustPhone("");
                        setRepairCustEmail("");
                        setRepairProductName("");
                        setRepairModelSerial("");
                        setRepairProblem("");
                        setRepairMethod("In-Store");
                      }} className="flex-1 py-2.5 bg-slate-100 text-slate-600 font-bold uppercase tracking-wider text-xs rounded border border-slate-300 hover:bg-slate-200 transition-colors">
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col gap-4">
                    <form onSubmit={handleTrackRepair} className="p-3 bg-white rounded-xl border border-[#1a2a4a] flex gap-2">
                      <input
                        type="text"
                        placeholder="Ticket Number, e.g. RPR-001"
                        value={trackRef}
                        onChange={(e) => setTrackRef(e.target.value)}
                        className="bg-slate-50 border border-slate-300 text-sm text-[#1a1a2e] rounded-lg p-2 flex-grow outline-none focus:border-[#1a73e8] font-mono"
                      />
                      <button type="submit" className="px-4 py-2 bg-[#1a73e8] hover:bg-[#2b85e4] text-xs text-white rounded-lg font-bold flex items-center gap-1">
                        <Search className="w-3.5 h-3.5" /> Check Status
                      </button>
                    </form>

                    {trackError && <p className="text-xs text-red-500 font-bold text-center">{trackError}</p>}

                    {trackResult && (
                      <div className="p-4 bg-white rounded-xl border border-[#1a2a4a] flex flex-col gap-4">
                        <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                          <h4 className="font-bold text-[#1a1a2e] flex items-center gap-2">
                            <Wrench className="w-4 h-4 text-[#1a73e8]" /> Ticket #: <span className="font-mono text-[#1a73e8]">{trackResult.ref}</span>
                          </h4>
                        </div>

                        <div className="text-sm text-[#1a1a2e] flex flex-col gap-1.5">
                          <p><strong>Product:</strong> {trackResult.productName}</p>
                          <p className="flex items-center gap-1 mt-2"><strong>Status:</strong> <span className="text-[#1a73e8] font-bold uppercase">● {trackResult.status}</span></p>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded p-3">
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Timeline:</p>
                          <div className="flex flex-col gap-2 text-xs">
                            <div className="flex items-center gap-2 text-[#1a1a2e]"><CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> {new Date(trackResult.submittedAt).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'})} - Request Received</div>
                            <div className="flex items-center gap-2 text-[#1a1a2e]">
                              {["Under Review", "Being Repaired", "Ready for Collection", "Collected"].includes(trackResult.status) ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <Clock className="w-3.5 h-3.5 text-slate-400" />} 
                              {["Under Review", "Being Repaired", "Ready for Collection", "Collected"].includes(trackResult.status) ? new Date(trackResult.submittedAt).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) : "Pending"}: Under Review
                            </div>
                            <div className={`flex items-center gap-2 ${["Being Repaired", "Ready for Collection", "Collected"].includes(trackResult.status) ? "text-[#1a1a2e]" : "text-slate-500"}`}>
                              {["Being Repaired", "Ready for Collection", "Collected"].includes(trackResult.status) ? <span className="w-3.5 h-3.5 rounded-full bg-[#1a73e8] flex-shrink-0" /> : <Clock className="w-3.5 h-3.5 text-slate-400" />} 
                              {["Being Repaired", "Ready for Collection", "Collected"].includes(trackResult.status) ? new Date(new Date(trackResult.submittedAt).getTime() + 86400000).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}) : "Pending"}: Being Repaired
                            </div>
                            <div className={`flex items-center gap-2 ${["Ready for Collection", "Collected"].includes(trackResult.status) ? "text-[#1a1a2e]" : "text-slate-500"}`}>
                              {["Ready for Collection", "Collected"].includes(trackResult.status) ? <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> : <Clock className="w-3.5 h-3.5 text-slate-400" />} 
                              Pending: Ready for Collection
                            </div>
                          </div>
                        </div>

                        <div className="text-xs text-[#1a1a2e] italic">
                          <strong>Notes:</strong> {trackResult.problem}
                        </div>

                        <button onClick={() => window.open(`https://wa.me/2348034832773?text=Hello Ruth, I am checking on my repair ticket ${trackResult.ref}`, '_blank')} className="w-full py-2 bg-[#e8f0fe] hover:bg-[#d2e3fc] text-[#1a73e8] text-[10px] font-bold rounded flex justify-center items-center gap-1 transition-colors mt-2">
                          <MessageCircle className="w-3.5 h-3.5" /> CONTACT RUTH
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* Channels Room */}
            {currentRoom === "channels" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to Channels! Connect with HiTech Distributors on social media. Follow us for updates, promotions, and behind-the-scenes content." />
                <div className="p-4 rounded-xl bg-white border border-[#1a2a4a]">
                  <h3 className="font-bold text-base flex items-center gap-2 text-[#1a1a2e]">
                    <Network className="w-5 h-5 text-[#1a73e8]" /> Communication Channels
                  </h3>
                  <p className="text-xs text-black/60 mt-1">Connect with HiTech Distributors on our social media platforms and communication channels.</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { title: "WhatsApp Channel", subtitle: "+234 916 624 1953", action: "MESSAGE", link: "https://wa.me/2349166241953", icon: <MessageCircle className="w-6 h-6 text-[#25D366]" /> },
                    { title: "Facebook", subtitle: "facebook.com/hitechd", action: "VISIT", link: "https://facebook.com/hitechd", icon: <Facebook className="w-6 h-6 text-[#1877F2]" /> },
                    { title: "Instagram", subtitle: "@hitechdistributors", action: "VISIT", link: "https://instagram.com/hitechdistributors", icon: <Instagram className="w-6 h-6 text-[#E1306C]" /> },
                    { title: "TikTok", subtitle: "@hitechdistributors", action: "VISIT", link: "https://tiktok.com/@hitechdistributors", icon: <Video className="w-6 h-6 text-black" /> },
                    { title: "Website", subtitle: "www.hitechd.com", action: "VISIT", link: "https://www.hitechd.com", icon: <Globe className="w-6 h-6 text-[#1a73e8]" /> },
                    { title: "Status Downloader", subtitle: "Download WhatsApp Status", action: "OPEN", link: "#", icon: <Download className="w-6 h-6 text-[#1a1a2e]" /> }
                  ].map((chan, idx) => (
                    <div key={idx} className="p-3 bg-white rounded-xl border border-[#1a2a4a] flex flex-col justify-between min-h-[120px]">
                      <div>
                        <div className="flex gap-2 items-start mb-1">
                          {chan.icon}
                          <div className="flex flex-col">
                            <h4 className="font-bold text-xs text-[#1a1a2e] leading-tight">{chan.title}</h4>
                            <p className="text-[9px] text-black/60 leading-tight mt-0.5 break-words">{chan.subtitle}</p>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => window.open(chan.link, chan.link === "#" ? "_self" : "_blank")}
                        className="w-full py-1.5 mt-2 bg-[#e8f0fe] hover:bg-[#d2e3fc] text-[#1a73e8] text-[10px] font-bold rounded uppercase tracking-wider transition-colors"
                      >
                        [{chan.action}]
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* AI Support Room (Info Booth) */}
            {currentRoom === "info" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-3 h-[calc(100vh-200px)]">
                <Teleprompter text="Welcome to AI Support! I'm here to help you navigate the app. Ask me anything about products, orders, or how to use the hublet. You can also access me from any room by clicking the floating 💬 button." />
                <div className="p-3 rounded-xl bg-slate-900 border border-[var(--border)] flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <div>
                    <h3 className="text-xs font-bold text-[var(--yl)]">Live Gemini Info Booth</h3>
                    <p className="text-[9px] text-[var(--mu)]">I know our entire computer and solar catalog!</p>
                  </div>
                </div>

                {/* Message display container */}
                <div className="flex-grow bg-slate-950 rounded-xl border border-slate-800 p-3 overflow-y-auto flex flex-col gap-3 h-[300px]">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                      <div 
                        className={`p-2.5 rounded-xl max-w-[85%] text-xs leading-relaxed ${
                          msg.sender === "user" 
                            ? "bg-[var(--bl2)] text-white" 
                            : "bg-white text-red-600 font-semibold border border-red-200 shadow-sm"
                        }`}
                        style={msg.sender !== "user" ? { color: "#dc2626" } : undefined}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="p-2.5 rounded-xl bg-white border border-red-200 flex items-center gap-1 text-[10px] text-red-600 font-bold" style={{ color: "#dc2626" }}>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" /> Thinking...
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSendChat} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ask about laptop specs, solar combinations..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                    className="flex-grow bg-white rounded-lg border border-slate-300 text-black text-xs px-3 py-2.5 outline-none placeholder:text-gray-500"
                  />
                  <button type="submit" disabled={chatLoading} className="p-2.5 bg-[var(--rd)] hover:bg-red-600 rounded-lg text-white">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </motion.div>
            )}

            {/* Solar Hub Room */}
            {currentRoom === "solar" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-6">
                <Teleprompter text="Welcome to the Solar Hub! Explore our advanced hybrid backup installations, battery banks, and solar panel arrays." />
                <div className="p-6 bg-[#1a2a4a] border-4 border-[#1a2a4a] shadow-[8px_8px_0px_0px_rgba(26,42,74,1)]">
                  <h3 className="text-white font-black text-2xl uppercase tracking-tighter flex items-center gap-2 mb-2">
                    <Sun className="w-6 h-6 text-[#dc3545]" /> Solar Infrastructure
                  </h3>
                  <p className="text-xs font-mono uppercase tracking-widest text-slate-400">Configure hybrid backup installations, batteries, panels, and chargers.</p>
                </div>

                <div className="p-6 bg-white border-4 border-[#1a2a4a] shadow-[8px_8px_0px_0px_rgba(26,42,74,1)]">
                  <h4 className="font-black text-sm text-black uppercase tracking-widest mb-2 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-black" /> AI Sizing Engine
                  </h4>
                  <p className="text-[11px] font-serif italic text-slate-700 mb-6">Input your daily appliances and average running hours, and the AI Core will automatically compute your ideal inverter, battery, and solar panel array.</p>

                  <div className="flex flex-col gap-3 bg-slate-100 p-4 border-2 border-[#1a2a4a]">
                    {sizingAppliances.map(app => (
                      <div key={app.id} className="flex justify-between items-center text-xs border-b border-dashed border-[#1a2a4a] pb-3 mb-1">
                        <div>
                          <p className="font-bold text-black uppercase">{app.name}</p>
                          <p className="text-[10px] text-slate-600 font-mono tracking-widest">{app.watts}W • {app.hours} hrs</p>
                        </div>
                        <div className="flex items-center bg-white border-2 border-[#1a2a4a] font-bold">
                          <button onClick={() => updateApplianceCount(app.id, -1)} className="p-1.5 text-black hover:bg-[#1a2a4a] hover:text-white transition-colors"><Minus className="w-3 h-3" /></button>
                          <span className="px-3 font-mono text-black">{app.count}</span>
                          <button onClick={() => updateApplianceCount(app.id, 1)} className="p-1.5 text-black hover:bg-[#1a2a4a] hover:text-white transition-colors"><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    ))}
                    <button
                      onClick={handleSizingRecommendation}
                      disabled={sizingLoading}
                      className="w-full py-3 mt-4 bg-[#1a2a4a] hover:bg-white hover:text-black border-2 border-[#1a2a4a] text-white font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                    >
                      {sizingLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processing Metrics...
                        </>
                      ) : (
                        "Generate Specifications"
                      )}
                    </button>
                  </div>
                </div>

                {sizingRecommendation && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                              className="p-6 bg-white border-4 border-[#1a2a4a] shadow-[8px_8px_0px_0px_rgba(26,42,74,1)] flex flex-col gap-4">
                    <h4 className="font-black text-xs text-black uppercase tracking-widest border-b-4 border-[#1a2a4a] pb-2">Deployment Specifications</h4>
                    <div className="text-xs font-mono text-black flex flex-col gap-2 bg-slate-100 border-2 border-[#1a2a4a] p-4">
                      <p><strong className="uppercase">Total Daily Load:</strong> {sizingRecommendation.totalLoadWh} Wh</p>
                      <div className="border-t border-dashed border-[#1a2a4a] my-2"></div>
                      <p className="text-black"><strong className="uppercase">Inverter Core:</strong> {sizingRecommendation.recommendedInverter?.name} ({sizingRecommendation.recommendedInverter?.price})</p>
                      <p className="text-black"><strong className="uppercase">Battery Storage:</strong> {sizingRecommendation.recommendedBattery?.name} ({sizingRecommendation.recommendedBattery?.price})</p>
                      <p className="text-black"><strong className="uppercase">Solar Array:</strong> {sizingRecommendation.recommendedPanels?.quantity}x {sizingRecommendation.recommendedPanels?.name} ({sizingRecommendation.recommendedPanels?.price} ea)</p>
                    </div>
                    <div className="text-[11px] text-slate-800 leading-relaxed font-serif italic border-l-4 border-[#1a2a4a] pl-3 my-2">
                      <p><strong>System Note:</strong> {sizingRecommendation.reasoning}</p>
                    </div>
                    <button
                      onClick={() => {
                        const activeRef = (enteredTenant?.referral_code || invoiceTenantCode || "").trim().toUpperCase();
                        const baseMessage = `Hello HiTech Distributors, I ran the Solar Sizing tool. Recommended setup:\nInverter: ${sizingRecommendation.recommendedInverter?.name}\nBattery: ${sizingRecommendation.recommendedBattery?.name}\nPanels: ${sizingRecommendation.recommendedPanels?.quantity}x ${sizingRecommendation.recommendedPanels?.name}`;
                        const message = activeRef ? `${baseMessage}\nReferral code: ${activeRef}` : baseMessage;
                        if (activeRef) {
                          db.logTenantInterest({ referralCode: activeRef, action: "whatsapp" });
                        }
                        window.open(`https://wa.me/${WA_SALES}?text=${encodeURIComponent(message)}`, "_blank");
                      }}
                      className="w-full py-3 bg-[#1a2a4a] border-2 border-[#1a2a4a] text-white hover:bg-white hover:text-black font-bold uppercase tracking-widest text-xs transition-colors"
                    >
                      Transmit Order Directive
                    </button>
                  </motion.div>
                )}

                <div className="mt-6 flex flex-col gap-4">
                  <h4 className="font-black text-sm text-black uppercase tracking-widest mb-2 flex items-center gap-2 border-b-4 border-[#1a2a4a] pb-2">
                    <Sun className="w-4 h-4 text-black" /> Solar Catalog
                  </h4>
                  {displayedSolarProducts.map((p, index) => (
                    <ProductCard
                      key={p.id}
                      p={{
                        id: p.id,
                        pn: "",
                        cat: p.cat.toLowerCase(),
                        n: p.n,
                        brand: p.brand,
                        sp: p.sp,
                        price: p.price,
                        desc: p.desc,
                        displayOrder: p.displayOrder,
                        imgManual: p.imgManual,
                        imgFront: p.imgFront,
                        imgSide: p.imgSide,
                        imgBack: p.imgBack,
                        imgTop: p.imgTop,
                        imgVideo: (p as any).imgVideo,
                        assuranceLayer: (p as any).assuranceLayer,
                        laggardLayer: (p as any).laggardLayer
                      } as any}
                      index={solarProducts.indexOf(p)}
                      onAdd={(mappedP) => addToCart(mappedP)}
                      onView={() => handleViewProduct(p as any)}
                      onAskCoop={(mappedP) => handleOpenCoopRequest(mappedP)}
                      displayPrice={getDisplayPrice(p as any)}
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {/* GM Contact Room */}
            {currentRoom === "contact" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the General Manager's Contact Desk. The GM is available for escalated issues only. Please submit an escalation request through the Operational Desk first. The GM will review your case and contact you if needed." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-[var(--yl)] font-bold text-base flex items-center gap-2">
                    <Mail className="w-5 h-5" /> Escalated GM Contact
                  </h3>
                  <p className="text-xs text-[var(--mu)]">Submit major contracts, bulk office requests, business partnerships, or escalated complaints directly to our General Manager queue.</p>
                </div>

                {!gmMsgSent ? (
                  <form onSubmit={submitGMContact} className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                    <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono">Inquiry Type</p>
                    <select
                      value={gmMsgType}
                      onChange={(e) => setGmMsgType(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    >
                      <option value="Business Partnership/Distributorship">Business Partnership/Distributorship</option>
                      <option value="Large Corporate Order">Large Corporate Order</option>
                      <option value="Escalated Complaint">Escalated Complaint</option>
                      <option value="VIP Customer Enquiry">VIP Customer Enquiry</option>
                      <option value="Other Major Matter">Other Major Matter</option>
                    </select>

                    <textarea
                      placeholder="Type your message details here..."
                      value={gmMsgText}
                      onChange={(e) => setGmMsgText(e.target.value)}
                      rows={4}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />

                    <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono mt-2">Sender Info</p>
                    <input
                      type="text"
                      placeholder="Your Name"
                      value={gmCustName}
                      onChange={(e) => setGmCustName(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />
                    <input
                      type="text"
                      placeholder="Contact WhatsApp Phone Number"
                      value={gmCustPhone}
                      onChange={(e) => setGmCustPhone(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />
                    <input
                      type="text"
                      placeholder="Preferred call back time (e.g. Morning, Evening, Anytime)"
                      value={gmPrefTime}
                      onChange={(e) => setGmPrefTime(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />

                    <button
                      type="submit"
                      className="w-full py-3 bg-[var(--bl)] hover:bg-blue-600 rounded-lg text-xs font-bold text-white uppercase tracking-wider mt-2"
                    >
                      Submit Escalated Request
                    </button>
                  </form>
                ) : (
                  <div className="text-center py-12 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col items-center justify-center">
                    <CheckCircle className="w-12 h-12 text-[var(--gr)] mb-3 animate-bounce" />
                    <h4 className="font-bold text-sm text-[var(--gr)] mb-1">Escalated Request Received</h4>
                    <p className="text-xs text-slate-400 px-6 max-w-sm mb-4">Your inquiry has been placed directly in the GM's queue. A staff manager will verify and contact you back at your preferred contact hour!</p>
                    <button onClick={() => setGmMsgSent(false)} className="px-4 py-2 bg-slate-800 rounded-lg text-xs font-bold text-slate-300">
                      Send another request
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* Client Feedback Room */}
            {currentRoom === "feedback" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to Client Feedback! We value your opinion. Please share your experience with us. Your feedback helps us improve our products and services." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-[var(--yl)] font-bold text-base flex items-center gap-2">
                    <Star className="w-5 h-5" /> Client Feedback & Reviews
                  </h3>
                  <p className="text-xs text-[var(--mu)]">We value high-fidelity service. Leave a review or check rating stars from other clients.</p>
                </div>

                <form onSubmit={handleFeedbackSubmit} className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                  <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono">Write a Review</p>
                  
                  <div className="flex gap-1.5 justify-center py-2 bg-slate-950 rounded-lg border border-slate-900">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} type="button" onClick={() => setFeedRating(star)}>
                        <Star className={`w-6 h-6 ${feedRating >= star ? "text-[var(--yl)] fill-[var(--yl)]" : "text-slate-600"}`} />
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    placeholder="Your Name"
                    value={feedName}
                    onChange={(e) => setFeedName(e.target.value)}
                    className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                  />
                  <textarea
                    placeholder="Describe your review comment here..."
                    value={feedComment}
                    onChange={(e) => setFeedComment(e.target.value)}
                    rows={3}
                    className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                  />

                  <button type="submit" className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 rounded-lg text-xs font-bold text-white uppercase tracking-wider">
                    Submit client Review
                  </button>
                </form>

                <div className="flex flex-col gap-3">
                  <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono">Recent Client Reviews</p>
                  {feedbacks.map(feed => (
                    <div key={feed.id} className="p-3 bg-[var(--dk2)] rounded-xl border border-[var(--border)] text-xs">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-slate-200">{feed.name}</span>
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star key={star} className={`w-3.5 h-3.5 ${feed.rating >= star ? "text-[var(--yl)] fill-[var(--yl)]" : "text-slate-700"}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-slate-300 leading-relaxed">"{feed.comment}"</p>
                      <span className="text-[9px] text-[var(--mu)] font-mono block mt-2">{new Date(feed.timestamp).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Pickup Scheduler Room */}
            {currentRoom === "pickup" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to Pickup Scheduler! Schedule a time to collect your order. Enter your Order Reference (ORD-XXX), select a date and time, and we'll confirm your pickup slot." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-blue-400 font-bold text-base flex items-center gap-2">
                    <Calendar className="w-5 h-5" /> In-Store Pickup Scheduler
                  </h3>
                  <p className="text-xs text-[var(--mu)]">Schedule an exact pickup slot at our main office on 6 Airport Road, Warri, delta state.</p>
                </div>

                {!pickupBooked ? (
                  <form onSubmit={handlePickupSubmit} className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                    <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono">Booking Schedule</p>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none"
                      />
                      <select
                        value={pickupTimeSlot}
                        onChange={(e) => setPickupTimeSlot(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none"
                      >
                        <option value="09:00 AM - 11:00 AM">09:00 AM - 11:00 AM</option>
                        <option value="11:00 AM - 01:00 PM">11:00 AM - 01:00 PM</option>
                        <option value="01:00 PM - 03:00 PM">01:00 PM - 03:00 PM</option>
                        <option value="03:00 PM - 05:00 PM">03:00 PM - 05:00 PM</option>
                      </select>
                    </div>

                    <input
                      type="text"
                      placeholder="Describe Items to pick up"
                      value={pickupItems}
                      onChange={(e) => setPickupItems(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />

                    <p className="text-[10px] text-[var(--mu)] uppercase tracking-wider font-mono mt-2">Client Info</p>
                    <input
                      type="text"
                      placeholder="Your Name"
                      value={pickupName}
                      onChange={(e) => setPickupName(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />
                    <input
                      type="text"
                      placeholder="Your Phone Number"
                      value={pickupPhone}
                      onChange={(e) => setPickupPhone(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full"
                    />

                    <button type="submit" className="w-full py-3 bg-[var(--bl)] hover:bg-blue-600 rounded-lg text-xs font-bold text-white uppercase tracking-wider mt-2">
                      Schedule Pickup Slot →
                    </button>
                  </form>
                ) : (
                  <div className="text-center py-12 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col items-center justify-center">
                    <CheckCircle className="w-12 h-12 text-[var(--gr)] mb-3 animate-bounce" />
                    <h4 className="font-bold text-sm text-[var(--gr)] mb-1">Pickup Scheduled successfully</h4>
                    <p className="text-xs text-slate-400 px-6 max-w-sm mb-4">Your pickup slot is locked in. We will prepare your items for quick checkout before you arrive at 6 Airport Road.</p>
                    <button onClick={() => setPickupBooked(false)} className="px-4 py-2 bg-slate-800 rounded-lg text-xs font-bold text-slate-300">
                      Schedule another slot
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* Sheet Manager Room */}
            {currentRoom === "sheets" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Sheet Manager! Upload your Google Sheets CSV file here to populate the product catalogue. The data will automatically sync to the Display Floor, Showroom, and Price List. You can also edit rows directly in the table below. Tap any cell to edit." />
                
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-emerald-400 font-bold text-base flex items-center gap-2 mb-3">
                    <Database className="w-5 h-5" /> Sheet Manager (Room 16)
                  </h3>
                  
                  {/* CSV Upload Section */}
                  <div className="flex flex-col gap-3">
                    <textarea
                      rows={3}
                      placeholder="Paste CSV rows from Google Sheets (e.g. P/N,Category,Name,Spec,Price,Description,Promo,New)"
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                      className="border border-slate-300 bg-white text-black text-xs rounded-lg p-2 outline-none font-mono text-[10px] w-full"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => handleCsvImport("replace")} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-[10px] font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2">
                         📤 REPLACE ALL
                      </button>
                      <button onClick={() => handleCsvImport("append")} className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 rounded text-[10px] font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2">
                         ➕ ADD TO CATALOGUE
                      </button>
                      <button className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded text-[10px] font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2 border border-slate-700">
                         📥 TEMPLATE
                      </button>
                    </div>
                    {csvStatus && <p className="text-[10px] text-emerald-400 font-mono">{csvStatus}</p>}
                  </div>
                  
                  <div className="flex justify-between items-center bg-slate-950 p-3 rounded-lg border border-slate-800 mt-4">
                    <span className="text-xs text-[var(--cr)] font-bold">📊 {products.length} rows loaded</span>
                    <button className="text-[10px] text-red-400 uppercase font-bold flex items-center gap-1 hover:text-red-300">
                      <AlertTriangle className="w-3 h-3" /> CLEAR LOADED DATA
                    </button>
                  </div>
                </div>

                <PresetSelector />

                {/* Actions & Search */}
                <div className="flex flex-col gap-2">
                  <input
                    type="text"
                    placeholder="🔍 Search full spreadsheet data..."
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    className="w-full border border-slate-300 bg-white text-black text-xs rounded-lg p-3 outline-none placeholder:text-gray-500"
                  />
                  <div className="flex gap-2">
                    <button className="flex-1 py-2 bg-slate-800 rounded border border-slate-700 text-[10px] font-bold text-white uppercase tracking-wider">
                      + ADD NEW ROW
                    </button>
                    <button className="flex-1 py-2 bg-emerald-600 rounded text-[10px] font-bold text-white uppercase tracking-wider">
                      ✔ SAVE & SYNC LIVE STORE
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button className="flex-1 py-2 bg-slate-900 rounded border border-slate-800 text-[9px] font-mono text-slate-400 uppercase">
                      📋 EXPORT EXCEL (.XLSX)
                    </button>
                    <button className="flex-1 py-2 bg-slate-900 rounded border border-slate-800 text-[9px] font-mono text-slate-400 uppercase">
                      📋 EXPORT CSV (.CSV)
                    </button>
                  </div>
                </div>

                {/* Display Floor Selection Panel */}
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)] mb-4">
                  <h3 className="text-[var(--yl)] font-bold text-sm flex items-center gap-2 mb-3 border-b border-slate-800 pb-2">
                    🏪 DISPLAY FLOOR SELECTION
                  </h3>
                  
                  <div className="flex flex-col gap-4">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                      <p className="text-sm font-bold text-white mb-1">
                        Selected Products: {displayFloorSelection.length} out of 155
                      </p>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        onClick={async () => {
                          const conf = { selection: displayFloorSelection };
                          try {
                            localStorage.setItem("ht_display_floor_config", JSON.stringify(displayFloorSelection));
                            setCsvStatus("✅ Display Floor Selection Saved!");
                            setTimeout(() => setCsvStatus(""), 3000);
                          } catch (e) {
                            console.error("Failed to save display floor config", e);
                          }
                        }}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 rounded text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2"
                      >
                        💾 SAVE SELECTION
                      </button>
                      <button 
                        onClick={() => {
                          setDisplayFloorSelection(Array.from({ length: 25 }, (_, i) => String(131 + i)));
                        }}
                        className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2"
                      >
                        🔄 RESET TO DEFAULT
                      </button>
                    </div>
                  </div>
                </div>

                {/* Data Table */}
                <div className="bg-slate-900 rounded-xl border border-[var(--border)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[2500px]">
                      <thead>
                        <tr className="bg-slate-950 border-b border-slate-800 text-[9px] uppercase tracking-wider text-[var(--mu)]">
                          <th className="p-3 font-medium">Selection</th>
                          <th className="p-3 font-medium">No.</th>
                          <th className="p-3 font-medium">Brand</th>
                          <th className="p-3 font-medium">Product Code</th>
                          <th className="p-3 font-medium">Category</th>
                          <th className="p-3 font-medium">Description Headline</th>
                          <th className="p-3 font-medium">Description Bullets</th>
                          <th className="p-3 font-medium">Technical Specs</th>
                          <th className="p-3 font-medium">Price</th>
                          <th className="p-3 font-medium">Assurance Layer</th>
                          <th className="p-3 font-medium">Assurance Text</th>
                          <th className="p-3 font-medium">Laggard Layer</th>
                          <th className="p-3 font-medium">Laggard Promo Text</th>
                          <th className="p-3 font-medium">Image URL</th>
                          <th className="p-3 font-medium">Front Image</th>
                          <th className="p-3 font-medium">Side Image</th>
                          <th className="p-3 font-medium">Back Image</th>
                          <th className="p-3 font-medium">Top Image</th>
                          <th className="p-3 font-medium">Video</th>
                          <th className="p-3 font-medium">Stock Status</th>
                          <th className="p-3 font-medium">Staff Notes</th>
                          <th className="p-3 font-medium">Search Keywords</th>
                          <th className="p-3 font-medium">Color/Variant</th>
                          <th className="p-3 font-medium">Needs Verification</th>
                          <th className="p-3 font-medium">Floor Display</th>
                          <th className="p-3 font-medium sticky right-0 bg-slate-950">ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody className="text-[10px] text-slate-300">
                        {products.filter(p => !sheetSearch || p.n.toLowerCase().includes(sheetSearch.toLowerCase()) || p.pn?.toLowerCase().includes(sheetSearch.toLowerCase())).map((p, index) => {
                          const rowNum = String(p.displayOrder || index + 1);
                          const isSelected = displayFloorSelection.includes(rowNum);

                          return (
                            <tr key={p.id} onClick={() => setEditingProduct(p)} className="border-b border-slate-800/50 hover:bg-slate-800/30 group cursor-pointer">
                              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                <label className="flex items-center gap-2 cursor-pointer bg-slate-900 hover:bg-slate-800 border border-slate-700 px-2 py-1 rounded transition-colors">
                                  <input 
                                    type="checkbox"
                                    className="accent-blue-500 w-4 h-4"
                                    checked={isSelected}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setDisplayFloorSelection(prev => [...prev, rowNum]);
                                      } else {
                                        setDisplayFloorSelection(prev => prev.filter(r => r !== rowNum));
                                      }
                                    }}
                                  />
                                  <span className={`font-bold ${isSelected ? 'text-emerald-400' : 'text-slate-400'}`}>SHOW</span>
                                </label>
                              </td>
                              <td className="p-3 font-mono">{rowNum}</td>
                            <td className="p-3">{p.brand}</td>
                            <td className="p-3 font-mono text-[var(--yl)]">{p.pn || "—"}</td>
                            <td className="p-3">{p.cat}</td>
                            <td className="p-3 truncate max-w-[150px]">{p.desc}</td>
                            <td className="p-3 truncate max-w-[150px]">{p.bullets}</td>
                            <td className="p-3 truncate max-w-[150px]">{p.sp}</td>
                            <td className="price p-3">{p.price}</td>
                            <td className="p-3">{p.assuranceLayer}</td>
                            <td className="p-3 truncate max-w-[100px]">{p.assuranceText}</td>
                            <td className="p-3">{p.laggardLayer}</td>
                            <td className="p-3 truncate max-w-[100px]">{p.laggardPromoText}</td>
                            <td className="p-3 truncate max-w-[100px]">{p.imgManual}</td>
                            <td className="p-3">{p.imgFront}</td>
                            <td className="p-3">{p.imgSide}</td>
                            <td className="p-3">{p.imgBack}</td>
                            <td className="p-3">{p.imgTop}</td>
                            <td className="p-3">{p.imgVideo}</td>
                            <td className="p-3">{p.stock}</td>
                            <td className="p-3 truncate max-w-[100px]">{p.staffNotes}</td>
                            <td className="p-3 truncate max-w-[100px]">{p.searchKeywords}</td>
                            <td className="p-3">{p.color}</td>
                            <td className="p-3">{p.needsVerification}</td>
                            <td className="p-3">{p.floorDisplay}</td>
                            <td className="p-3 flex gap-2 sticky right-0 bg-slate-900 group-hover:bg-slate-800/80">
                              <button onClick={(e) => { e.stopPropagation(); setEditingProduct(p); }} className="p-1.5 bg-slate-800 rounded hover:bg-slate-700 text-blue-400" title="Edit Row">
                                📝
                              </button>
                              <button onClick={(e) => e.stopPropagation()} className="p-1.5 bg-slate-800 rounded hover:bg-slate-700 text-red-400" title="Delete Row">
                                🗑️
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      </tbody>
                    </table>
                  </div>
                  <div className="p-3 bg-slate-950/50 flex flex-col gap-1 border-t border-slate-800">
                    <p className="text-[9px] text-[var(--mu)] flex items-center gap-1.5">💡 Tap the 📝 icon to edit a row</p>
                    <p className="text-[9px] text-[var(--mu)] flex items-center gap-1.5">💡 Tap any cell to edit</p>
                    <p className="text-[9px] text-[var(--mu)] flex items-center gap-1.5">💡 Swipe left on a row for quick actions</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Modal for editing product */}
            {editingProduct && (
              <div className="fixed inset-0 z-[1050] flex items-center justify-center p-4 bg-[#1a2a4a]/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-[var(--border)] rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl">
                  <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950 rounded-t-2xl">
                    <h3 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
                      ✏️ Edit Product <span className="text-[10px] text-slate-500 font-mono">(Row {products.findIndex(p => p.id === editingProduct.id) + 1})</span>
                    </h3>
                    <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-white">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="p-4 overflow-y-auto flex flex-col gap-3 flex-grow">
                    {[
                      { label: "No.", val: products.findIndex(p => p.id === editingProduct.id) + 1 },
                      { label: "Brand", val: editingProduct.n.split(" ")[0] },
                      { label: "Product Code", val: editingProduct.pn || "" },
                      { label: "Category", val: editingProduct.cat },
                      { label: "Description", val: editingProduct.desc },
                      { label: "Bullets", val: "• High Performance" },
                      { label: "Technical Specs", val: editingProduct.sp },
                      { label: "Price (₦)", val: editingProduct.price },
                      { label: "Stock Status", val: "In Stock" },
                      { label: "Floor Display", val: "Yes" },
                    ].map((field, idx) => (
                      <div key={idx} className="flex flex-col gap-1">
                        <label className="text-[10px] text-slate-400 uppercase tracking-wider">{field.label}</label>
                        <input
                          type="text"
                          defaultValue={field.val}
                          className="w-full border border-slate-300 bg-white text-black text-xs rounded-lg p-2.5 outline-none font-mono"
                        />
                      </div>
                    ))}
                    
                    <div className="mt-2 border-t border-slate-800 pt-3">
                      <h4 className="text-[10px] text-[var(--mu)] uppercase tracking-wider mb-2">Media Assets</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {["Front Image", "Side Image", "Back Image", "Top Image"].map(img => (
                          <div key={img} className="bg-slate-950 border border-slate-800 rounded flex justify-between items-center p-2">
                            <span className="text-[9px] text-slate-400">{img}</span>
                            <button className="text-[9px] font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1"><Upload className="w-3 h-3"/> Upload</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4 border-t border-slate-800 bg-slate-950 rounded-b-2xl flex gap-2">
                    <button onClick={() => setEditingProduct(null)} className="flex-1 py-3 bg-[var(--bl)] hover:bg-blue-600 rounded text-xs font-bold text-white uppercase tracking-wider">
                      💾 SAVE CHANGES
                    </button>
                    <button onClick={() => setEditingProduct(null)} className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold text-slate-300 uppercase tracking-wider">
                      ❌ CANCEL
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Master Room */}
            {currentRoom === "master" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <MasterSection
                  session={hitechSession}
                  onSessionChange={updateHiTechSession}
                  onManageTenant={(tenant, initialTab) => {
                    setTenantSelfServiceInitialTenant(tenant);
                    setTenantSelfServiceTab(initialTab || "products");
                    setShowTenantSelfService(true);
                  }}
                  onTenantUpdated={(updated) => {
                    setHubTenants(prev => prev.map(t => t.id === updated.id ? updated : t));
                    if (activeTenantSpace && activeTenantSpace.id === updated.id) {
                      setActiveTenantSpace(updated);
                    }
                    if (authenticatedMerchantSession && authenticatedMerchantSession.id === updated.id) {
                      setAuthenticatedMerchantSession(updated);
                    }
                  }}
                />
              </motion.div>
            )}

            {/* Manager Room */}
            {currentRoom === "manager" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Manager Control Hub. Authorized Managers only. Configure home screen partner badges, review staff logs, or manage sheets." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-emerald-500 font-bold text-base flex items-center gap-2">
                    <Settings className="w-5 h-5" /> Manager Control Hub
                  </h3>
                  <p className="text-xs text-[var(--mu)]">Extensible dashboard for top-level operational configurations.</p>
                </div>

                {!managerIsLoggedIn ? (
                  <form onSubmit={handleManagerLogin} className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-300 uppercase tracking-wider font-mono mb-1">Staff ID</label>
                      <input
                        type="text"
                        autoComplete="username"
                        placeholder="e.g. HTD-003"
                        value={managerLoginCode}
                        onChange={(e) => {
                          setManagerLoginCode(e.target.value.toUpperCase());
                          setManagerError("");
                        }}
                        className="w-full bg-white border border-slate-300 text-sm text-slate-900 rounded-lg p-3 outline-none font-mono uppercase focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-300 uppercase tracking-wider font-mono mb-1">PIN</label>
                      <input
                        type="password"
                        autoComplete="current-password"
                        placeholder="Enter PIN"
                        value={managerLoginPin}
                        onChange={(e) => {
                          setManagerLoginPin(e.target.value);
                          setManagerError("");
                        }}
                        className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg p-3 outline-none text-center font-mono tracking-widest text-lg focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>
                    {managerIsLocked || managerLockedUntil ? (
                      <LockoutCountdownBanner
                        lockedUntil={managerLockedUntil}
                        message={managerError}
                        onExpired={() => {
                          setManagerLockedUntil(null);
                          setManagerIsLocked(false);
                        }}
                      />
                    ) : (
                      managerError && <p className="text-xs text-red-400 font-mono text-center">{managerError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={managerLoginLoading || managerLockRemaining > 0}
                      className="w-full py-3 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 rounded-lg text-xs font-bold text-white uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      {managerLoginLoading ? "Verifying..." : managerLockRemaining > 0 ? "Locked" : "Unlock Manager Hub →"}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-wrap justify-between items-center gap-2 p-3 bg-slate-900 border border-[var(--border)] rounded-xl">
                      <div>
                        <span className="font-bold text-emerald-400 font-mono text-xs block">
                          Welcome, {hitechSession?.name || "Manager"}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {hitechSession?.code} • {hitechSession?.role}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowChangeMyPinModal(true)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                        >
                          <Key className="w-3.5 h-3.5" />
                          <span>Change my PIN</span>
                        </button>
                        <button
                          onClick={() => {
                            const mainUrl = window.location.origin + "/";
                            navigator.clipboard.writeText(mainUrl);
                            setCopiedMainShowroomLink(true);
                            setTimeout(() => setCopiedMainShowroomLink(false), 2500);
                          }}
                          className="px-3 py-1.5 bg-blue-900/60 hover:bg-blue-800 text-blue-200 hover:text-white border border-blue-700/80 rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
                          title="Copy main showroom link to clipboard"
                        >
                          <Link className="w-3.5 h-3.5" />
                          <span>{copiedMainShowroomLink ? "Showroom Link Copied! ✓" : "Copy Main Showroom Link"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateHiTechSession(null);
                            setActiveManagerTab("menu");
                            setManagerError("");
                          }}
                          className="px-2.5 py-1.5 bg-red-950/40 text-red-400 border border-red-900/60 rounded text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Log out</span>
                        </button>
                      </div>
                    </div>

                    {activeManagerTab === "menu" && (
                      <div className="grid grid-cols-2 gap-3">
                        <button onClick={() => setActiveManagerTab("ally")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors">
                          <Handshake className="w-6 h-6 text-blue-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">HubAlly</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Manage Allies & Tracking</p>
                          </div>
                        </button>
                        <button onClick={() => setActiveManagerTab("tenant")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors">
                          <Store className="w-6 h-6 text-emerald-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">HubTenant</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Manage Tenant Spaces</p>
                          </div>
                        </button>
                        <button onClick={() => setActiveManagerTab("people")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors cursor-pointer">
                          <Users className="w-6 h-6 text-purple-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">People</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Staff Accounts &amp; PINs</p>
                          </div>
                        </button>
                        <button onClick={() => setActiveManagerTab("manage-staff")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors">
                          <Users className="w-6 h-6 text-emerald-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">Manage Staff</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">View performance reviews</p>
                          </div>
                        </button>

                        <button onClick={() => setActiveManagerTab("store-settings")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors">
                          <Settings className="w-6 h-6 text-emerald-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">Store Settings</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Manage Bank Details</p>
                          </div>
                        </button>

                        <button onClick={() => setCurrentRoom("sheets")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors">
                          <Database className="w-6 h-6 text-emerald-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">Sheet Manager</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Full access to catalog CSV sync</p>
                          </div>
                        </button>

                        <button onClick={() => setActiveManagerTab("cooperatives")} className="p-4 bg-[var(--dk2)] border border-[var(--border)] rounded-xl flex flex-col gap-2 items-center text-center hover:bg-slate-800 transition-colors cursor-pointer">
                          <Building2 className="w-6 h-6 text-amber-400" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">Cooperatives</h4>
                            <p className="text-[9px] text-[var(--mu)] mt-0.5">Verify Coops &amp; Percentages</p>
                          </div>
                        </button>

                        <button onClick={() => setActiveManagerTab("question-log")} className="p-4 bg-[#0f172a] border-2 border-[#dc2626]/70 rounded-xl flex flex-col gap-2 items-center text-center hover:bg-[#16233b] transition-colors cursor-pointer">
                          <ClipboardList className="w-6 h-6 text-[#dc2626]" />
                          <div>
                            <h4 className="font-bold text-[11px] text-white uppercase">Question Log Review</h4>
                            <p className="text-[9px] text-slate-300 mt-0.5">Review staff customer questions &amp; export CSV</p>
                          </div>
                        </button>
                      </div>
                    )}

                    {activeManagerTab === "ally" && (
                      <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                        <div className="flex justify-between items-center mb-2 border-b border-slate-800 pb-2">
                          <h4 className="font-bold text-[13px] text-white uppercase">HubAlly Configuration</h4>
                          <button onClick={() => setActiveManagerTab("menu")} className="text-[10px] font-bold text-[var(--yl)] uppercase hover:underline">← Back</button>
                        </div>
                        
                        <div className="flex justify-between items-center">
                          <h5 className="text-[10px] uppercase font-bold text-slate-400">Allies Directory</h5>
                          <button onClick={() => setAddingAlly(true)} className="px-3 py-1 bg-blue-600 hover:bg-blue-500 rounded text-[10px] font-bold text-white uppercase tracking-wider">
                            + Add Ally
                          </button>
                        </div>

                        {addingAlly && (
                          <div className="bg-slate-900 border border-blue-900/50 p-4 rounded-xl flex flex-col gap-3">
                            <h6 className="text-[10px] uppercase text-blue-400 font-bold mb-2 border-b border-blue-900/30 pb-1">New Ally Profile</h6>
                            <div className="grid grid-cols-2 gap-3">
                              <input id="ally-name" placeholder="Ally Name (e.g. Jotra)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ally-type" placeholder="Business Type" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ally-desc" placeholder="Description" className="col-span-2 bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ally-logo" placeholder="Logo/Photo URL" className="col-span-2 bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ally-whatsapp" placeholder="WhatsApp (e.g. 080...)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ally-link" placeholder="External Link (Optional)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                            </div>
                            <div className="flex gap-2 mt-2">
                              <button onClick={async () => {
                                const name = (document.getElementById('ally-name') as HTMLInputElement).value;
                                if (!name) return;
                                const id = "ally-" + Date.now();
                                const newAlly: HubAlly = {
                                  id, ally_name: name,
                                  business_type: (document.getElementById('ally-type') as HTMLInputElement).value || "Partner",
                                  description: (document.getElementById('ally-desc') as HTMLInputElement).value || "Hublet Ally",
                                  logo_or_photo: (document.getElementById('ally-logo') as HTMLInputElement).value || "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=200&q=80",
                                  contact_info: { whatsapp: (document.getElementById('ally-whatsapp') as HTMLInputElement).value },
                                  external_link: (document.getElementById('ally-link') as HTMLInputElement).value,
                                  referral_code: name.replace(/\s+/g, '').toUpperCase() + "-" + Math.floor(Math.random()*100),
                                  status: "active", date_added: new Date().toISOString(), referral_count: 0
                                };
                                await saveHubAlly(newAlly);
                                setHubAllies(await fetchHubAllies());
                                setAddingAlly(false);
                              }} className="flex-1 bg-blue-600 hover:bg-blue-500 py-2 rounded text-white text-[10px] font-bold uppercase tracking-wider">Save Ally</button>
                              <button onClick={() => setAddingAlly(false)} className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-2 rounded text-white text-[10px] font-bold uppercase tracking-wider">Cancel</button>
                            </div>
                          </div>
                        )}

                        <div className="w-full h-[150px] bg-slate-950 p-2 border border-slate-800 rounded mb-4 overflow-hidden">
                          <h6 className="text-[9px] uppercase text-slate-500 font-bold mb-1">Referral Performance</h6>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={hubAllies} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                              <XAxis dataKey="ally_name" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                              <Tooltip cursor={{ fill: '#1e293b' }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '4px', fontSize: '10px', color: '#f8fafc' }}/>
                              <Bar dataKey="referral_count" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                          {hubAllies.map(ally => (
                            <div key={ally.id} className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex flex-col gap-2 relative">
                              <div className="flex justify-between items-start">
                                <div>
                                  <h6 className="font-bold text-xs text-white uppercase flex items-center gap-2">
                                    {ally.ally_name}
                                    <span className={`w-2 h-2 rounded-full ${ally.status === 'active' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                  </h6>
                                  <p className="text-[10px] font-mono text-blue-400">Code: {ally.referral_code}</p>
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={async () => {
                                    const nextStatus = ally.status === 'active' ? 'inactive' : 'active';
                                    await saveHubAlly({...ally, status: nextStatus});
                                    setHubAllies(await fetchHubAllies());
                                  }} className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300">
                                    <Globe className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={async () => {
                                    if(confirm("Delete this Ally?")) {
                                      await deleteHubAlly(ally.id);
                                      setHubAllies(await fetchHubAllies());
                                    }
                                  }} className="p-1.5 bg-red-900/40 hover:bg-red-900/80 rounded text-red-400">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <div className="text-[10px] text-slate-400 uppercase tracking-widest border-t border-slate-800 pt-2 flex justify-between">
                                <span>Total Referrals</span>
                                <span className="font-mono text-white bg-slate-800 px-2 rounded">{ally.referral_count || 0}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeManagerTab === "tenant" && (
                      <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-4">
                        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                          <div>
                            <h4 className="font-bold text-[13px] text-white uppercase flex items-center gap-2">
                              <Store className="w-4 h-4 text-emerald-400" /> HubTenant Management
                            </h4>
                            <p className="text-[10px] text-slate-400">Manage rented storefronts, self-service products, and commissions</p>
                          </div>
                          <button onClick={() => { setActiveManagerTab("menu"); setSelectedTenantForProducts(null); }} className="text-[10px] font-bold text-[var(--yl)] uppercase hover:underline">← Back</button>
                        </div>
                        
                        {/* Tenant Product Modal / Sub-view */}
                        {selectedTenantForProducts && (() => {
                          const isNoPriceMgr = db.isNoPriceTenant(selectedTenantForProducts);
                          const resetMgrProductForm = () => {
                            setMgrEditingProduct(null);
                            setMgrProdName("");
                            setMgrProdPrice("");
                            setMgrProdCategory("");
                            setMgrProdDesc("");
                            setMgrProdPhotos([]);
                            setMgrProdPhotoUrlInput("");
                            setMgrProdError("");
                            setAddingProductToTenant(false);
                          };
                          return (
                          <div className="bg-slate-900 border-2 border-emerald-500/50 rounded-xl p-4 flex flex-col gap-3 shadow-xl">
                            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-800 pb-2">
                              <div>
                                <h5 className="text-xs font-black text-white uppercase flex items-center gap-1.5">
                                  <span>📦 Products & Photos:</span>
                                  <span className="text-emerald-400">{selectedTenantForProducts.tenant_name}</span>
                                </h5>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  Code: {selectedTenantForProducts.referral_code}
                                  {isNoPriceMgr ? " • Ask-for-price mode (HiTech WhatsApp)" : ""}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTenantSelfServiceInitialTenant(selectedTenantForProducts);
                                    setTenantSelfServiceTab("gallery");
                                    setShowTenantSelfService(true);
                                  }}
                                  className="px-2.5 py-1 bg-blue-950/90 hover:bg-blue-900 text-blue-300 border border-blue-700/70 rounded text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                                >
                                  🖼 Gallery & Studio
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    setMgrEditingProduct(null);
                                    setMgrProdName("");
                                    setMgrProdPrice("");
                                    setMgrProdCategory(selectedTenantForProducts.category || "");
                                    setMgrProdDesc("");
                                    setMgrProdPhotos([]);
                                    setMgrProdPhotoUrlInput("");
                                    setMgrProdError("");
                                    setAddingProductToTenant(true);
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                                >
                                  + New Product
                                </button>
                                <button 
                                  type="button"
                                  onClick={() => {
                                    resetMgrProductForm();
                                    setSelectedTenantForProducts(null);
                                  }}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-bold cursor-pointer"
                                >
                                  ✕ Close
                                </button>
                              </div>
                            </div>

                            {addingProductToTenant && (
                              <div className="bg-slate-950 border border-emerald-900/60 p-3 rounded-lg flex flex-col gap-2.5">
                                <h6 className="text-[10px] font-bold text-emerald-400 uppercase">
                                  {mgrEditingProduct ? `Edit Product & Photos: ${mgrEditingProduct.product_name}` : "Add New Product to Storefront"}
                                </h6>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input
                                    value={mgrProdName}
                                    onChange={e => setMgrProdName(e.target.value)}
                                    placeholder="Product Name *"
                                    className="bg-slate-900 border border-slate-700 p-2 rounded text-xs text-white"
                                  />
                                  {!isNoPriceMgr ? (
                                    <input
                                      value={mgrProdPrice}
                                      onChange={e => setMgrProdPrice(e.target.value)}
                                      type="number"
                                      placeholder="Price (₦) — leave blank for Price on Request"
                                      className="bg-slate-900 border border-slate-700 p-2 rounded text-xs text-white"
                                    />
                                  ) : (
                                    <div className="bg-slate-900/60 border border-emerald-800/50 p-2 rounded text-[11px] text-emerald-300 font-semibold flex items-center">
                                      No prices shown — customers tap Ask for price
                                    </div>
                                  )}
                                  <input
                                    value={mgrProdCategory}
                                    onChange={e => setMgrProdCategory(e.target.value)}
                                    placeholder="Category (e.g. Printers, Laptops, Accessories, Solar & Power)"
                                    className="sm:col-span-2 bg-slate-900 border border-slate-700 p-2 rounded text-xs text-white"
                                  />
                                  <textarea
                                    value={mgrProdDesc}
                                    onChange={e => setMgrProdDesc(e.target.value)}
                                    placeholder="Product Description (optional)"
                                    rows={2}
                                    className="sm:col-span-2 bg-slate-900 border border-slate-700 p-2 rounded text-xs text-white"
                                  />
                                </div>

                                {/* Multi-photo uploader (uncropped preview) */}
                                <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-2.5 flex flex-col gap-2">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[10px] font-bold text-slate-300 uppercase">
                                      Product Photos ({mgrProdPhotos.length} uploaded — Uncropped)
                                    </span>
                                    <label className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer ${mgrProdUploading ? "bg-slate-700 text-slate-400" : "bg-emerald-600 hover:bg-emerald-500 text-white"}`}>
                                      <Upload className="w-3 h-3" />
                                      <span>{mgrProdUploading ? "Uploading..." : "Upload Photos (Device)"}</span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="hidden"
                                        disabled={mgrProdUploading}
                                        onChange={async (e) => {
                                          const files = e.target.files;
                                          if (!files || files.length === 0) return;
                                          setMgrProdUploading(true);
                                          setMgrProdError("");
                                          try {
                                            const uploaded: string[] = [];
                                            for (let i = 0; i < files.length; i++) {
                                              const url = await uploadToSupabaseStorage(files[i]);
                                              if (url) uploaded.push(url);
                                            }
                                            if (uploaded.length > 0) {
                                              setMgrProdPhotos(prev => {
                                                const next = [...prev];
                                                uploaded.forEach(u => { if (!next.includes(u)) next.push(u); });
                                                return next;
                                              });
                                            }
                                          } catch {
                                            setMgrProdError("Could not upload one or more photos. Please try again.");
                                          } finally {
                                            setMgrProdUploading(false);
                                            e.target.value = "";
                                          }
                                        }}
                                      />
                                    </label>
                                  </div>
                                  <div className="flex gap-1.5">
                                    <input
                                      type="text"
                                      value={mgrProdPhotoUrlInput}
                                      onChange={e => setMgrProdPhotoUrlInput(e.target.value)}
                                      placeholder="Or paste photo URL..."
                                      className="flex-1 bg-slate-950 border border-slate-700 px-2.5 py-1.5 rounded text-xs text-white outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const trimmed = mgrProdPhotoUrlInput.trim();
                                        if (!trimmed) return;
                                        setMgrProdPhotos(prev => prev.includes(trimmed) ? prev : [...prev, trimmed]);
                                        setMgrProdPhotoUrlInput("");
                                      }}
                                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 rounded text-[10px] font-bold uppercase cursor-pointer"
                                    >
                                      Add URL
                                    </button>
                                  </div>
                                  {mgrProdPhotos.length > 0 ? (
                                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                                      {mgrProdPhotos.map((pUrl, pIdx) => (
                                        <div key={`${pUrl}-${pIdx}`} className="bg-slate-950 border border-slate-800 rounded-lg p-1 flex flex-col gap-1">
                                          <div className="aspect-square bg-slate-950 rounded overflow-hidden flex items-center justify-center">
                                            <img src={pUrl} alt={`Photo ${pIdx + 1}`} className="w-full h-full object-contain" />
                                          </div>
                                          <div className="flex items-center justify-between gap-1">
                                            {pIdx === 0 ? (
                                              <span className="text-[8px] font-bold text-emerald-400 uppercase px-1">Cover</span>
                                            ) : (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setMgrProdPhotos(prev => {
                                                    const next = [...prev];
                                                    const [moved] = next.splice(pIdx, 1);
                                                    next.unshift(moved);
                                                    return next;
                                                  });
                                                }}
                                                className="text-[8px] font-bold text-blue-300 hover:text-blue-200 uppercase px-1 cursor-pointer"
                                              >
                                                Cover
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => setMgrProdPhotos(prev => prev.filter((_, i) => i !== pIdx))}
                                              className="text-[8px] font-bold text-red-400 hover:text-red-300 uppercase px-1 cursor-pointer"
                                            >
                                              Remove
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-slate-500 italic">No photos attached yet.</p>
                                  )}
                                </div>

                                {mgrProdError && (
                                  <p className="text-[11px] text-red-400 font-semibold">{mgrProdError}</p>
                                )}

                                <div className="flex gap-2 mt-1">
                                  <button
                                    type="button"
                                    disabled={mgrProdUploading}
                                    onClick={async () => {
                                      const trimmedName = mgrProdName.trim();
                                      if (!trimmedName) {
                                        setMgrProdError("Product name is required.");
                                        return;
                                      }
                                      const priceNum = isNoPriceMgr
                                        ? null
                                        : (mgrProdPrice.trim() ? parseFloat(mgrProdPrice) : null);
                                      const cleanPhotos = mgrProdPhotos.map(p => p.trim()).filter(Boolean);
                                      const generatedProdId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                                        ? crypto.randomUUID()
                                        : ("prod-" + Date.now());
                                      const nextProd: HubTenantProduct = {
                                        id: mgrEditingProduct ? mgrEditingProduct.id : generatedProdId,
                                        tenant_id: selectedTenantForProducts.id,
                                        product_name: trimmedName,
                                        price: priceNum,
                                        unit: mgrEditingProduct?.unit,
                                        category: mgrProdCategory.trim() || selectedTenantForProducts.category,
                                        photo_url: cleanPhotos[0] || "",
                                        photos: cleanPhotos,
                                        description: mgrProdDesc.trim(),
                                        in_stock: mgrEditingProduct ? mgrEditingProduct.in_stock : true,
                                        date_added: mgrEditingProduct?.date_added || new Date().toISOString(),
                                        updated_at: new Date().toISOString()
                                      };
                                      await db.saveTenantProduct(nextProd);
                                      const updatedList = await db.fetchTenantProducts(selectedTenantForProducts.id);
                                      setTenantProductsList(updatedList);
                                      if (activeTenantSpace && activeTenantSpace.id === selectedTenantForProducts.id) {
                                        setCurrentTenantProducts(updatedList.filter(p => p.in_stock));
                                      }
                                      resetMgrProductForm();
                                    }}
                                    className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 rounded text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                                  >
                                    {mgrEditingProduct ? "Update Product" : "Save Product"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={resetMgrProductForm}
                                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300 text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
                              {tenantProductsList.length === 0 ? (
                                <p className="text-[11px] text-slate-500 text-center py-4 italic">No products listed for this tenant yet.</p>
                              ) : (
                                tenantProductsList.map(prod => {
                                  const prodPhotos = db.getProductPhotos(prod);
                                  return (
                                  <div key={prod.id} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 flex justify-between items-center gap-2 text-xs">
                                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                      {prodPhotos[0] ? (
                                        <div className="w-10 h-10 rounded bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center flex-shrink-0">
                                          <img src={prodPhotos[0]} alt="" className="w-full h-full object-contain" />
                                        </div>
                                      ) : (
                                        <div className="w-10 h-10 rounded bg-slate-800 flex items-center justify-center flex-shrink-0"><Store className="w-4 h-4 text-slate-500"/></div>
                                      )}
                                      <div className="min-w-0">
                                        <h6 className="font-bold text-white truncate">{prod.product_name}</h6>
                                        <p className="text-[10px] text-emerald-400 font-mono">
                                          {isNoPriceMgr
                                            ? "Ask for price (HiTech WhatsApp)"
                                            : (prod.price ? `₦${Number(prod.price).toLocaleString()}` : "Price on request")}
                                          {prod.category ? ` • ${prod.category}` : ""}
                                          {prodPhotos.length > 0 ? ` • ${prodPhotos.length} photo${prodPhotos.length > 1 ? "s" : ""}` : " • No photos"}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMgrEditingProduct(prod);
                                          setMgrProdName(prod.product_name || "");
                                          setMgrProdPrice(prod.price ? String(prod.price) : "");
                                          setMgrProdCategory(prod.category || "");
                                          setMgrProdDesc(prod.description || "");
                                          setMgrProdPhotos(db.getProductPhotos(prod));
                                          setMgrProdPhotoUrlInput("");
                                          setMgrProdError("");
                                          setAddingProductToTenant(true);
                                        }}
                                        className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-950 text-blue-300 border border-blue-800 hover:bg-blue-900 cursor-pointer"
                                      >
                                        Edit / Photos
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await db.saveTenantProduct({ ...prod, in_stock: !prod.in_stock });
                                          const refreshed = await db.fetchTenantProducts(selectedTenantForProducts.id);
                                          setTenantProductsList(refreshed);
                                          if (activeTenantSpace && activeTenantSpace.id === selectedTenantForProducts.id) {
                                            setCurrentTenantProducts(refreshed.filter(p => p.in_stock));
                                          }
                                        }}
                                        className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase cursor-pointer ${prod.in_stock ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-red-950 text-red-400 border border-red-800'}`}
                                      >
                                        {prod.in_stock ? "In Stock" : "Out of Stock"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          if (confirm(`Delete ${prod.product_name}?`)) {
                                            await db.deleteTenantProduct(prod.id, selectedTenantForProducts.id);
                                            const refreshed = await db.fetchTenantProducts(selectedTenantForProducts.id);
                                            setTenantProductsList(refreshed);
                                            if (activeTenantSpace && activeTenantSpace.id === selectedTenantForProducts.id) {
                                              setCurrentTenantProducts(refreshed.filter(p => p.in_stock));
                                            }
                                          }
                                        }}
                                        className="p-1 bg-red-950/60 hover:bg-red-900 rounded text-red-400 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );})
                              )}
                            </div>
                          </div>
                        );})()}

                        <div className="flex justify-between items-center">
                          <h5 className="text-[10px] uppercase font-bold text-slate-400">Active Tenants ({hubTenants.length})</h5>
                          <button onClick={() => { setMgrNewTenantPin(""); setMgrTenantFormError(""); setAddingTenant(true); }} className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 rounded text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1 cursor-pointer">
                            <Plus className="w-3 h-3" /> Add Tenant
                          </button>
                        </div>

                        {addingTenant && (
                          <div className="bg-slate-900 border border-emerald-900/50 p-4 rounded-xl flex flex-col gap-3">
                            <h6 className="text-[10px] uppercase text-emerald-400 font-bold mb-1 border-b border-emerald-900/30 pb-1">New Tenant Registration</h6>
                            <div className="grid grid-cols-2 gap-2.5">
                              <input id="ten-name" placeholder="Tenant / Brand Name *" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-cat" placeholder="Category (e.g. Solar, Home Essentials)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-code" placeholder="Referral Code (e.g. SHEMAU01)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs font-mono uppercase text-white" />
                              <input id="ten-comm" type="number" step="0.1" defaultValue="1.0" placeholder="Commission % (e.g. 1.0)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <textarea id="ten-desc" placeholder="Bio / Storefront Description" rows={2} className="col-span-2 bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-photo" placeholder="Primary Photo URL" className="col-span-2 bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-whatsapp" placeholder="WhatsApp (e.g. +234...)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-phone" placeholder="Phone Number" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-email" placeholder="Email Address (Optional)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input id="ten-pixel" placeholder="Meta Pixel ID (Optional)" className="bg-slate-950 border border-slate-800 p-2 rounded text-xs text-white" />
                              <input
                                type="password"
                                inputMode="numeric"
                                autoComplete="new-password"
                                value={mgrNewTenantPin}
                                onChange={e => setMgrNewTenantPin(e.target.value.replace(/\s+/g, ""))}
                                placeholder="Owner PIN (6+ digits, optional)"
                                className="col-span-2 bg-slate-950 border border-amber-700/70 p-2 rounded text-xs font-mono text-white"
                              />
                            </div>
                            {mgrTenantFormError && (
                              <p className="text-[11px] text-red-400 font-semibold">{mgrTenantFormError}</p>
                            )}
                            <div className="flex gap-2 mt-2">
                              <button onClick={async () => {
                                const name = (document.getElementById('ten-name') as HTMLInputElement).value.trim();
                                if (!name) {
                                  setMgrTenantFormError("Tenant name is required.");
                                  return;
                                }
                                const pinCandidate = mgrNewTenantPin.trim();
                                if (pinCandidate && pinCandidate.length < 6) {
                                  setMgrTenantFormError("Owner PIN must be at least 6 digits (or leave blank and set via PIN button later).");
                                  return;
                                }
                                setMgrTenantFormError("");
                                const codeInput = (document.getElementById('ten-code') as HTMLInputElement).value.toUpperCase().trim();
                                const code = codeInput || name.replace(/\s+/g, '').toUpperCase() + "-" + Math.floor(Math.random()*100);
                                const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                                  ? crypto.randomUUID()
                                  : ("tenant-" + Date.now());
                                const primaryPhoto = (document.getElementById('ten-photo') as HTMLInputElement).value.trim();
                                const newTenant: HubTenant = {
                                  id, 
                                  tenant_name: name,
                                  category: (document.getElementById('ten-cat') as HTMLInputElement).value || "Partner",
                                  description: (document.getElementById('ten-desc') as HTMLTextAreaElement).value || "Hublet Tenant",
                                  photos: db.ensure30PhotoSlots(primaryPhoto ? [primaryPhoto] : []),
                                  contact_info: { 
                                    whatsapp: (document.getElementById('ten-whatsapp') as HTMLInputElement).value,
                                    phone: (document.getElementById('ten-phone') as HTMLInputElement).value,
                                    email: (document.getElementById('ten-email') as HTMLInputElement).value
                                  },
                                  invoicing_enabled: true,
                                  referral_code: code,
                                  assigned_by: "manager",
                                  commission_rate: parseFloat((document.getElementById('ten-comm') as HTMLInputElement).value || "1.0"),
                                  pixel_id: (document.getElementById('ten-pixel') as HTMLInputElement).value,
                                  status: "active", 
                                  date_added: new Date().toISOString(), 
                                  referral_entries: 0, 
                                  discovery_entries: 0
                                };
                                await saveHubTenant(newTenant);
                                // Notify Master
                                await db.createMasterTenantNotification({
                                  tenant_id: newTenant.id,
                                  tenant_name: newTenant.tenant_name,
                                  referral_code: newTenant.referral_code,
                                  created_by: "manager",
                                  acknowledged: false
                                });
                                setHubTenants(await fetchHubTenants());
                                setMgrNewTenantPin("");
                                setAddingTenant(false);
                                if (pinCandidate) {
                                  setPendingManagerTenantPinSet({
                                    referralCode: code,
                                    tenantName: newTenant.tenant_name,
                                    newPin: pinCandidate
                                  });
                                }
                              }} className="flex-1 bg-emerald-600 hover:bg-emerald-500 py-2 rounded text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer">Save Tenant & Notify Master</button>
                              <button onClick={() => { setMgrNewTenantPin(""); setMgrTenantFormError(""); setAddingTenant(false); }} className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-2 rounded text-white text-[10px] font-bold uppercase tracking-wider cursor-pointer">Cancel</button>
                            </div>
                          </div>
                        )}

                        {/* Traffic Overview Chart */}
                        <div className="w-full h-[150px] bg-slate-950 p-2 border border-slate-800 rounded mb-1 overflow-hidden">
                          <h6 className="text-[9px] uppercase text-slate-500 font-bold mb-1">Traffic Insights (Entries)</h6>
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={hubTenants} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                              <XAxis dataKey="tenant_name" tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                              <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                              <Tooltip cursor={{ fill: '#1e293b' }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '4px', fontSize: '10px', color: '#f8fafc' }}/>
                              <Bar dataKey="referral_entries" fill="#10b981" name="Referral (Code)" stackId="a" />
                              <Bar dataKey="discovery_entries" fill="#3b82f6" name="Discovery (Browse)" stackId="a" radius={[2, 2, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>

                        {/* Tenants List */}
                        <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto pr-1">
                          {hubTenants.map(tenant => {
                            const trialBadge = db.getTenantTrialSummary(tenant);
                            return (
                            <div key={tenant.id} className="bg-slate-950 border border-slate-800 p-3 rounded-xl flex flex-col gap-2 relative">
                              <div className="flex flex-wrap justify-between items-start gap-2">
                                <div>
                                  <h6 className="font-bold text-xs text-white uppercase flex flex-wrap items-center gap-2">
                                    {tenant.tenant_name}
                                    <span className={`w-2 h-2 rounded-full ${tenant.status === 'active' || tenant.status === 'trial' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                                    {trialBadge && (
                                      <span className="text-[9px] font-mono font-semibold bg-amber-950/90 text-amber-300 border border-amber-700/70 px-1.5 py-0.5 rounded normal-case">
                                        {trialBadge}
                                      </span>
                                    )}
                                  </h6>
                                  <p className="text-[10px] font-mono text-emerald-400 mt-0.5">
                                    Code: <strong className="text-white">{tenant.referral_code}</strong> • {tenant.commission_rate ?? 1.0}% Comm
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  <button 
                                    onClick={() => {
                                      const tenantUrl = `${window.location.origin}/?tenant=${tenant.referral_code}`;
                                      navigator.clipboard.writeText(tenantUrl);
                                      setTenantPinNotice({ ok: true, message: `Copied link for ${tenant.tenant_name}: ${tenantUrl}` });
                                    }}
                                    className="px-2 py-1 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 rounded text-[10px] font-bold flex items-center gap-1 border border-emerald-800/80 cursor-pointer"
                                    title="Copy shareable link (?tenant=CODE)"
                                  >
                                    <Link className="w-3 h-3 text-emerald-400" />
                                    <span>Link</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setManagerPhotoTenant(tenant)}
                                    className="px-2 py-1 bg-blue-950/90 hover:bg-blue-900 text-blue-200 rounded text-[10px] font-bold flex items-center gap-1 border border-blue-700/80 cursor-pointer"
                                    title="Upload tenant logo or photos to hitech-images"
                                  >
                                    <Camera className="w-3 h-3 text-blue-300" />
                                    <span>Upload photo / logo</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTenantSelfServiceInitialTenant(tenant);
                                      setTenantSelfServiceTab("products");
                                      setShowTenantSelfService(true);
                                    }}
                                    className="px-2 py-1 bg-blue-950/80 hover:bg-blue-900 text-blue-300 rounded text-[10px] font-bold flex items-center gap-1 border border-blue-800/80 cursor-pointer"
                                    title="Open Studio to Upload Gallery & Product Photos"
                                  >
                                    <Camera className="w-3 h-3 text-blue-400" />
                                    <span>Studio & Photos</span>
                                  </button>
                                  <button 
                                    onClick={() => setSelectedTenantForProducts(tenant)}
                                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded text-[10px] font-bold flex items-center gap-1 border border-slate-700 cursor-pointer"
                                    title="Manage Products"
                                  >
                                    <Box className="w-3 h-3" />
                                    <span>Products</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setMasterEditingPinTenant(tenant);
                                      setTenantPinFirst("");
                                      setTenantPinConfirm("");
                                      setTenantPinModalError("");
                                    }}
                                    className="px-2 py-1 bg-amber-950/80 hover:bg-amber-900 text-amber-300 rounded text-[10px] font-bold flex items-center gap-1 border border-amber-800/80 cursor-pointer"
                                    title="Set Tenant PIN"
                                  >
                                    <Key className="w-3 h-3 text-amber-400" />
                                    <span>PIN</span>
                                  </button>
                                  <button onClick={async () => {
                                    const nextStatus = tenant.status === 'active' ? 'inactive' : 'active';
                                    await saveHubTenant({...tenant, status: nextStatus});
                                    setHubTenants(await fetchHubTenants());
                                  }} className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded text-slate-300" title="Toggle Active">
                                    <Globe className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={async () => {
                                    if(confirm(`Delete tenant ${tenant.tenant_name}?`)) {
                                      await deleteHubTenant(tenant.id);
                                      setHubTenants(await fetchHubTenants());
                                    }
                                  }} className="p-1.5 bg-red-900/40 hover:bg-red-900/80 rounded text-red-400" title="Delete">
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 uppercase tracking-widest border-t border-slate-800 pt-2 mt-1">
                                <div className="flex flex-col gap-0.5">
                                  <span>Referral (📤)</span>
                                  <span className="font-mono text-emerald-400 font-bold bg-emerald-950/30 px-2 py-0.5 rounded border border-emerald-900/50 w-fit">{tenant.referral_entries || 0}</span>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  <span>Discovery (📥)</span>
                                  <span className="font-mono text-blue-400 font-bold bg-blue-950/30 px-2 py-0.5 rounded border border-blue-900/50 w-fit">{tenant.discovery_entries || 0}</span>
                                </div>
                              </div>
                            </div>
                          );})}
                        </div>

                        {/* Commission Ledger Section */}
                        <div className="border-t border-slate-800 pt-3 flex flex-col gap-2.5">
                          <div className="flex justify-between items-center">
                            <h5 className="text-xs font-bold text-white uppercase flex items-center gap-1.5">
                              <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Commission Ledger ({tenantCommissions.length})
                            </h5>
                            <button 
                              onClick={async () => setTenantCommissions(await db.fetchTenantCommissions())}
                              className="text-[9px] text-slate-400 hover:text-white uppercase font-mono"
                            >
                              ↻ Refresh
                            </button>
                          </div>

                          {tenantCommissions.length === 0 ? (
                            <p className="text-[10px] text-slate-500 font-mono text-center py-3 bg-slate-950 rounded-lg border border-slate-800">
                              No commission entries recorded yet. Commissions auto-generate when a tenant referral code is used on an invoice.
                            </p>
                          ) : (
                            <div className="flex flex-col gap-2 max-h-[220px] overflow-y-auto pr-1">
                              {tenantCommissions.map(comm => (
                                <div key={comm.id} className="p-2.5 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-center text-xs">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-white">{comm.tenant_name || "Tenant"}</span>
                                      <span className="text-[9px] font-mono text-slate-500">#{comm.invoice_reference}</span>
                                    </div>
                                    <p className="text-[10px] text-slate-400">
                                      Sale: ₦{Number(comm.sale_amount).toLocaleString()} @ {comm.commission_rate_applied}% = <strong className="text-emerald-400">₦{Number(comm.commission_amount).toLocaleString()}</strong>
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${comm.status === 'Paid' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : comm.status === 'Reversed' ? 'bg-red-950 text-red-400 border border-red-800' : 'bg-amber-950 text-amber-400 border border-amber-800'}`}>
                                      {comm.status}
                                    </span>
                                    {comm.status === 'Pending' && (
                                      <button
                                        onClick={async () => {
                                          await db.updateCommissionStatus(comm.id, 'Paid');
                                          setTenantCommissions(await db.fetchTenantCommissions());
                                        }}
                                        className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[9px] font-bold uppercase"
                                      >
                                        Mark Paid
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        {/* Tenant PIN Action Feedback */}
                        {tenantPinNotice && (
                          <div className={`p-3 rounded-xl text-xs font-mono flex items-center justify-between border ${tenantPinNotice.ok ? "bg-emerald-950/90 border-emerald-700 text-emerald-200" : "bg-red-950/90 border-red-700 text-red-200"}`}>
                            <span>{tenantPinNotice.message}</span>
                            <button type="button" onClick={() => setTenantPinNotice(null)} className="text-slate-300 hover:text-white ml-2 cursor-pointer">✕</button>
                          </div>
                        )}
                      </div>
                    )}

                    {activeManagerTab === "people" && hitechSession && (
                      <ManagerPeopleSection session={hitechSession} onBack={() => setActiveManagerTab("menu")} />
                    )}

                    {activeManagerTab === "cooperatives" && hitechSession && (
                      <ManagerCooperativesSection session={hitechSession} onBack={() => setActiveManagerTab("menu")} />
                    )}

                    {activeManagerTab === "question-log" && hitechSession && (
                      <ManagerQuestionLogReview session={hitechSession} onBack={() => setActiveManagerTab("menu")} />
                    )}

                    {activeManagerTab === "manage-staff" && (<ManagerManageStaff onBack={() => setActiveManagerTab("menu")} />)}

                    {activeManagerTab === "store-settings" && (
                      <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-4">
                        <div className="flex justify-between items-center mb-2 border-b border-slate-800 pb-2">
                          <h4 className="font-bold text-[13px] text-white uppercase">Store Settings</h4>
                          <button onClick={() => setActiveManagerTab("menu")} className="text-[10px] font-bold text-[var(--yl)] uppercase hover:underline">← Back</button>
                        </div>
                        <div className="flex flex-col gap-3">
                          <h5 className="font-bold text-xs text-[var(--yl)] uppercase">Bank Details</h5>
                          <p className="text-[10px] text-[var(--mu)] leading-relaxed">Update the store's bank details for receipts and payments.</p>
                          <input
                            type="text"
                            value={bankInfo}
                            onChange={(e) => { setBankInfo(e.target.value); localStorage.setItem("ht_bank_info", e.target.value); }}
                            className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2 outline-none font-mono"
                          />
                        </div>

                        <StorefrontEnquirySettingsCard />
                      </div>
                    )}

                  </div>
                )}
              </motion.div>
            )}

            {/* Shadow School Room */}
            {currentRoom === "school" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4 text-left">
                <Teleprompter text="Welcome to the HiTech Shadow School! We train youths on digital marketing, computer repairs, solar solutions, and entrepreneurship. Apply now to join the next cohort and build your future." />
                
                {/* About Section */}
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)] flex flex-col gap-3">
                  <h3 className="text-emerald-400 font-bold text-base flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-emerald-400" /> 🎯 ABOUT THE SHADOW SCHOOL
                  </h3>
                  <p className="text-xs text-[var(--mu)] leading-relaxed">
                    The HiTech Shadow School is a hands-on training program designed to equip youths with practical skills in:
                  </p>
                  
                  <div className="grid grid-cols-2 gap-2 my-1">
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="text-emerald-400 text-lg">🔧</span> Computer Repairs
                    </div>
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="text-emerald-400 text-lg">📈</span> Digital Marketing
                    </div>
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="text-emerald-400 text-lg">☀️</span> Solar Repairs
                    </div>
                    <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-xs text-slate-300 flex items-center gap-1.5">
                      <span className="text-emerald-400 text-lg">💡</span> Entrepreneurship
                    </div>
                  </div>

                  <div className="border-t border-slate-800/80 pt-3 mt-1 flex flex-col gap-2 font-mono text-[10px] text-slate-400">
                    <div className="flex justify-between">
                      <span className="text-slate-500 uppercase">📍 Location:</span>
                      <span className="text-slate-200">HiTech Distributors Showroom, Warri</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 uppercase">⏳ Duration:</span>
                      <span className="text-slate-200">3 Months (Intensive Training)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 uppercase">👥 Cohort Size:</span>
                      <span className="text-emerald-400">Limited slots available</span>
                    </div>
                  </div>
                </div>

                {/* Application Form */}
                <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-1">
                    <span className="text-xs uppercase tracking-wider font-mono text-emerald-400 font-bold">📝 APPLICATION FORM</span>
                  </div>

                  {schSuccess ? (
                    <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 rounded-lg text-xs text-emerald-300 text-center flex flex-col items-center gap-2 my-2">
                      <CheckCircle className="w-8 h-8 text-emerald-400 animate-bounce" />
                      <p className="font-bold">{schSuccess}</p>
                      <button 
                        onClick={() => setSchSuccess(null)}
                        className="mt-2 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-[10px] font-bold rounded uppercase text-white transition-colors"
                      >
                        Submit another application
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleShadowSchoolSubmit} className="flex flex-col gap-3">
                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Full Name *</label>
                        <input
                          type="text"
                          required
                          placeholder="Enter your full name"
                          value={schName}
                          onChange={(e) => setSchName(e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Phone Number *</label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. 0703 272 4432"
                            value={schPhone}
                            onChange={(e) => setSchPhone(e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Age *</label>
                          <input
                            type="number"
                            required
                            min="10"
                            max="120"
                            placeholder="Your Age"
                            value={schAge}
                            onChange={(e) => setSchAge(e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Email Address *</label>
                        <input
                          type="email"
                          required
                          placeholder="name@example.com"
                          value={schEmail}
                          onChange={(e) => setSchEmail(e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Program of Interest *</label>
                        <div className="relative">
                          <select
                            required
                            value={schProgram}
                            onChange={(e) => setSchProgram(e.target.value)}
                            className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500 cursor-pointer appearance-none"
                          >
                            <option value="Computer Repairs">🔧 Computer Repairs</option>
                            <option value="Digital Marketing">📈 Digital Marketing</option>
                            <option value="Solar Repairs">☀️ Solar Repairs</option>
                            <option value="Entrepreneurship">💡 Entrepreneurship</option>
                          </select>
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500">
                            ▼
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Why do you want to join? *</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Briefly state your purpose or reasons for joining..."
                          value={schReason}
                          onChange={(e) => setSchReason(e.target.value)}
                          className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none w-full focus:border-emerald-500 resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submittingSch}
                        className="w-full py-3 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:from-emerald-800 disabled:to-emerald-700 rounded-lg text-xs font-bold text-white uppercase tracking-wider mt-2 transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/20"
                      >
                        {submittingSch ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            SUBMITTING APPLICATION...
                          </>
                        ) : (
                          "SUBMIT APPLICATION"
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </motion.div>
            )}

            {/* Staff Room Room */}
            {currentRoom === "staff" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4">
                <Teleprompter text="Welcome to the Staff Room! This is your control center. Manage the Display Floor layout, configure presets, and update product data. Only authorized staff have access." />
                <div className="p-4 rounded-xl bg-slate-900 border border-[var(--border)]">
                  <h3 className="text-red-500 font-bold text-base flex items-center gap-2">
                    <Lock className="w-5 h-5" /> Staff Corner Portal
                  </h3>
                  <p className="text-xs text-[var(--mu)]">Private access terminal for company operators. Sync sheet CSV files, toggle availability, and check repair queues.</p>
                </div>

                {!staffIsLoggedIn ? (
                  <form onSubmit={handleStaffLogin} className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                    <div>
                      <label className="block text-[10px] text-slate-300 uppercase tracking-wider font-mono mb-1">Staff ID</label>
                      <input
                        type="text"
                        autoComplete="username"
                        placeholder="e.g. HTD-031"
                        value={staffLoginCode}
                        onChange={(e) => {
                          setStaffLoginCode(e.target.value.toUpperCase());
                          setStaffError("");
                        }}
                        className="w-full bg-white border border-slate-300 text-sm text-slate-900 rounded-lg p-3 outline-none font-mono uppercase focus:ring-2 focus:ring-blue-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-300 uppercase tracking-wider font-mono mb-1">PIN</label>
                      <input
                        type="password"
                        autoComplete="current-password"
                        placeholder="Enter your PIN"
                        value={staffLoginPin}
                        onChange={(e) => {
                          setStaffLoginPin(e.target.value);
                          setStaffError("");
                        }}
                        className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg p-3 outline-none text-center font-mono tracking-widest text-lg focus:ring-2 focus:ring-blue-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>
                    {staffIsLocked || staffLockedUntil ? (
                      <LockoutCountdownBanner
                        lockedUntil={staffLockedUntil}
                        message={staffError}
                        onExpired={() => {
                          setStaffLockedUntil(null);
                          setStaffIsLocked(false);
                        }}
                      />
                    ) : (
                      staffError && <p className="text-xs text-red-400 font-mono text-center">{staffError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={staffLoginLoading || staffLockRemaining > 0}
                      className="w-full py-3 bg-[var(--bl)] hover:bg-blue-600 disabled:opacity-50 rounded-lg text-xs font-bold text-white uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      {staffLoginLoading ? "Verifying..." : staffLockRemaining > 0 ? "Locked" : "Unlock Portal →"}
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-col gap-4">
                    {/* Logged in tools */}
                    <div className="p-3 bg-slate-900 border border-[var(--border)] rounded-xl flex flex-wrap justify-between items-center gap-2 text-xs">
                      <div>
                        <span className="font-bold text-emerald-400 font-mono block">
                          Welcome, {hitechSession?.name || "Staff"}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">
                          {hitechSession?.code} • {hitechSession?.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowChangeMyPinModal(true)}
                          className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                        >
                          <Key className="w-3 h-3" />
                          <span>Change my PIN</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateHiTechSession(null);
                            setStaffError("");
                          }}
                          className="px-2.5 py-1.5 bg-red-950/40 text-red-400 border border-red-900/60 rounded text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Log out</span>
                        </button>
                      </div>
                    </div>

                    {/* Prominent Customer Question Log Entry Button */}
                    <button
                      type="button"
                      onClick={() => setShowQuestionLog(true)}
                      className="w-full py-3.5 px-4 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] border-2 border-white/25 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-lg cursor-pointer transition-colors"
                    >
                      <ClipboardList className="w-5 h-5 text-white shrink-0" />
                      <span>Customer Question Log</span>
                    </button>

                    {/* Cooperative Requests Button */}
                    <button
                      type="button"
                      onClick={() => setShowStaffCoopRequests((prev) => !prev)}
                      className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#1a2a4a] text-black font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-md cursor-pointer transition-colors"
                      style={{ backgroundColor: "#facc15", color: "#0f172a" }}
                    >
                      <Building2 className="w-5 h-5 text-black shrink-0" />
                      <span>
                        {showStaffCoopRequests ? "Close Cooperative requests" : "Cooperative requests"}
                      </span>
                    </button>

                    {showStaffCoopRequests && hitechSession && (
                      <StaffCoopRequestsSection
                        session={hitechSession}
                        onBack={() => setShowStaffCoopRequests(false)}
                      />
                    )}

                    {/* Dynamic Preset Switch */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)]">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase mb-2">Preset Adjuster</h4>

                      {/* Staff-only store-wide preset ordering saved to Supabase hitech_store_settings.active_preset */}
                      <div className="mb-4 pb-4 border-b border-slate-800 flex flex-col gap-2">
                        <p className="text-[11px] uppercase font-black text-[var(--yl)] tracking-wider">
                          WHAT CUSTOMERS SEE FIRST
                        </p>
                        <p className="text-[10px] text-[var(--mu)] leading-relaxed">
                          Tick one or more presets and set their order using the up/down arrows. Saved to the database for every customer and device.
                        </p>
                        <div className="flex flex-col gap-1.5 mt-1">
                          {[
                            ...draftStorePresets,
                            ...ALL_PRESETS.filter(p => !draftStorePresets.includes(p)),
                          ].map(preset => {
                            const orderIdx = draftStorePresets.indexOf(preset);
                            const isChecked = orderIdx !== -1;
                            const hint =
                              preset === "DEFAULT"
                                ? "131-155"
                                : preset === "NEW ARRIVALS"
                                ? "1031-1047"
                                : "";
                            return (
                              <div
                                key={`store-order-${preset}`}
                                className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border ${
                                  isChecked
                                    ? "bg-slate-900 border-emerald-600/60 text-white"
                                    : "bg-slate-950 border-slate-800 text-slate-300"
                                }`}
                              >
                                <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      setStorePresetSaveStatus(null);
                                      setDraftStorePresets(prev =>
                                        prev.includes(preset)
                                          ? prev.filter(p => p !== preset)
                                          : [...prev, preset]
                                      );
                                    }}
                                    className="w-4 h-4 accent-emerald-500 shrink-0 cursor-pointer"
                                  />
                                  {isChecked && (
                                    <span className="w-5 h-5 rounded bg-emerald-600 text-white text-[10px] font-bold font-mono flex items-center justify-center shrink-0">
                                      {orderIdx + 1}
                                    </span>
                                  )}
                                  <span className="text-xs font-mono font-bold truncate">{preset}</span>
                                  {hint && (
                                    <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                      ({hint})
                                    </span>
                                  )}
                                </label>

                                {isChecked && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={orderIdx === 0}
                                      onClick={() => {
                                        setStorePresetSaveStatus(null);
                                        setDraftStorePresets(prev => {
                                          if (orderIdx <= 0) return prev;
                                          const next = [...prev];
                                          [next[orderIdx - 1], next[orderIdx]] = [next[orderIdx], next[orderIdx - 1]];
                                          return next;
                                        });
                                      }}
                                      aria-label={`Move ${preset} up`}
                                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[10px] font-bold border border-slate-700 cursor-pointer"
                                    >
                                      ↑
                                    </button>
                                    <button
                                      type="button"
                                      disabled={orderIdx === draftStorePresets.length - 1}
                                      onClick={() => {
                                        setStorePresetSaveStatus(null);
                                        setDraftStorePresets(prev => {
                                          if (orderIdx < 0 || orderIdx >= prev.length - 1) return prev;
                                          const next = [...prev];
                                          [next[orderIdx], next[orderIdx + 1]] = [next[orderIdx + 1], next[orderIdx]];
                                          return next;
                                        });
                                      }}
                                      aria-label={`Move ${preset} down`}
                                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white text-[10px] font-bold border border-slate-700 cursor-pointer"
                                    >
                                      ↓
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-[10px] font-mono text-[var(--mu)] mt-1">
                          Order to save: <span className="font-bold text-[var(--yl)]">{draftStorePresets.length > 0 ? draftStorePresets.join(",") : "None selected"}</span>
                        </p>
                        {activePresetDbValue && (
                          <p className="text-[10px] font-mono text-[var(--mu)]">
                            Currently saved in database: <span className="font-bold">{activePresetDbValue}</span>
                          </p>
                        )}

                        <button
                          type="button"
                          disabled={isSavingStorePresets || draftStorePresets.length === 0}
                          onClick={async () => {
                            if (draftStorePresets.length === 0) {
                              setStorePresetSaveStatus({ ok: false, text: "Tick at least one preset before saving." });
                              return;
                            }
                            const valueToSave = draftStorePresets.join(",");
                            setIsSavingStorePresets(true);
                            setStorePresetSaveStatus(null);
                            try {
                              const saved = await db.saveActiveStorePresets(valueToSave);
                              const parsed = parseActivePresetsCsv(saved.active_preset);
                              setActivePresetDbValue(saved.active_preset);
                              setStoreActivePresets(parsed);
                              setDraftStorePresets(parsed);
                              // Clear any session-only showroom override so the saved order shows immediately
                              setManualRoomPreset(prev => {
                                const next = { ...prev };
                                delete next.showroom;
                                return next;
                              });
                              setStorePresetSaveStatus({ ok: true, text: "Saved for all customers." });
                            } catch (err: any) {
                              const rawMsg = err?.message || err?.details || String(err || "Unknown error");
                              const code = err?.code || "";
                              const isRls =
                                code === "42501" ||
                                code === "PGRST116" ||
                                /row-level security|rls|permission denied|policy|not allowed/i.test(rawMsg);
                              const details = err?.details ? ` (${err.details})` : "";
                              const hint = err?.hint ? ` Hint: ${err.hint}` : "";
                              setStorePresetSaveStatus({
                                ok: false,
                                text: isRls
                                  ? `Permission (RLS) error saving to hitech_store_settings: ${rawMsg}${code ? ` [code: ${code}]` : ""}${details}${hint}`
                                  : `Could not save to hitech_store_settings: ${rawMsg}${code ? ` [code: ${code}]` : ""}${details}${hint}`,
                              });
                            } finally {
                              setIsSavingStorePresets(false);
                            }
                          }}
                          className="w-full mt-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          {isSavingStorePresets ? "Saving..." : "SAVE FOR ALL CUSTOMERS"}
                        </button>

                        {storePresetSaveStatus && (
                          <p
                            className={`text-[11px] font-mono break-words ${
                              storePresetSaveStatus.ok ? "text-emerald-600 font-bold" : "text-red-600 font-bold"
                            }`}
                          >
                            {storePresetSaveStatus.text}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        {ALL_PRESETS.map(preset => {
                          const savedRange = customPresets[preset];
                          let badgeText = "";
                          if (savedRange && savedRange.length > 0) {
                            const nums = savedRange.map(Number).filter(n => !Number.isNaN(n)).sort((a, b) => a - b);
                            badgeText = nums.length > 1 && nums[nums.length - 1] - nums[0] + 1 === nums.length
                              ? `${nums[0]}-${nums[nums.length - 1]}`
                              : `${savedRange.length} items`;
                          } else if (preset === "DEFAULT") {
                            badgeText = "131-155";
                          } else if (preset === "NEW ARRIVALS") {
                            badgeText = "1031-1047";
                          }
                          return (
                            <button
                              key={preset}
                              onClick={() => {
                                setCurrentPreset(preset as any);
                                setPresetAdjusterMsg("");
                              }}
                              className={`py-2 px-3 text-xs text-left rounded-lg font-mono border flex items-center justify-between ${currentPreset === preset ? "bg-[var(--yl)] text-white border-amber-500 font-bold" : "bg-slate-950 text-white border-slate-800"}`}
                            >
                              <span>{preset}</span>
                              {badgeText && <span className="text-[10px] opacity-80">{badgeText}</span>}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col gap-2">
                        <p className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-wider">
                          Row Range for {currentPreset}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-[var(--mu)]">From</span>
                            <input
                              type="number"
                              value={presetRangeFrom}
                              onChange={(e) => setPresetRangeFrom(e.target.value)}
                              placeholder="e.g. 1031"
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono outline-none focus:border-amber-500"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-[10px] text-[var(--mu)]">To</span>
                            <input
                              type="number"
                              value={presetRangeTo}
                              onChange={(e) => setPresetRangeTo(e.target.value)}
                              placeholder="e.g. 1047"
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white font-mono outline-none focus:border-amber-500"
                            />
                          </label>
                        </div>
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => {
                              const fromNum = Number(presetRangeFrom);
                              const toNum = Number(presetRangeTo);
                              if (!presetRangeFrom.trim() || !presetRangeTo.trim() || Number.isNaN(fromNum) || Number.isNaN(toNum)) {
                                setPresetAdjusterMsg("Enter valid From and To row numbers.");
                                return;
                              }
                              if (fromNum > toNum) {
                                setPresetAdjusterMsg("From must be less than or equal to To.");
                                return;
                              }
                              const nextRange = Array.from({ length: toNum - fromNum + 1 }, (_, i) => String(fromNum + i));
                              const updated = { ...customPresets, [currentPreset]: nextRange };
                              setCustomPresets(updated);
                              localStorage.setItem("ht_custom_presets", JSON.stringify(updated));
                              setDisplayFloorSelection(nextRange);
                              localStorage.setItem("ht_display_floor_config", JSON.stringify(nextRange));
                              setPresetAdjusterMsg(`Saved ${currentPreset}: rows ${fromNum}-${toNum} (${nextRange.length} rows).`);
                            }}
                            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded-lg text-xs font-bold uppercase tracking-wider"
                          >
                            Save
                          </button>
                          {customPresets[currentPreset] && (
                            <button
                              onClick={() => {
                                const updated = { ...customPresets };
                                delete updated[currentPreset];
                                setCustomPresets(updated);
                                localStorage.setItem("ht_custom_presets", JSON.stringify(updated));
                                setPresetAdjusterMsg(`Reset ${currentPreset} to default.`);
                              }}
                              className="px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border border-slate-700"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        {presetAdjusterMsg && (
                          <p className="text-[11px] font-mono text-emerald-400">{presetAdjusterMsg}</p>
                        )}
                      </div>
                    </div>

                    {/* Toggle availability */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Manager Availability</h4>
                        <p className="text-[10px] text-[var(--mu)]">Toggle physical availability status</p>
                      </div>
                      <button
                        onClick={() => setManagerAvailable(!managerAvailable)}
                        className={`px-4 py-2 text-xs font-bold rounded-lg ${managerAvailable ? "bg-[var(--gr)] text-white" : "bg-red-600 text-white animate-pulse"}`}
                      >
                        {managerAvailable ? "Available In-Store" : "Busy"}
                      </button>
                    </div>

                    {/* Starting Page Photo Customizer */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <div className="flex items-center gap-2">
                        <span className="p-1 bg-blue-950/60 rounded border border-blue-800/50">
                          <svg className="w-4 h-4 text-[var(--yl)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </span>
                        <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Starting Page Photo Manager</h4>
                      </div>
                      <p className="text-[10px] text-[var(--mu)]">Customize the primary storefront banner displayed on the landing page.</p>

                      {/* Current Image Preview & Input */}
                      <div className="flex gap-3 items-center border border-slate-800 p-2.5 rounded-lg bg-slate-950/50">
                        <img 
                          src={storefrontImage} 
                          alt="Thumbnail" 
                          className="w-16 h-12 object-cover rounded border border-slate-800 bg-slate-900 shrink-0"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80";
                          }}
                        />
                        <div className="flex-grow flex flex-col gap-1">
                          <span className="text-[9px] font-mono text-[var(--mu)] uppercase">Image Source URL</span>
                          <input
                            type="text"
                            value={storefrontImage}
                            onChange={(e) => {
                              setStorefrontImage(e.target.value);
                            }}
                            onBlur={async (e) => {
                              setUploadStatus("📤 Saving custom URL...");
                              try {
                                await db.saveStorefrontBanner(e.target.value);
                                setUploadStatus("✅ Saved! Custom URL is now the active banner.");
                              } catch (err) {
                                setUploadStatus("❌ Failed to save custom URL");
                              }
                            }}
                            placeholder="Paste image URL here..."
                            className="w-full bg-slate-950 border border-slate-800 text-[11px] text-[var(--cr)] rounded p-1.5 outline-none font-mono"
                          />
                        </div>
                      </div>

                      {/* Presets Grid */}
                      <div className="flex flex-col gap-2 mt-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[9px] font-mono text-[var(--mu)] uppercase">Banner Slots (Click to activate, icon to replace):</span>
                          {uploadStatus && (
                            <span className={`text-[9px] font-mono truncate max-w-[200px] ${uploadStatus.toLowerCase().includes("error") ? "text-red-400" : "text-emerald-400"}`}>
                              {uploadStatus}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {[
                            { id: "hitech_preset_1", label: "Slot 1" },
                            { id: "hitech_preset_2", label: "Slot 2" },
                            { id: "hitech_preset_3", label: "Slot 3" }
                          ].map(preset => {
                            const imgUrl = presets[preset.id];
                            const isActive = storefrontImage === imgUrl;
                            return (
                              <div key={preset.id} className={`relative flex flex-col rounded border overflow-hidden bg-slate-950 ${isActive ? "border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]" : "border-slate-800"}`}>
                                <div 
                                  className="h-20 w-full relative cursor-pointer group"
                                  onClick={async () => {
                                    setStorefrontImage(imgUrl);
                                    localStorage.setItem("ht_storefront_image", imgUrl);
                                    setUploadStatus(`📤 Activating ${preset.label}...`);
                                    try {
                                      await db.saveStorefrontBanner(imgUrl);
                                      setUploadStatus(`✅ Saved! ${preset.label} is active.`);
                                    } catch (e) {
                                      setUploadStatus("❌ Failed to activate");
                                    }
                                  }}
                                >
                                  <img src={imgUrl} alt={preset.label} className="w-full h-full object-cover brightness-75 group-hover:brightness-100 transition-all" />
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <span className="text-[10px] font-bold text-white uppercase tracking-wider">{isActive ? "Active" : "Set Active"}</span>
                                  </div>
                                </div>
                                <div className="bg-slate-900/50 p-1.5 flex justify-between items-center border-t border-slate-800">
                                  <span className={`text-[9px] font-mono truncate ${isActive ? "text-emerald-400 font-bold" : "text-slate-400"}`}>
                                    {preset.label}
                                  </span>
                                  <label className={`cursor-pointer px-2 py-1 flex items-center gap-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 transition-colors ${isUploading ? "opacity-50 pointer-events-none" : ""}`} title="Upload new photo for this slot">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    <span className="text-[9px] uppercase font-bold tracking-wider">Replace</span>
                                    <input type="file" accept="image/*" className="hidden" onChange={handlePresetUpload(preset.id)} />
                                  </label>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Theme Customizer Form */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Theme Customizer</h4>
                      <p className="text-[10px] text-[var(--mu)]">Customize the look and feel of the storefront.</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest">Primary Color</label>
                          <div className="flex items-center gap-2">
                            <input type="color" value={theme.primary} onChange={e => setTheme({ ...theme, primary: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-slate-800 p-0" />
                            <span className="text-xs font-mono text-slate-400">{theme.primary}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest">Background Color</label>
                          <div className="flex items-center gap-2">
                            <input type="color" value={theme.bg} onChange={e => setTheme({ ...theme, bg: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-slate-800 p-0" />
                            <span className="text-xs font-mono text-slate-400">{theme.bg}</span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest">Accent Color</label>
                          <div className="flex items-center gap-2">
                            <input type="color" value={theme.accent} onChange={e => setTheme({ ...theme, accent: e.target.value })} className="w-8 h-8 rounded cursor-pointer border border-slate-800 p-0" />
                            <span className="text-xs font-mono text-slate-400">{theme.accent}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <button onClick={handleThemeSave} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider transition-colors">
                          Save Theme
                        </button>
                        <button onClick={handleThemeReset} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-bold uppercase tracking-wider transition-colors">
                          Reset
                        </button>
                      </div>
                    </div>

                    {/* Fast Bulk Photo Tagging */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Fast Bulk Photo Tagging</h4>
                      <p className="text-[10px] text-[var(--mu)]">Select multiple photos from your device and quickly assign them to products.</p>
                      <label className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider text-center cursor-pointer transition-colors block">
                        Select Photos to Tag
                        <input type="file" multiple accept="image/*" className="hidden" onChange={handleBulkPhotosSelected} />
                      </label>
                    </div>

                    {/* Google Sheet CSV Import Form */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Load Product Catalog via CSV</h4>
                      <p className="text-[10px] text-[var(--mu)]">Paste rows exported from your Google Sheet workbook.</p>
                      <textarea
                        rows={4}
                        placeholder="P/N,Category,Name,Spec,Price,Description,Promo,New&#10;9B4P0EA,laptops,HP ProBook,Core Ultra,₦1150000,Premium device,false,true"
                        value={csvText}
                        onChange={(e) => setCsvText(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2 outline-none font-mono text-[10px] w-full"
                      />
                      <button onClick={() => handleCsvImport("append")} className="w-full py-2 bg-[var(--bl)] hover:bg-blue-600 text-white rounded text-xs font-bold uppercase tracking-wider">
                        Import & Append CSV Sheet Catalog
                      </button>
                      {csvStatus && <p className="text-[10px] text-emerald-400 font-mono text-center">{csvStatus}</p>}
                    </div>

                    {/* Action Feedback Banner */}
                    {staffActionStatus && (
                      <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 rounded-lg text-xs font-mono text-center flex items-center justify-between gap-2">
                        <span>{staffActionStatus}</span>
                        <button onClick={() => setStaffActionStatus(null)} className="text-emerald-400 hover:text-white font-bold px-1 text-[11px]">✕</button>
                      </div>
                    )}

                    {/* Weekly Performance Log Tracker */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-[13px] text-white uppercase border-b border-slate-800 pb-2 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-400" /> WEEKLY PERFORMANCE LOG
                      </h4>
                      <div className="flex flex-col gap-3">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Staff Name *</label>
                          <input type="text" value={perfForm.staffName} onChange={e => setPerfForm({...perfForm, staffName: e.target.value})} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" placeholder="e.g. Alice K." />
                        </div>
                        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                          <h5 className="text-[11px] font-bold text-white uppercase mb-2 text-blue-300">1. Base Task (Catalogue)</h5>
                          <label className="text-[10px] text-[var(--mu)] flex items-center justify-between">
                            <span>Catalog Updates Completed (Target: 10)</span>
                            <input type="number" min="0" value={perfForm.baseTaskCount} onChange={e => setPerfForm({...perfForm, baseTaskCount: parseInt(e.target.value) || 0})} className="w-16 bg-slate-950 border border-slate-700 text-xs text-white rounded p-1 text-center font-mono" />
                          </label>
                        </div>
                        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                          <h5 className="text-[11px] font-bold text-white uppercase mb-2 text-emerald-300">2. Educational Engine</h5>
                          <div className="flex flex-col gap-2">
                            <input type="url" value={perfForm.eduLink} onChange={e => setPerfForm({...perfForm, eduLink: e.target.value})} placeholder="Link to teaching post/video" className="w-full bg-slate-950 border border-slate-700 text-[10px] text-white rounded p-2 outline-none font-mono" />
                            <input type="text" value={perfForm.eduViews} onChange={e => setPerfForm({...perfForm, eduViews: e.target.value})} placeholder="Views / Engagement Count (e.g. 1.2k views)" className="w-full bg-slate-950 border border-slate-700 text-[10px] text-white rounded p-2 outline-none font-mono" />
                          </div>
                        </div>
                        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                          <h5 className="text-[11px] font-bold text-white uppercase mb-2 text-purple-300">3. Entertainment Engine</h5>
                          <div className="flex flex-col gap-2">
                            <input type="url" value={perfForm.entLink} onChange={e => setPerfForm({...perfForm, entLink: e.target.value})} placeholder="Link to entertaining post/video" className="w-full bg-slate-950 border border-slate-700 text-[10px] text-white rounded p-2 outline-none font-mono" />
                            <input type="text" value={perfForm.entViews} onChange={e => setPerfForm({...perfForm, entViews: e.target.value})} placeholder="Views / Engagement Count" className="w-full bg-slate-950 border border-slate-700 text-[10px] text-white rounded p-2 outline-none font-mono" />
                          </div>
                        </div>
                        <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
                          <h5 className="text-[11px] font-bold text-white uppercase mb-2 text-amber-300">4. Customer Conversion Engine</h5>
                          <textarea value={perfForm.conversionNote} onChange={e => setPerfForm({...perfForm, conversionNote: e.target.value})} placeholder="Note or link showing a customer who bought/engaged because of your activity..." className="w-full bg-slate-950 border border-slate-700 text-[10px] text-white rounded p-2 outline-none font-mono min-h-[60px]" />
                        </div>
                        <button 
                          onClick={() => {
                            if (!perfForm.staffName) {
                              setStaffActionStatus("❌ Staff name required!");
                              setTimeout(() => setStaffActionStatus(null), 3000);
                              return;
                            }
                            setPerformanceLogs(prev => [{
                              id: `log-${Date.now()}`,
                              date: new Date().toISOString().split('T')[0],
                              ...perfForm,
                              approved: false
                            }, ...prev]);
                            setPerfForm({
                              staffName: "", baseTaskCount: 0, eduLink: "", eduViews: "", entLink: "", entViews: "", conversionNote: ""
                            });
                            setStaffActionStatus("✅ Weekly log submitted!");
                            setTimeout(() => setStaffActionStatus(null), 3000);
                          }}
                          className="w-full py-2 bg-blue-600 hover:bg-blue-500 rounded text-xs font-bold text-white uppercase tracking-wider transition-colors"
                        >
                          Submit Weekly Log
                        </button>
                      </div>
                    </div>

                    {/* Receipt Generation Form */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-[13px] text-white uppercase border-b border-slate-800 pb-2 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-emerald-400" /> ISSUE RECEIPT
                      </h4>
                      {!showReceipt ? (
                        <>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Receipt Number (Optional)</label>
                              <input type="text" placeholder="Leave blank to auto-generate" value={receiptNumber} onChange={e => setReceiptNumber(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Customer Name *</label>
                              <input type="text" value={rcpCustomerName} onChange={e => setRcpCustomerName(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Phone Number *</label>
                              <input type="tel" value={rcpCustomerPhone} onChange={e => setRcpCustomerPhone(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Email</label>
                              <input type="email" value={rcpCustomerEmail} onChange={e => setRcpCustomerEmail(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Invoice Number *</label>
                              <input type="text" value={rcpInvoiceNum} onChange={e => setRcpInvoiceNum(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Amount Paid (₦) *</label>
                              <input type="number" value={rcpAmount} onChange={e => setRcpAmount(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Payment Method *</label>
                              <select value={rcpMethod} onChange={e => setRcpMethod(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono">
                                <option value="Bank Transfer">Bank Transfer</option>
                                <option value="Cash">Cash</option>
                                <option value="POS">POS</option>
                                <option value="USSD">USSD</option>
                                <option value="Other">Other</option>
                              </select>
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Payment Date *</label>
                              <input type="date" value={rcpDate} onChange={e => setRcpDate(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Transaction Ref</label>
                              <input type="text" value={rcpRef} onChange={e => setRcpRef(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">What Was Paid For *</label>
                              <textarea rows={2} value={rcpPaidFor} onChange={e => setRcpPaidFor(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Balance Remaining (₦)</label>
                              <input type="number" value={rcpBalance} onChange={e => setRcpBalance(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono" />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-widest mb-1 block">Issued By *</label>
                              <select value={rcpIssuedBy} onChange={e => setRcpIssuedBy(e.target.value)} className="w-full bg-slate-950 border border-slate-800 text-xs text-[var(--cr)] rounded-lg p-2.5 outline-none font-mono">
                                <option value="Lucy">Lucy</option>
                                <option value="Ruth">Ruth</option>
                                <option value="Sophie">Sophie</option>
                                <option value="Ese">Ese</option>
                              </select>
                            </div>
                            <div className="col-span-2">
                              <label className="text-[10px] uppercase font-bold text-slate-300 tracking-widest mb-1 flex items-center justify-between">
                                <span>Promo Code (Optional) — Tenant Referral ID</span>
                                {rcpPromoCode && (
                                  <span className="text-[9px] text-emerald-400 font-mono font-bold">
                                    {hubTenants.find(t => t.referral_code?.toUpperCase() === rcpPromoCode.trim().toUpperCase())
                                      ? `✓ CREDITS: ${hubTenants.find(t => t.referral_code?.toUpperCase() === rcpPromoCode.trim().toUpperCase())?.tenant_name} (${hubTenants.find(t => t.referral_code?.toUpperCase() === rcpPromoCode.trim().toUpperCase())?.commission_rate ?? 1.0}%)`
                                      : "⚠️ Code not found in tenant registry"}
                                  </span>
                                )}
                              </label>
                              <input
                                type="text"
                                placeholder="e.g. SHAMASFINDINGS01 or MARTINSQW13"
                                value={rcpPromoCode}
                                onChange={e => setRcpPromoCode(e.target.value.toUpperCase())}
                                className="w-full bg-slate-950 border border-slate-700 text-xs text-white rounded-lg p-2.5 outline-none font-mono uppercase focus:border-emerald-500 tracking-wider"
                              />
                            </div>
                          </div>
                          <button
                            onClick={async () => {
                              if (!rcpCustomerName.trim() || !rcpCustomerPhone.trim()) {
                                alert("Please enter customer name and phone number.");
                                return;
                              }
                              const saleTotal = (Number(rcpAmount) || 0) + (Number(rcpBalance) || 0);
                              if (rcpPromoCode.trim()) {
                                const code = rcpPromoCode.trim().toUpperCase();
                                const matched = hubTenants.find(t => t.referral_code?.toUpperCase() === code);
                                if (matched) {
                                  const rate = matched.commission_rate ?? 1.0;
                                  const commAmount = (saleTotal * rate) / 100;
                                  try {
                                    await db.logTenantCommission({
                                      tenant_id: matched.id,
                                      tenant_name: matched.tenant_name,
                                      invoice_reference: rcpInvoiceNum || receiptNumber || `RCP-${Date.now().toString().slice(-4)}`,
                                      customer_name: rcpCustomerName,
                                      sale_amount: saleTotal,
                                      commission_rate_applied: rate,
                                      commission_amount: commAmount,
                                      status: "Pending",
                                      logged_by_staff: rcpIssuedBy
                                    });
                                    setRcpCommissionLogged(`✅ Commission of ₦${commAmount.toLocaleString()} logged for tenant ${matched.tenant_name} (${matched.referral_code}) by ${rcpIssuedBy}!`);
                                  } catch (err) {
                                    console.error("Failed to log tenant commission from staff receipt:", err);
                                  }
                                }
                              }
                              setShowReceipt(true);
                            }}
                            className="w-full mt-2 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold uppercase tracking-wider text-xs transition-colors shadow-sm cursor-pointer"
                          >
                            Generate Receipt
                          </button>
                        </>
                      ) : (
                        <div className="flex flex-col gap-4">
                          <div className="bg-white border-2 border-[#1a1a2e] rounded shadow-md overflow-hidden font-mono text-[#1a1a2e] text-xs">
                            <div className="p-4 flex flex-col gap-1 text-center border-b-2 border-dashed border-[#1a1a2e] bg-[#f0f9f0]">
                              <h2 className="font-bold text-base text-emerald-600 flex items-center justify-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> HITECH DISTRIBUTORS</h2>
                              <p>Computers · Office Equipment · Solar Sizing Hub</p>
                              <p>6 Airport Road, Warri · Delta State, Nigeria</p>
                              <p>📞 +234 803 217 5552  |  ✉️ hitechdistributors@gmail.com</p>
                            </div>
                            
                            <div className="p-4 flex flex-col gap-4">
                              <h3 className="text-center font-bold text-sm uppercase tracking-widest bg-emerald-100 text-emerald-800 py-1 rounded">OFFICIAL RECEIPT</h3>
                              
                              <div className="flex justify-between font-bold">
                                <span>Receipt #: {receiptNumber || `RCP-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`}</span>
                                <span>Date: {rcpDate.split('-').reverse().join('/')}</span>
                              </div>
                              <div className="font-bold text-right text-[10px] text-slate-500 mt-[-12px]">Issued By: {rcpIssuedBy}</div>
                              
                              <div className="border-t-2 border-b-2 border-[#1a1a2e] py-3 mt-1 flex flex-col gap-1">
                                <p className="font-bold text-sm mb-1 uppercase text-slate-500">👤 Customer Information</p>
                                <p>Full Name: <span className="font-bold">{rcpCustomerName}</span></p>
                                <p>Phone: {rcpCustomerPhone}</p>
                                {rcpCustomerEmail && <p>Email: {rcpCustomerEmail}</p>}
                                <p>Invoice Number: {rcpInvoiceNum}</p>
                              </div>
                              
                              <div className="flex flex-col gap-1 border-b-2 border-[#1a1a2e] pb-3">
                                <p className="font-bold text-sm mb-1 uppercase text-slate-500">💰 Payment Details</p>
                                <p>Amount Paid: <span className="font-bold text-base">₦{Number(rcpAmount).toLocaleString()}</span></p>
                                <p>Payment Method: {rcpMethod}</p>
                                <p>Payment Date: {rcpDate.split('-').reverse().join('/')}</p>
                                <p>Payment Status: <span className="text-emerald-600 font-bold">✅ CONFIRMED</span></p>
                              </div>

                              <div className="flex flex-col gap-1 border-b-2 border-[#1a1a2e] pb-3">
                                <p className="font-bold text-sm mb-1 uppercase text-slate-500">🏦 Receiving Account</p>
                                <p>Bank Name: <span className="font-bold">GTBank</span></p>
                                <p>Account Name: <span className="font-bold">HiTech Distributors</span></p>
                                <p>Account Number: <span className="font-bold">1234567890</span></p>
                                {rcpRef && <p>Transaction Ref: {rcpRef}</p>}
                              </div>
                              
                              <div className="flex flex-col gap-1 border-b-2 border-[#1a1a2e] pb-3">
                                <p className="font-bold text-sm mb-1 uppercase text-slate-500">🛒 What Was Paid For</p>
                                <p className="whitespace-pre-wrap">{rcpPaidFor}</p>
                              </div>

                              <div className="flex flex-col items-end gap-1 font-bold text-sm">
                                <div className="w-full max-w-[250px] flex justify-between">
                                  <span>TOTAL AMOUNT DUE:</span>
                                  <span>₦{(Number(rcpAmount) + Number(rcpBalance)).toLocaleString()}</span>
                                </div>
                                <div className="w-full max-w-[250px] flex justify-between">
                                  <span>AMOUNT PAID:</span>
                                  <span>₦{Number(rcpAmount).toLocaleString()}</span>
                                </div>
                                <div className={`w-full max-w-[250px] flex justify-between ${Number(rcpBalance) > 0 ? "text-red-500" : "text-emerald-600"}`}>
                                  <span>BALANCE REMAINING:</span>
                                  <span>₦{Number(rcpBalance).toLocaleString()} {Number(rcpBalance) <= 0 && "✅ PAID IN FULL"}</span>
                                </div>
                              </div>
                              
                              <div className="border-t-2 border-[#1a1a2e] pt-3 mt-3 flex flex-col gap-1 text-[11px]">
                                <p className="font-bold text-sm mb-1 uppercase text-slate-500">📞 CONTACT US</p>
                                <div className="grid grid-cols-2 gap-1 mb-2">
                                  <p>🏢 Front Desk: +234 703 272 4432</p>
                                  <p>💰 Sales & Orders: 09166241953</p>
                                  <p>🛒 Sales Rep: +234 814 482 4531</p>
                                  <p>🔧 Repairs: +234 803 483 2773</p>
                                  <p>⭐ General Manager: +234 803 217 5552</p>
                                  <p>✉️ Email: hitechd@hitechd.com</p>
                                </div>
                                <p className="font-bold italic text-center border-t border-slate-300 pt-3">✅ This receipt confirms that the above payment has been received and verified by HiTech Distributors.</p>
                                <p className="font-bold mt-2 text-center">🙏 Thank you for your business, {rcpCustomerName.split(' ')[0]}!</p>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2">
                            <div className="flex gap-2">
                              <button onClick={() => window.print()} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-colors shadow-sm border border-slate-700">
                                📄 Download / Print PDF
                              </button>
                              <button onClick={() => {
                                const waText = `Hello ${rcpCustomerName},\n\nThank you for your payment of ₦${Number(rcpAmount).toLocaleString()} to HiTech Distributors.\n\nYour official receipt ${receiptNumber || 'RCP-XXX'} is ready.\n\nThank you for choosing HiTech Distributors!`;
                                window.open(`https://wa.me/${rcpCustomerPhone.replace(/\+/g, '')}?text=${encodeURIComponent(waText)}`, '_blank');
                              }} className="flex-1 py-2 bg-[#25D366] hover:bg-[#1da851] text-white rounded text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                                <MessageCircle className="w-4 h-4" /> Send WhatsApp
                              </button>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => {
                                const mailTo = `mailto:hitechdistributors@gmail.com,hitechd@hitechd.com?subject=New Receipt Issued: ${rcpCustomerName}&body=A new receipt has been issued.%0A%0ACustomer: ${rcpCustomerName}%0AAmount: N${Number(rcpAmount).toLocaleString()}%0APayment Method: ${rcpMethod}%0AInvoice: ${rcpInvoiceNum}`;
                                window.location.href = mailTo;
                              }} className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1">
                                <Mail className="w-4 h-4" /> Send Emails
                              </button>
                              <button onClick={() => setShowReceipt(false)} className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded text-[10px] font-bold uppercase tracking-wider border border-slate-800">
                                Create Another
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* GM queue list */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase border-b border-slate-800 pb-2">GM Request queue ({gmRequests.length})</h4>
                      {gmRequests.length === 0 ? (
                        <p className="text-[10px] text-slate-500 font-mono text-center py-4">No escalated requests logged.</p>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {gmRequests.map(req => (
                            <div key={req.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono">
                              <p className="font-bold text-[var(--yl)] mb-1">{req.type}</p>
                              <p className="text-slate-300">"{req.message}"</p>
                              <p className="text-[10px] text-slate-500 mt-2">By: {req.name} ({req.phone})</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Real-time Invoice & Order desk */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Invoices & Orders Ledger ({orders.length})</h4>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Cloud Synchronized</span>
                      </div>
                      {orders.length === 0 ? (
                        <p className="text-[10px] text-slate-500 font-mono text-center py-4">No invoices have been generated yet.</p>
                      ) : (
                        <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                          {orders.map(order => {
                            let itemsParsed = [];
                            try {
                              itemsParsed = JSON.parse(order.items || "[]");
                            } catch(e) {}
                            return (
                              <div key={order.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono flex flex-col gap-2">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <span className="font-bold text-blue-400">#{order.id}</span>
                                    <p className="text-[9px] text-slate-500">{new Date(order.timestamp).toLocaleString()}</p>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    order.status === "Pending Payment" ? "bg-amber-500/10 text-amber-400 border border-amber-500/30" :
                                    order.status === "Paid & Awaiting Processing" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" :
                                    order.status === "Processed & Ready" ? "bg-blue-500/10 text-blue-400 border border-blue-500/30" :
                                    "bg-slate-500/10 text-slate-400 border border-slate-500/30"
                                  }`}>
                                    {order.status || "Pending Payment"}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-300">
                                  <p><span className="text-slate-500">Customer:</span> {order.customerName} ({order.phone})</p>
                                  <p><span className="text-slate-500">Amount:</span> ₦{Number(order.total).toLocaleString()}</p>
                                  {itemsParsed.length > 0 && (
                                    <div className="mt-1 pl-2 border-l border-slate-800 text-[10px] text-slate-400 flex flex-col gap-0.5">
                                      {itemsParsed.map((it: any, i: number) => (
                                        <p key={i}>• {it.name} (x{it.quantity})</p>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                {order.receiptUrl && (
                                  <div className="mt-1">
                                    <a href={order.receiptUrl} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline text-[10px] flex items-center gap-1">
                                      📎 View Customer Proof of Payment Receipt
                                    </a>
                                  </div>
                                )}
                                <div className="mt-2 flex flex-wrap gap-1.5 items-center justify-between border-t border-slate-900 pt-2">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[9px] text-slate-500">Status:</span>
                                    <select 
                                      value={order.status || "Pending Payment"}
                                      onChange={async (e) => {
                                        const newStatus = e.target.value;
                                        try {
                                          await db.updateInvoiceStatus(order.db_id, newStatus);
                                          setStaffActionStatus(`Status updated for #${order.id}!`);
                                          setTimeout(() => setStaffActionStatus(null), 3000);
                                        } catch (err) {
                                          console.error("Failed to update status:", err);
                                        }
                                      }}
                                      className="bg-slate-900 text-[10px] text-slate-300 border border-slate-800 rounded px-1.5 py-0.5 outline-none font-mono cursor-pointer"
                                    >
                                      <option value="Pending Payment">Pending Payment</option>
                                      <option value="Paid & Awaiting Processing">Paid & Awaiting Processing</option>
                                      <option value="Processed & Ready">Processed & Ready</option>
                                      <option value="Dispatched/Completed">Dispatched/Completed</option>
                                    </select>
                                  </div>
                                  {!order.paid && order.status !== "Paid & Awaiting Processing" && (
                                    <button
                                      onClick={async () => {
                                        const rcpNum = "RCP-" + Math.floor(100000 + Math.random() * 900000);
                                        const rcpPayload = {
                                          id: rcpNum,
                                          orderId: order.id,
                                          customerName: order.customerName,
                                          total: order.total,
                                          timestamp: new Date().toISOString()
                                        };
                                        try {
                                          await db.updateInvoiceStatus(order.db_id, "Paid & Awaiting Processing");
                                          
                                          const localReceipts = JSON.parse(localStorage.getItem("ht_receipts") || "[]");
                                          localReceipts.push(rcpPayload);
                                          localStorage.setItem("ht_receipts", JSON.stringify(localReceipts));
                                          
                                          setStaffActionStatus(`Issued Official Receipt ${rcpNum}!`);
                                          setTimeout(() => setStaffActionStatus(null), 4000);
                                        } catch (err) {
                                          console.error("Failed to issue receipt:", err);
                                        }
                                      }}
                                      className="px-2.5 py-1 bg-emerald-950 hover:bg-emerald-900 text-emerald-400 border border-emerald-800/60 rounded text-[9px] uppercase font-bold cursor-pointer"
                                    >
                                      Issue Official Receipt
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Official Receipts Issued */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Official Receipts Issued ({receipts.length})</h4>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Live Log</span>
                      </div>
                      {receipts.length === 0 ? (
                        <p className="text-[10px] text-slate-500 font-mono text-center py-4">No receipts have been issued yet.</p>
                      ) : (
                        <div className="flex flex-col gap-2 max-h-[250px] overflow-y-auto pr-1">
                          {receipts.map(rcp => (
                            <div key={rcp.id} className="p-2.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono flex flex-col gap-1">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-emerald-400">{rcp.id}</span>
                                <span className="text-[9px] text-slate-500">{new Date(rcp.timestamp).toLocaleString()}</span>
                              </div>
                              <p className="text-slate-300">Order Ref: <span className="text-blue-400">#{rcp.orderId}</span></p>
                              <p className="text-slate-300">Customer: {rcp.customerName}</p>
                              <p className="text-slate-300 font-bold">Amount Paid: ₦{Number(rcp.total).toLocaleString()}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Escalation Tickets */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <h4 className="font-bold text-xs text-[var(--yl)] uppercase border-b border-slate-800 pb-2">Escalation tickets (MGR-XXX) ({escalations.length})</h4>
                      {escalations.length === 0 ? (
                        <p className="text-[10px] text-slate-500 font-mono text-center py-4">No escalated tickets logged.</p>
                      ) : (
                        <div className="flex flex-col gap-2.5">
                          {escalations.map(esc => (
                            <div key={esc.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono flex flex-col gap-1">
                              <div className="flex justify-between items-center">
                                <p className="font-bold text-red-400">{esc.id} [{esc.urgency}]</p>
                                <button 
                                  onClick={async () => {
                                    setEscalations(prev => prev.filter(e => e.id !== esc.id));
                                    setStaffActionStatus(`Resolved ticket ${esc.id}!`);
                                    setTimeout(() => setStaffActionStatus(null), 3000);
                                  }}
                                  className="px-1.5 py-0.5 bg-slate-900 hover:bg-red-950/40 text-slate-500 hover:text-red-400 rounded text-[9px] border border-slate-800 uppercase cursor-pointer"
                                >
                                  Resolve
                                </button>
                              </div>
                              <p className="text-slate-300 mt-1">"{esc.desc}"</p>
                              <p className="text-[10px] text-slate-500 mt-1">By: {esc.name} ({esc.phone}) {esc.email ? `• ${esc.email}` : ""}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Shadow School Applications */}
                    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <h4 className="font-bold text-xs text-[var(--yl)] uppercase">Shadow School Applicants ({schoolApplications.length})</h4>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Enrollment Desk</span>
                      </div>
                      {schoolApplications.length === 0 ? (
                        <p className="text-[10px] text-slate-500 font-mono text-center py-4">No student applications received yet.</p>
                      ) : (
                        <div className="flex flex-col gap-3 max-h-[300px] overflow-y-auto pr-1">
                          {schoolApplications.map(app => (
                            <div key={app.id} className="p-3 bg-slate-950 rounded-lg border border-slate-800 text-xs font-mono flex flex-col gap-1.5">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-amber-400">{app.program}</span>
                                <span className="text-[9px] text-slate-500">{new Date(app.timestamp).toLocaleString()}</span>
                              </div>
                              <div className="text-[11px] text-slate-300">
                                <p><span className="text-slate-500">Applicant:</span> {app.name} ({app.age} yrs)</p>
                                <p><span className="text-slate-500">Contact:</span> {app.phone} • {app.email}</p>
                                <p className="mt-1 text-slate-400 italic">"Reason: {app.reason}"</p>
                              </div>
                              <div className="flex justify-end gap-1 border-t border-slate-900 pt-1.5 mt-1">
                                <button 
                                  onClick={async () => {
                                    setSchoolApplications(prev => prev.filter(a => a.id !== app.id));
                                    setStaffActionStatus(`Application for ${app.name} processed!`);
                                    setTimeout(() => setStaffActionStatus(null), 3000);
                                  }}
                                  className="px-2 py-0.5 bg-slate-900 hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-slate-800 rounded text-[9px] font-bold uppercase cursor-pointer"
                                >
                                  Archive Application
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Compare Products Room */}
            {currentRoom === "compare" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4 pb-20 bg-[#ffffff] p-2 sm:p-4 text-[#1a1a2e] min-h-screen">
                {/* Teleprompter styled with Blue and White */}
                <div className="bg-[#1a73e8] text-white py-2 mb-2 overflow-hidden flex items-center shadow-sm relative group select-none rounded">
                  <span className="flex-shrink-0 z-10 bg-[#1a73e8] pr-3 pl-4 flex items-center gap-2 font-black uppercase tracking-widest text-[10px]">
                    <span className="text-sm">📢</span> <span className="hidden sm:inline">NOTICE:</span>
                  </span>
                  <div className="flex-grow overflow-hidden relative">
                    <div className="whitespace-nowrap animate-marquee pause-marquee text-xs font-mono">
                      Welcome to Product Comparison! Compare two products side-by-side to find the best one for you. Select any 2 products and we'll show you the differences.
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-white border border-[#e8f0fe] rounded shadow-sm">
                  <h3 className="text-[#1a3a6b] font-bold text-base flex items-center gap-2 mb-2">
                    <GitCompare className="w-5 h-5 text-[#1a73e8]" /> Product Comparison
                  </h3>
                  <p className="text-[#555555] text-xs">Select two products below to compare their features, prices, and specifications.</p>
                </div>

                {/* Example Comparison Box */}
                {!showComparison && !compareProduct1 && !compareProduct2 && (
                  <div className="p-4 bg-white border border-[#e8f0fe] rounded shadow-sm">
                    <h3 className="text-[#1a3a6b] font-bold uppercase tracking-wider text-sm mb-3 border-b border-[#e8f0fe] pb-2 flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#1a73e8]" /> Example Comparison
                    </h3>
                    <div className="text-[10px] text-[#555555] font-mono mb-4 flex flex-col gap-1">
                      <p>Step 1: Click "Select Product" on the left side</p>
                      <p>Step 2: Click "Select Product" on the right side</p>
                      <p>Step 3: Click "Compare" to see the differences</p>
                    </div>
                    
                    <div className="flex gap-2 mb-3">
                      <div className="flex-1 border border-[#e8f0fe] p-2 text-center bg-white rounded">
                        <div className="text-[10px] text-[#555555] font-bold mb-1 uppercase">Select Product</div>
                        <div className="font-black text-xs text-[#1a3a6b]">HP 250 G9</div>
                        <div className="price text-xs font-mono text-[#1a1a2e]">₦400,000</div>
                      </div>
                      <div className="flex-1 border border-[#e8f0fe] p-2 text-center bg-white rounded">
                        <div className="text-[10px] text-[#555555] font-bold mb-1 uppercase">Select Product</div>
                        <div className="font-black text-xs text-[#1a3a6b]">HP 250 G8</div>
                        <div className="price text-xs font-mono text-[#1a1a2e]">₦750,000</div>
                      </div>
                    </div>
                    
                    <button disabled className="w-full py-2 bg-[#e8f0fe] text-[#1a73e8] font-bold uppercase text-[10px] tracking-widest cursor-not-allowed rounded">
                      📊 COMPARE THESE TWO PRODUCTS
                    </button>
                    
                    <div className="mt-4 p-3 bg-[#e8f0fe] rounded text-[10px] text-[#1a3a6b] leading-relaxed">
                      💡 When you click "Compare", you'll see a side-by-side view of both products showing: Price, Processor, RAM, Storage, Screen, and Stock Status.
                    </div>
                  </div>
                )}
                
                {/* Product Selection Area */}
                {!showComparison && (
                  <div className="bg-white border border-[#e8f0fe] p-4 shadow-sm flex flex-col gap-4 rounded">
                    <h3 className="text-[#1a3a6b] font-black uppercase tracking-wider text-sm border-b border-[#e8f0fe] pb-2">Your Comparison</h3>
                    
                    {/* Select Product 1 */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-xs font-bold text-[#1a3a6b] uppercase flex items-center gap-1">
                        Select Product 1
                      </label>
                      {compareProduct1 ? (
                        <div className="flex justify-between items-center border border-[#e8f0fe] p-2 bg-[#ffffff] rounded">
                          <div className="truncate pr-2">
                            <div className="text-xs font-black text-[#1a1a2e] truncate">{compareProduct1.n}</div>
                            <div className="price text-[10px] font-mono text-[#555555]">{compareProduct1.price}</div>
                          </div>
                          <button onClick={() => setCompareProduct1(null)} className="p-1 hover:bg-red-50 text-red-600 rounded flex-shrink-0 border border-transparent hover:border-red-200 transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2 relative">
                          <div className="relative">
                            <input 
                              type="text" 
                              placeholder="Search product to compare..." 
                              value={compareSearch1}
                              onChange={(e) => setCompareSearch1(e.target.value)}
                              onFocus={() => setCompareSelectMode(1)}
                              className="w-full border border-[#e8f0fe] rounded p-2 text-xs pl-8 outline-none focus:border-[#1a73e8] bg-[#ffffff] text-[#1a1a2e]"
                            />
                            <Search className="w-4 h-4 absolute left-2 top-2.5 text-[#555555]" />
                          </div>
                          {compareSelectMode === 1 && compareSearch1.length > 1 && (
                            <div className="border border-[#e8f0fe] max-h-40 overflow-y-auto bg-white absolute z-20 w-full top-[100%] mt-1 shadow-lg rounded">
                              {products.filter(p => p.n.toLowerCase().includes(compareSearch1.toLowerCase()) || (p.pn && p.pn.toLowerCase().includes(compareSearch1.toLowerCase()))).slice(0, 10).map(p => (
                                <div 
                                  key={p.id} 
                                  className="p-2 border-b border-[#e8f0fe] hover:bg-[#e8f0fe] cursor-pointer text-xs flex justify-between items-center"
                                  onMouseDown={(e) => { e.preventDefault(); setCompareProduct1(p); setCompareSearch1(""); setCompareSelectMode(null); }}
                                >
                                  <span className="font-bold text-[#1a1a2e] truncate max-w-[70%]">{p.n}</span>
                                  <span className="price font-mono text-[10px] text-[#1a73e8]">{p.price}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Select Product 2 */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-xs font-bold text-[#1a3a6b] uppercase flex items-center gap-1">
                        Select Product 2
                      </label>
                      {compareProduct2 ? (
                        <div className="flex justify-between items-center border border-[#e8f0fe] p-2 bg-[#ffffff] rounded">
                          <div className="truncate pr-2">
                            <div className="text-xs font-black text-[#1a1a2e] truncate">{compareProduct2.n}</div>
                            <div className="price text-[10px] font-mono text-[#555555]">{compareProduct2.price}</div>
                          </div>
                          <button onClick={() => setCompareProduct2(null)} className="p-1 hover:bg-red-50 text-red-600 rounded flex-shrink-0 border border-transparent hover:border-red-200 transition-colors">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-2 relative">
                          <div className="relative">
                            <input 
                              type="text" 
                              placeholder="Search product to compare..." 
                              value={compareSearch2}
                              onChange={(e) => setCompareSearch2(e.target.value)}
                              onFocus={() => setCompareSelectMode(2)}
                              className="w-full border border-[#e8f0fe] rounded p-2 text-xs pl-8 outline-none focus:border-[#1a73e8] bg-[#ffffff] text-[#1a1a2e]"
                            />
                            <Search className="w-4 h-4 absolute left-2 top-2.5 text-[#555555]" />
                          </div>
                          {compareSelectMode === 2 && compareSearch2.length > 1 && (
                            <div className="border border-[#e8f0fe] max-h-40 overflow-y-auto bg-white absolute z-20 w-full top-[100%] mt-1 shadow-lg rounded">
                              {products.filter(p => p.n.toLowerCase().includes(compareSearch2.toLowerCase()) || (p.pn && p.pn.toLowerCase().includes(compareSearch2.toLowerCase()))).slice(0, 10).map(p => (
                                <div 
                                  key={p.id} 
                                  className="p-2 border-b border-[#e8f0fe] hover:bg-[#e8f0fe] cursor-pointer text-xs flex justify-between items-center"
                                  onMouseDown={(e) => { e.preventDefault(); setCompareProduct2(p); setCompareSearch2(""); setCompareSelectMode(null); }}
                                >
                                  <span className="font-bold text-[#1a1a2e] truncate max-w-[70%]">{p.n}</span>
                                  <span className="price font-mono text-[10px] text-[#1a73e8]">{p.price}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 mt-2 pt-4 border-t border-[#e8f0fe]">
                      <button 
                        onClick={() => setShowComparison(true)}
                        disabled={!compareProduct1 || !compareProduct2}
                        className="flex-1 py-3 bg-[#1a73e8] text-white font-bold uppercase tracking-widest text-xs border border-[#1a73e8] hover:bg-[#2b85e4] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 rounded"
                      >
                        <GitCompare className="w-4 h-4" /> Compare
                      </button>
                      <button 
                        onClick={() => { setCompareProduct1(null); setCompareProduct2(null); setShowComparison(false); setCompareSearch1(""); setCompareSearch2(""); }}
                        className="px-4 py-3 bg-white text-[#1a73e8] font-bold uppercase tracking-widest text-xs border border-[#1a73e8] hover:bg-[#e8f0fe] transition-colors flex items-center justify-center gap-2 rounded"
                      >
                        <RefreshCw className="w-4 h-4" /> Clear
                      </button>
                    </div>
                  </div>
                )}

                {/* Comparison Result */}
                {showComparison && compareProduct1 && compareProduct2 && (
                  <div className="bg-white border border-[#e8f0fe] rounded shadow-md flex flex-col mb-6">
                    <div className="bg-[#1a3a6b] text-white p-3 flex justify-between items-center rounded-t">
                      <h3 className="font-black uppercase tracking-wider text-sm flex items-center gap-2">
                        <GitCompare className="w-4 h-4" /> Comparison Result
                      </h3>
                      <div className="flex gap-2 text-white">
                        <button onClick={() => { setCompareProduct1(null); setCompareProduct2(null); setShowComparison(false); }} className="flex items-center gap-1 text-[10px] font-bold bg-[#1a73e8] hover:bg-[#2b85e4] px-2 py-1 rounded transition-colors" title="New Comparison">
                          <RefreshCw className="w-3 h-3" /> <span className="hidden sm:inline">NEW</span>
                        </button>
                        <button onClick={() => setShowComparison(false)} className="flex items-center gap-1 text-[10px] font-bold bg-[#1a73e8] hover:bg-[#2b85e4] px-2 py-1 rounded transition-colors" title="Close">
                          <X className="w-3 h-3" /> <span className="hidden sm:inline">CLOSE</span>
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex w-full divide-x divide-[#e8f0fe]">
                      {/* Product 1 */}
                      <div className="flex-1 flex flex-col p-3 w-1/2">
                        <div className="h-[120px] bg-[#ffffff] border border-[#e8f0fe] rounded shadow-sm mb-3 flex items-center justify-center p-2 relative">
                          {(compareProduct1.imgFront || compareProduct1.imgManual || compareProduct1.imgSide || compareProduct1.imgBack || compareProduct1.imgTop) ? (
                            <img src={compareProduct1.imgFront || compareProduct1.imgManual || compareProduct1.imgSide || compareProduct1.imgBack || compareProduct1.imgTop} alt={compareProduct1.n} className="w-full h-full object-contain" />
                          ) : (
                            <Box className="w-10 h-10 text-slate-300" />
                          )}
                        </div>
                        <h4 className="font-black text-xs text-[#1a3a6b] leading-tight mb-1 min-h-[30px] line-clamp-2">{compareProduct1.n}</h4>
                        <div className="price text-sm font-mono font-bold text-[#1a1a2e] border-b border-[#e8f0fe] pb-2 mb-2">{compareProduct1.price}</div>
                        
                        <div className="flex flex-col gap-2 text-[10px] font-mono flex-grow">
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Brand:</span><br/><span className="text-[#1a1a2e]">{compareProduct1.n.split(" ")[0]}</span></div>
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Code:</span><br/><span className="text-[#1a1a2e]">{compareProduct1.pn || "—"}</span></div>
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Specs:</span><br/>
                            <div className="line-clamp-6 leading-tight text-[#1a1a2e]">{compareProduct1.sp}</div>
                          </div>
                          <div className="mt-auto pt-2"><span className="text-white font-bold bg-[#1a73e8] px-1.5 py-0.5 rounded flex items-center gap-1 w-fit"><CheckCircle className="w-3 h-3" /> In Stock</span></div>
                        </div>
                        
                        <button onClick={() => addToCart(compareProduct1)} className="mt-4 w-full py-2 bg-[#1a73e8] text-white font-bold uppercase tracking-wider text-[10px] rounded hover:bg-[#2b85e4] transition-colors flex items-center justify-center gap-1">
                          <ShoppingCart className="w-3 h-3" /> Add to Order
                        </button>
                      </div>
                      
                      {/* Product 2 */}
                      <div className="flex-1 flex flex-col p-3 w-1/2">
                        <div className="h-[120px] bg-[#ffffff] border border-[#e8f0fe] rounded shadow-sm mb-3 flex items-center justify-center p-2 relative">
                          {(compareProduct2.imgFront || compareProduct2.imgManual || compareProduct2.imgSide || compareProduct2.imgBack || compareProduct2.imgTop) ? (
                            <img src={compareProduct2.imgFront || compareProduct2.imgManual || compareProduct2.imgSide || compareProduct2.imgBack || compareProduct2.imgTop} alt={compareProduct2.n} className="w-full h-full object-contain" />
                          ) : (
                            <Box className="w-10 h-10 text-slate-300" />
                          )}
                        </div>
                        <h4 className="font-black text-xs text-[#1a3a6b] leading-tight mb-1 min-h-[30px] line-clamp-2">{compareProduct2.n}</h4>
                        <div className="price text-sm font-mono font-bold text-[#1a1a2e] border-b border-[#e8f0fe] pb-2 mb-2">{compareProduct2.price}</div>
                        
                        <div className="flex flex-col gap-2 text-[10px] font-mono flex-grow">
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Brand:</span><br/><span className="text-[#1a1a2e]">{compareProduct2.n.split(" ")[0]}</span></div>
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Code:</span><br/><span className="text-[#1a1a2e]">{compareProduct2.pn || "—"}</span></div>
                          <div><span className="text-[#555555] font-sans font-bold uppercase text-[9px]">Specs:</span><br/>
                            <div className="line-clamp-6 leading-tight text-[#1a1a2e]">{compareProduct2.sp}</div>
                          </div>
                          <div className="mt-auto pt-2"><span className="text-white font-bold bg-[#1a73e8] px-1.5 py-0.5 rounded flex items-center gap-1 w-fit"><CheckCircle className="w-3 h-3" /> In Stock</span></div>
                        </div>
                        
                        <button onClick={() => addToCart(compareProduct2)} className="mt-4 w-full py-2 bg-[#1a73e8] text-white font-bold uppercase tracking-wider text-[10px] rounded hover:bg-[#2b85e4] transition-colors flex items-center justify-center gap-1">
                          <ShoppingCart className="w-3 h-3" /> Add to Order
                        </button>
                      </div>
                    </div>
                    
                    {/* AI Response Section */}
                    <div className="border-t-2 border-dashed border-[#e8f0fe] bg-slate-50 p-4 flex flex-col gap-4">
                      <h3 className="font-black uppercase tracking-widest text-sm flex items-center gap-2 text-[#1a1a2e]">
                        🤖 AI COMPARISON ANALYSIS
                      </h3>
                      
                      <div className="flex flex-col gap-4 text-xs text-[#1a1a2e] leading-relaxed">
                        <div>
                          <p className="font-bold mb-2 uppercase tracking-wider text-[#555555]">📊 KEY DIFFERENCES:</p>
                          <div className="flex flex-col gap-3">
                            <p>1️⃣ <strong>Processor:</strong> {compareProduct1.n} ({compareProduct1.price}) has standard performance, while {compareProduct2.n} ({compareProduct2.price}) has upgraded performance components.</p>
                            <p>2️⃣ <strong>Performance:</strong> Higher-tier models are faster for multitasking, heavy apps, and demanding tasks. Standard models are good for basic browsing and office work.</p>
                            <p>3️⃣ <strong>Price:</strong> Compare the price tags – it is worth it if you do heavy work, video editing, or multitasking.</p>
                          </div>
                        </div>

                        <div className="bg-[#e8f0fe] p-4 rounded border border-[#1a73e8]/30">
                          <p className="font-bold mb-2 text-[#1a73e8] uppercase tracking-wider">💡 RECOMMENDATION:</p>
                          <p>If you are a student or do basic office work, the {compareProduct1.n} ({compareProduct1.price}) is perfect. If you do heavy multitasking or professional work, invest in the {compareProduct2.n} ({compareProduct2.price}) – it will serve you better in the long run.</p>
                        </div>

                        <p className="font-bold text-emerald-700 bg-emerald-50 p-3 rounded border border-emerald-200">✅ Your choice: Select the product that best fits your needs.</p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Storefront Footer Links */}
            <footer className="mt-6 pt-4 border-t border-slate-300/70 flex flex-wrap items-center justify-center gap-4 text-center pb-4">
              <button
                type="button"
                onClick={() => {
                  setCoopMyRequestPrefill("");
                  setShowCoopMyRequest(true);
                }}
                className="px-3.5 py-2 rounded-lg bg-[#1a2a4a] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Check my cooperative request</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCheckMyInvite(true)}
                className="px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 border border-[#1a2a4a] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                style={{ backgroundColor: "#facc15", color: "#0f172a" }}
              >
                <Search className="w-3.5 h-3.5 text-black" />
                <span>Check my invite</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCoopDesk(true)}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-100 border border-[#1a2a4a] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              >
                <Lock className="w-3.5 h-3.5 text-black" />
                <span>Cooperative Desk</span>
              </button>
            </footer>

          </main>

          {/* Floating Action Stack */}
          {inStore && (
            <div className="fixed bottom-20 right-4 flex flex-col gap-2 z-50 pointer-events-none items-end">
              <motion.button 
                drag
                dragMomentum={false}
                onClick={handleBack}
                className="w-12 h-12 bg-orange-600 hover:bg-orange-500 rounded-full flex flex-col items-center justify-center text-white shadow-[0_4px_15px_rgba(234,88,12,0.4)] border-2 border-white/20 cursor-grab active:cursor-grabbing pointer-events-auto"
                title="Go Back"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-[7.5px] font-black mt-[1px] tracking-wide">BACK</span>
              </motion.button>
              <motion.button 
                drag
                dragMomentum={false}
                onClick={() => setCurrentRoom("info")}
                className="w-12 h-12 bg-red-600 hover:bg-red-500 rounded-full flex flex-col items-center justify-center text-white shadow-[0_4px_15px_rgba(220,38,38,0.4)] border-2 border-white/20 cursor-grab active:cursor-grabbing pointer-events-auto"
                title="AI Support"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Bot className="w-4 h-4" />
                <span className="text-[8px] font-black mt-[1px]">AI</span>
              </motion.button>
              <motion.button 
                drag
                dragMomentum={false}
                onClick={() => setCurrentRoom("channels")}
                className="w-12 h-12 bg-purple-600 hover:bg-purple-500 rounded-full flex flex-col items-center justify-center text-white shadow-[0_4px_15px_rgba(147,51,234,0.4)] border-2 border-white/20 cursor-grab active:cursor-grabbing pointer-events-auto"
                title="Channels"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Network className="w-4 h-4" />
                <span className="text-[6.5px] font-black mt-[1px] tracking-wide uppercase">CHANNELS</span>
              </motion.button>
              {hubAllies.filter(a => a.status === 'active').length > 0 && (
                <motion.button 
                  drag
                  dragMomentum={false}
                  onClick={() => setShowAllyDirectory(true)}
                  className="w-12 h-12 bg-blue-600 hover:bg-blue-500 rounded-full flex flex-col items-center justify-center text-white shadow-[0_4px_15px_rgba(37,99,235,0.4)] border-2 border-white/20 cursor-grab active:cursor-grabbing pointer-events-auto"
                  title="Partners"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Handshake className="w-4 h-4" />
                  <span className="text-[7.5px] font-black mt-[1px] tracking-wide">ALLY</span>
                </motion.button>
              )}
              {!activeTenantSpace &&
                !pendingTenantConfirmation &&
                !showTenantSelfService &&
                !showQuestionLog &&
                !["invoice", "staff", "manager", "master"].includes(currentRoom) && (
                  <motion.button
                    drag
                    dragMomentum={false}
                    onClick={() => setCurrentRoom("staff")}
                    className="w-12 h-12 bg-[#facc15] hover:bg-[#fde047] rounded-full flex flex-col items-center justify-center text-black shadow-[0_4px_15px_rgba(250,204,21,0.45)] border-2 border-black/20 cursor-grab active:cursor-grabbing pointer-events-auto"
                    style={{ backgroundColor: "#facc15", color: "#0f172a" }}
                    title={staffIsLoggedIn ? "Open Staff Corner Portal" : "Staff Room Login"}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Users className="w-4 h-4 text-black" />
                    <span className="text-[7px] font-black mt-[1px] tracking-wide text-black">STAFF</span>
                  </motion.button>
                )}
            </div>
          )}

          {/* 3.5 Bottom Navigation - Fixed bottom bar */}
          <nav className="navbar bg-[var(--dk)]/95 backdrop-blur-md border-t-4 border-[#1a2a4a] overflow-x-auto">
            <div className="flex justify-between items-center px-2 py-1 max-w-[430px] mx-auto min-w-[430px]">
              {[
                { id: "gallery", label: "Gallery", icon: <Camera className="w-4 h-4" /> },
                { id: "video", label: "Videos", icon: <Video className="w-4 h-4" /> },
                { id: "display", label: "Display", icon: <Tv className="w-4 h-4" /> },
                { id: "showroom", label: "Show", icon: <Building className="w-4 h-4" /> },
                { id: "invoice", label: "Invoice", icon: <ShoppingCart className="w-4 h-4" /> },
                { id: "deals", label: "Deals", icon: <Tag className="w-4 h-4" /> },
                { id: "livesheet", label: "Prices", icon: <FileText className="w-4 h-4" /> },
                { id: "channels", label: "Channels", icon: <Network className="w-4 h-4" /> },
                { id: "operational", label: "Ops", icon: <MapPin className="w-4 h-4" /> },
                { id: "repair", label: "Repair", icon: <Wrench className="w-4 h-4" /> },
                { id: "info", label: "AI", icon: <MessageSquare className="w-4 h-4" /> },
                { id: "contact", label: "Contact", icon: <Mail className="w-4 h-4" /> },
                { id: "compare", label: "Compare", icon: <GitCompare className="w-4 h-4" /> },
                { id: "feedback", label: "Review", icon: <Star className="w-4 h-4" /> },
                { id: "pickup", label: "Pickup", icon: <Calendar className="w-4 h-4" /> },
                { id: "staff", label: "Staff", icon: <Lock className="w-4 h-4" /> },
                { id: "manager", label: "Manager", icon: <Settings className="w-4 h-4" /> },
                { id: "master", label: "Master", icon: <Shield className="w-4 h-4" /> },
                { id: "school", label: "School", icon: <GraduationCap className="w-4 h-4" /> }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { setCurrentRoom(tab.id); if (tab.id === "showroom") setActiveCategory(null); }}
                  className={`flex flex-col items-center py-1 flex-1 min-w-[28px] ${currentRoom === tab.id ? "text-red-700 border-t-2 border-red-700 font-bold" : "text-black/60"}`}
                >
                  {tab.icon}
                  <span className="text-[7px] tracking-tighter mt-0.5">{tab.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl text-white">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950 rounded-t-2xl">
              <h3 className="text-sm font-bold uppercase tracking-widest flex items-center gap-2 text-white">
                ℹ️ How to Use the Hublet
              </h3>
              <button onClick={() => setShowGuide(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-5 overflow-y-auto flex flex-col gap-6 flex-grow text-sm hide-scrollbar">
              <section>
                <h4 className="text-emerald-400 font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">📍 CUSTOMER ADVICE — Where to Start</h4>
                <ul className="flex flex-col gap-3">
                  <li className="leading-relaxed text-slate-300">
                    <strong className="text-white">BEST WAY TO START: DISPLAY FLOOR 🏪</strong> — Shows what is physically on display in the store. Every item shown here is available and on the shop floor. This is the cooler way to start.
                  </li>
                  <li className="leading-relaxed text-slate-300">
                    <strong className="text-white">💡 USING PRESETS</strong> — Tap any preset button (like DEFAULT or LAST IMPORTED SHEET) at the top of the rooms to change the view. DEFAULT shows our featured products.
                  </li>
                  <li className="leading-relaxed text-slate-300">
                    <strong className="text-white">FOR THE FULL CATALOGUE & TO PLACE AN ORDER: SHOWROOM 🛒</strong> — Browse by category, tap "Add to Order" to select items, selected items go directly to ORDERS & INVOICING.
                  </li>
                  <li className="leading-relaxed text-slate-300">
                    <strong className="text-white">TO VIEW PRODUCT IMAGES: GALLERY 🖼️</strong> — Shows pictures of products and office photos.
                  </li>
                  <li className="leading-relaxed text-slate-300">
                    <strong className="text-white">TO LEARN & EXPLORE: VIDEO GALLERY 🎬</strong> — Videos include: Manager's Address, How to Use the Hublet, Product Demos, Product Installation (how to mount and set up), Product Maintenance (how to maintain and care), Product Assembly (how to put together and dismantle).
                  </li>
                </ul>
              </section>

              <section>
                <h4 className="text-blue-400 font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">📱 NAVIGATION</h4>
                <p className="text-slate-300">Use the buttons at the <strong className="text-white">BOTTOM</strong> of the screen to switch between rooms.</p>
              </section>

              <section>
                <h4 className="text-amber-400 font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">🔼 IMPORTANT: SCROLL UP</h4>
                <p className="text-slate-300">If you don't see the button you need, <strong className="text-amber-400">SCROLL UP</strong>. If the keyboard covers the button, <strong className="text-amber-400">SCROLL UP</strong>.</p>
              </section>

              <section>
                <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">🔙 BACK BUTTON</h4>
                <p className="text-slate-300">Tap the <strong className="text-white">"← Back"</strong> button at the top-left to go back to the previous page.</p>
              </section>

              <section>
                <h4 className="text-purple-400 font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">🏠 ROOMS OVERVIEW</h4>
                <ol className="list-decimal pl-5 flex flex-col gap-2 text-slate-300 marker:text-purple-400 marker:font-bold text-xs">
                  <li><strong className="text-white">Display Floor 🏪</strong> — Quick view of products on display. Start here.</li>
                  <li><strong className="text-white">Showroom 🛒</strong> — Full catalogue by category. Browse all products.</li>
                  <li><strong className="text-white">Orders & Invoicing 📋</strong> — Review selected items and generate invoice.</li>
                  <li><strong className="text-white">Compare Room 📊</strong> — Compare up to 2 products side-by-side.</li>
                  <li><strong className="text-white">Hot Deals 🔥</strong> — Promotional and discounted products.</li>
                  <li><strong className="text-white">Price List 📊</strong> — Full product catalogue with all prices.</li>
                  <li><strong className="text-white">Gallery 🖼️</strong> — Browse product images and office photos.</li>
                  <li><strong className="text-white">Video Gallery 🎬</strong> — Watch product demos and tutorials.</li>
                  <li><strong className="text-white">Channels 📱</strong> — Connect with us on social media.</li>
                  <li><strong className="text-white">Operational Desk 🛎️</strong> — Contact our team for support.</li>
                  <li><strong className="text-white">Diagnostics Desk 🔧</strong> — Submit repair requests.</li>
                  <li><strong className="text-white">AI Support 🤖</strong> — Ask questions about products or orders.</li>
                  <li><strong className="text-white">GM Contact ⭐</strong> — Escalate major issues to General Manager.</li>
                  <li><strong className="text-white">Client Feedback 📝</strong> — Send us your feedback.</li>
                  <li><strong className="text-white">Pickup Scheduler 📅</strong> — Schedule time to collect orders.</li>
                </ol>
              </section>

              <section>
                <h4 className="text-slate-400 font-bold mb-3 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">💡 ADDITIONAL TIPS</h4>
                <ul className="flex flex-col gap-2 text-slate-300 list-disc pl-5 text-xs">
                  <li>Tap 🔒 to access staff controls (staff only)</li>
                  <li>Tap 💬 AI Support to ask questions</li>
                  <li>Use the search bar to find products quickly</li>
                </ul>
              </section>
            </div>
            
            <div className="p-4 border-t border-slate-800 bg-slate-950 rounded-b-2xl flex gap-3 shrink-0">
              <button 
                onClick={() => {
                  setShowGuide(false);
                  if (!inStore) {
                    setInStore(true);
                    _setCurrentRoom("showroom");
                  }
                }} 
                className="flex-[2] py-3 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-bold text-white uppercase tracking-wider transition-colors shadow-lg shadow-blue-900/20"
              >
                🚪 Enter the Hublet
              </button>
              <button 
                onClick={() => setShowGuide(false)} 
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm font-bold text-white uppercase tracking-wider transition-colors border border-slate-700"
              >
                ✖ Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Playback Modal */}
      {playingVideo && (
        <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md">
          <div className="bg-slate-950 border border-slate-800 rounded-xl w-full max-w-4xl flex flex-col shadow-2xl overflow-hidden relative">
            <button 
              onClick={() => setPlayingVideo(null)} 
              className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/50 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors backdrop-blur-sm border border-white/10"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="w-full aspect-video bg-black flex items-center justify-center relative">
              {playingVideo.url.includes("youtube.com") || playingVideo.url.includes("youtu.be") ? (
                <iframe 
                  src={`https://www.youtube.com/embed/${playingVideo.url.includes("v=") ? playingVideo.url.split("v=")[1].split("&")[0] : playingVideo.url.split("/").pop()}?autoplay=1`} 
                  className="w-full h-full border-0" 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen
                ></iframe>
              ) : playingVideo.url.includes("vimeo.com") ? (
                <iframe 
                  src={`https://player.vimeo.com/video/${playingVideo.url.split("/").pop()}?autoplay=1`} 
                  className="w-full h-full border-0" 
                  allow="autoplay; fullscreen; picture-in-picture" 
                  allowFullScreen
                ></iframe>
              ) : (
                <video 
                  src={playingVideo.url} 
                  controls 
                  autoPlay 
                  className="w-full h-full outline-none"
                >
                  Your browser does not support the video tag.
                </video>
              )}
            </div>
            
            <div className="p-5 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-red-900/50 text-red-300 border border-red-800 px-2 py-0.5 rounded font-mono uppercase tracking-wider">
                  {playingVideo.category}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  📅 {new Date(playingVideo.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white leading-tight">{playingVideo.title}</h2>
              {playingVideo.description && (
                <p className="text-sm text-slate-400 mt-2 leading-relaxed">{playingVideo.description}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-Up Product Detail Overlay */}
      <ProductDetailOverlay 
        selectedProduct={selectedProduct} 
        setSelectedProduct={setSelectedProduct}
        products={products}
        setProducts={setProducts}
        solarProducts={solarProducts}
        setSolarProducts={setSolarProducts}
        getDisplayPrice={getDisplayPrice}
        addToCart={addToCart}
        onAskCoop={handleOpenCoopRequest}
        canManage={staffIsLoggedIn}
        WA_SALES={WA_SALES}
        referralCode={enteredTenant?.referral_code || invoiceTenantCode || ""}
      />

      {/* Bulk Tagging Overlay */}
      {bulkPhotos.length > 0 && (
        <div className="fixed inset-0 z-[100] bg-slate-950/90 flex flex-col items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-md p-4 flex flex-col gap-4">
            {currentBulkIndex < bulkPhotos.length ? (
              <>
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h3 className="text-white font-bold text-sm uppercase tracking-wider">
                    Tag Photo {currentBulkIndex + 1} of {bulkPhotos.length}
                  </h3>
                  <button onClick={() => setBulkPhotos([])} className="text-slate-400 hover:text-white text-xs font-bold uppercase">Cancel</button>
                </div>

                <div className="bg-black rounded-lg overflow-hidden flex items-center justify-center h-48 border border-slate-800">
                  <img 
                    src={URL.createObjectURL(bulkPhotos[currentBulkIndex])} 
                    alt="To Tag" 
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Search Product to Assign To</label>
                  <input 
                    type="text" 
                    value={bulkTagSearchTerm}
                    onChange={(e) => setBulkTagSearchTerm(e.target.value)}
                    placeholder="Type name, brand, P/N or row..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none text-sm focus:border-emerald-500 font-mono"
                  />
                </div>

                <div className="flex-1 overflow-y-auto max-h-48 flex flex-col gap-1 pr-1 custom-scrollbar">
                  {(allDbProducts.length > 0 ? allDbProducts : products)
                    .filter(p => {
                      const q = bulkTagSearchTerm.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (p.n || "").toLowerCase().includes(q) ||
                        (p.brand || "").toLowerCase().includes(q) ||
                        (p.pn || "").toLowerCase().includes(q) ||
                        String(p.displayOrder || "").toLowerCase().includes(q)
                      );
                    })
                    .slice(0, 50)
                    .map(p => (
                      <button
                        key={p.id}
                        onClick={() => handleBulkConfirm(p)}
                        disabled={isBulkUploading}
                        className="w-full text-left bg-slate-800 hover:bg-slate-700 p-2.5 rounded border border-slate-700 text-xs text-slate-200 transition-colors disabled:opacity-50 flex flex-col gap-1"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-bold text-emerald-400 font-mono truncate">
                            {p.price && p.price.trim().toUpperCase() !== "CALL" ? db.formatNaira(p.price) : "CALL"}
                          </span>
                          <span className="text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded font-mono border border-slate-700 shrink-0">
                            Row {p.displayOrder || "—"}
                          </span>
                        </div>
                        <span className="truncate font-semibold text-white">{p.n}</span>
                        {(p.brand || p.pn) && (
                          <span className="text-[10px] text-slate-400 font-mono truncate">
                            {[p.brand, p.pn].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </button>
                  ))}
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t border-slate-800 mt-2">
                  <button 
                    onClick={handleBulkSkip}
                    disabled={isBulkUploading}
                    className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 py-2.5 rounded text-xs font-bold uppercase disabled:opacity-50 tracking-wider"
                  >
                    Skip Photo
                  </button>
                  {bulkStatusMsg && (
                    <p className={`text-center text-[11px] font-mono mt-1 ${bulkStatusMsg.includes("❌") ? "text-red-400" : "text-emerald-400"}`}>
                      {bulkStatusMsg}
                    </p>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-4 py-8">
                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center text-3xl font-bold border border-emerald-500/30">
                  ✓
                </div>
                <h3 className="text-white font-bold uppercase tracking-wider text-center text-sm">{bulkStatusMsg || "All photos processed!"}</h3>
                <button onClick={() => setBulkPhotos([])} className="mt-4 bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 rounded font-bold uppercase tracking-wider text-xs">
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    {/* TENANT CONFIRMATION SCREEN MODAL */}
      {pendingTenantConfirmation && (() => {
        const confirmTenant = pendingTenantConfirmation.tenant;
        const confirmPhotos = db.getVisitorGalleryPhotos(confirmTenant);
        return (
        <div className="fixed inset-0 z-[2500] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border-2 border-emerald-500/40 rounded-2xl w-full max-w-md overflow-hidden shadow-[0_0_35px_rgba(16,185,129,0.25)] flex flex-col">
            <div className="p-4 border-b border-slate-800 bg-emerald-950/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">Tenant Storefront Verification</span>
              </div>
              <button 
                onClick={() => setPendingTenantConfirmation(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 flex flex-col items-center text-center gap-4 bg-gradient-to-b from-slate-900 to-slate-950">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-emerald-500/60 shadow-xl bg-slate-950 flex items-center justify-center">
                {confirmPhotos.length > 0 ? (
                  <img 
                    src={confirmPhotos[0]} 
                    alt={confirmTenant.tenant_name} 
                    className={`w-full h-full ${db.isCustomGalleryOnlyTenant(confirmTenant) ? "object-contain p-1" : "object-cover"}`}
                  />
                ) : (
                  <Store className="w-12 h-12 text-emerald-500/70" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full uppercase font-bold tracking-widest bg-emerald-950 text-white border border-emerald-500/60 shadow-sm">
                    {confirmTenant.category}
                  </span>
                </div>
                <h3 className="text-2xl font-black text-white uppercase mt-2">
                  {confirmTenant.tenant_name}
                </h3>
                <p className="text-[11px] font-mono text-white mt-1 font-bold">
                  Code: <span className="text-white underline">{confirmTenant.referral_code}</span>
                </p>
                {confirmTenant.contact_info?.location && (
                  <p className="text-[11px] text-slate-300 mt-1 flex items-center justify-center gap-1">
                    <MapPin className="w-3 h-3 text-emerald-400" />
                    <span>{confirmTenant.contact_info.location}</span>
                  </p>
                )}
              </div>

              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 w-full text-left">
                <p className="text-base font-bold text-white text-center tracking-wide mb-1">
                  Is this who you want to buy from?
                </p>
                <p className="text-xs text-white text-center leading-relaxed" style={{ color: "#ffffff" }}>
                  Confirm to enter this storefront, browse available items, and ask HiTech Distributors for current pricing and availability via WhatsApp.
                </p>
                {confirmTenant.description && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs text-white line-clamp-3 italic">
                    "{confirmTenant.description}"
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
                <button
                  onClick={async () => {
                    const { tenant, source } = pendingTenantConfirmation;
                    rememberEnteredTenant(tenant);
                    await logTenantTraffic(tenant.id, tenant.referral_code, source);
                    setActiveTenantSpace(tenant);
                    setInvoiceTenantCode(tenant.referral_code);
                    setPendingTenantConfirmation(null);
                    setShowTenantDirectory(false);
                    setInStore(true);
                  }}
                  className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold uppercase tracking-wider text-xs shadow-lg shadow-emerald-900/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Yes, Enter Space</span>
                  <span>→</span>
                </button>
                <button
                  onClick={() => setPendingTenantConfirmation(null)}
                  className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold uppercase tracking-wider text-xs transition-colors border border-slate-700 cursor-pointer"
                >
                  Go Back
                </button>
              </div>
            </div>
          </div>
        </div>
      );})()}

      {/* FAST SINGLE-TENANT LOADING FRAME (no forced timer, appears instantly while fetching single DB row) */}
      {tenantLookupOverlay.active && (
        <div className="fixed inset-0 z-[2650] flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm p-6 text-center flex flex-col items-center gap-3 shadow-2xl">
            <RefreshCw className="w-8 h-8 text-red-500 animate-spin" />
            <h3 className="text-base font-black text-white tracking-wide">
              {tenantLookupOverlay.tenantName
                ? `Opening ${tenantLookupOverlay.tenantName}'s storefront`
                : "Opening storefront..."}
            </h3>
            <p className="text-xs text-slate-300">
              HiTech Distributors
            </p>
          </div>
        </div>
      )}

      {/* CONFIRMATION BEFORE ENTERING HITECH DISTRIBUTORS SHOWROOM FROM A TENANT */}
      {pendingShowroomConfirm && (
        <div className="fixed inset-0 z-[2700] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-slate-900 border-2 border-red-500/60 rounded-2xl w-full max-w-md p-6 shadow-2xl flex flex-col gap-5 text-white">
            <div className="flex flex-col gap-2 text-center">
              <h3 className="text-base font-black uppercase tracking-wider text-white">
                HiTech Distributors Showroom
              </h3>
              <p className="text-sm text-white leading-relaxed">
                You are entering the HiTech Distributors showroom with{" "}
                <strong>{pendingShowroomConfirm.tenant_name}</strong>&apos;s code{" "}
                <strong className="font-mono text-amber-300">{pendingShowroomConfirm.referral_code}</strong>. Your orders will be confirmed under this code.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  const tenant = pendingShowroomConfirm;
                  rememberEnteredTenant(tenant);
                  db.logTenantInterest({
                    referralCode: tenant.referral_code,
                    action: "enter_showroom",
                  });
                  setPendingShowroomConfirm(null);
                  setActiveTenantSpace(null);
                  setCurrentRoom("showroom");
                  setInStore(true);
                }}
                className="flex-1 py-3 px-4 bg-[#DC2626] hover:bg-[#B91C1C] text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer shadow-md"
                style={{ backgroundColor: "#DC2626", color: "#FFFFFF" }}
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setPendingShowroomConfirm(null)}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors border border-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN STANDALONE TENANT MINI-SPACE */}
      {activeTenantSpace && (() => {
        const isCustomOnly = db.isCustomGalleryOnlyTenant(activeTenantSpace);
        const visitorPhotos = db.getVisitorGalleryPhotos(activeTenantSpace);
        const hitechContactWaDigits = db.formatWhatsAppDigits(
          hitechContactWhatsapp || db.HITECH_CONTACT_FALLBACK_WHATSAPP
        );
        const storefrontEnquiryWaDigits = db.formatWhatsAppDigits(
          storefrontEnquiryWhatsapp || db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP
        );
        const storefrontEnquiryMessage = `Good day. I would like to know about a digital storefront for my business, preferably with an affiliate marketing system. Referral code: ${activeTenantSpace.referral_code}`;
        const tenantFirstName =
          (activeTenantSpace.contact_info?.owner_name || activeTenantSpace.tenant_name || "")
            .trim()
            .split(/\s+/)[0] || activeTenantSpace.tenant_name;
        const tenantOwnWaDigits = db.formatWhatsAppDigits(activeTenantSpace.contact_info?.whatsapp);
        const tenantDisplayPhone = (() => {
          const raw = String(activeTenantSpace.contact_info?.whatsapp || "").trim();
          if (!raw) return "";
          const digits = raw.replace(/\D/g, "");
          const local = digits.startsWith("234") && digits.length === 13 ? "0" + digits.slice(3) : digits;
          if (local.length === 11 && local.startsWith("0")) {
            return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
          }
          return raw;
        })();
        const tenantDirectMessage = `Hello ${tenantFirstName}, I saw your store on HiTech Distributors and I would like to ask you something.`;
        const isAdminViewer = Boolean(hitechSession && ["master", "manager"].includes((hitechSession.role || "").toLowerCase()));
        const uniqueCategories = Array.from(new Set(currentTenantProducts.map(p => (p.category || "").trim()).filter(Boolean)));
        const visibleTenantProducts = activeTenantCategoryFilter === "All"
          ? currentTenantProducts
          : currentTenantProducts.filter(p => (p.category || "").trim() === activeTenantCategoryFilter);

        return (
        <div 
          className="ht-legacy-shell fixed inset-0 z-[2300] w-full h-[100dvh] max-h-[100dvh] overflow-y-scroll overscroll-contain bg-slate-950 text-white flex flex-col font-sans select-text scroll-smooth touch-auto"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {/* Standalone Brand Navigation Header */}
          <header className="flex-shrink-0 sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 shadow-xl touch-auto">
            <div className="flex items-center gap-3 min-w-0">
              {visitorPhotos.length > 0 && (
                <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-emerald-500 bg-slate-950 flex-shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.3)] flex items-center justify-center">
                  <img src={visitorPhotos[0]} alt={activeTenantSpace.tenant_name} className={`w-full h-full ${isCustomOnly ? "object-contain p-0.5" : "object-cover"}`} />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border border-slate-900" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm sm:text-base font-black text-white uppercase tracking-wider truncate">
                    {activeTenantSpace.tenant_name}
                  </h1>
                  <span className="text-[8px] bg-emerald-950 text-emerald-400 border border-emerald-800/80 px-1.5 py-0.5 rounded font-bold uppercase tracking-widest hidden sm:inline-block flex-shrink-0">
                    Verified Merchant
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px]">
                  {activeTenantSpace.category && (
                    <>
                      <span className="text-white font-semibold truncate max-w-[160px] sm:max-w-none">
                        {activeTenantSpace.category}
                      </span>
                      <span className="text-slate-400">•</span>
                    </>
                  )}
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(activeTenantSpace.referral_code);
                      setCopiedTenantCode(true);
                      setTimeout(() => setCopiedTenantCode(false), 2000);
                    }}
                    className="font-mono text-white hover:text-emerald-300 flex items-center gap-1 cursor-pointer transition-colors"
                    title="Click to copy Agent Code"
                  >
                    <span>ID: <strong className="text-white font-bold">{activeTenantSpace.referral_code}</strong></span>
                    {copiedTenantCode ? <Check className="w-3 h-3 text-white" /> : <Copy className="w-3 h-3 text-white" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap overflow-x-auto scrollbar-none touch-auto py-0.5">
              {/* Share Storefront Link Button */}
              <button
                onClick={() => {
                  const shareUrl = `${window.location.origin}/?tenant=${activeTenantSpace.referral_code}`;
                  navigator.clipboard.writeText(shareUrl);
                  setCopiedStorefrontLink(true);
                  setTimeout(() => setCopiedStorefrontLink(false), 2500);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-900/60 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm flex-shrink-0"
                title="Copy shareable link (?tenant=CODE)"
              >
                {copiedStorefrontLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedStorefrontLink ? "Copied!" : "Share Link"}</span>
              </button>

              <button 
                onClick={() => {
                  setPendingShowroomConfirm(activeTenantSpace);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-900/60 hover:bg-blue-800 text-blue-200 hover:text-white border border-blue-700/80 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm flex-shrink-0"
                title="Browse HiTech Distributors Showroom"
              >
                <span>Browse HiTech Distributors Showroom</span>
              </button>

              {isAdminViewer && (
                <button
                  type="button"
                  onClick={() => {
                    setTenantSelfServiceInitialTenant(activeTenantSpace);
                    setTenantSelfServiceTab("products");
                    setShowTenantSelfService(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-950/90 hover:bg-amber-900 text-amber-200 border border-amber-700/80 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm flex-shrink-0"
                  title="Admin Mode: Upload Gallery & Product Photos"
                >
                  <Upload className="w-3.5 h-3.5 text-amber-300" />
                  <span>Manage Photos</span>
                </button>
              )}

              {/* Owner Access with Session Isolation */}
              {authenticatedMerchantSession && authenticatedMerchantSession.id === activeTenantSpace.id ? (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    onClick={() => {
                      setTenantSelfServiceInitialTenant(activeTenantSpace);
                      setTenantSelfServiceTab("gallery");
                      setShowTenantSelfService(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                    title="Open your verified owner workspace"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>⚙️ Manage My Store</span>
                  </button>
                  <button
                    onClick={() => {
                      setAuthenticatedMerchantSession(null);
                      sessionStorage.removeItem("hitech_auth_merchant_id");
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-red-500 hover:text-red-400 border border-red-900/60 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    title="Log out of owner mode"
                    style={{ color: "#ef4444" }}
                  >
                    <span>Log Out</span>
                  </button>
                </div>
              ) : authenticatedMerchantSession && authenticatedMerchantSession.id !== activeTenantSpace.id ? (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400" />
                    <span className="hidden sm:inline">Visiting {activeTenantSpace.tenant_name.split(' ')[0]}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-emerald-400">Signed in as {authenticatedMerchantSession.tenant_name.split(' ')[0]}</span>
                  </div>
                  <button
                    onClick={() => {
                      setAuthenticatedMerchantSession(null);
                      sessionStorage.removeItem("hitech_auth_merchant_id");
                    }}
                    className="px-2 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-red-500 hover:text-red-400 border border-red-900/60 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    title="Change / Log Out from current account"
                    style={{ color: "#ef4444" }}
                  >
                    <span>Change / Out</span>
                  </button>
                  <button
                    onClick={() => {
                      setTenantSelfServiceInitialTenant(authenticatedMerchantSession);
                      setTenantSelfServiceTab("gallery");
                      setShowTenantSelfService(true);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 text-emerald-400 border border-emerald-800 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    title="Open your own storefront management space"
                  >
                    <span>My Space</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setTenantSelfServiceInitialTenant(activeTenantSpace);
                    setTenantSelfServiceTab("gallery");
                    setShowTenantSelfService(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-emerald-400 hover:text-emerald-300 border border-emerald-900/60 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm flex-shrink-0"
                  title="Storefront owner? Sign in with your private PIN"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Owner Access</span>
                </button>
              )}
              <button 
                onClick={() => {
                  setActiveTenantSpace(null);
                  setInStore(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-red-500 hover:text-red-400 border border-red-900/60 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer shadow-sm flex-shrink-0"
                style={{ color: "#ef4444" }}
                title="Exit out of storefront"
              >
                <span>✕ Exit / Out</span>
              </button>
            </div>
          </header>

          {/* Main Scrollable Content */}
          <main className="w-full max-w-4xl mx-auto px-4 py-6 flex flex-col gap-8 pb-24 flex-grow">
            
            {/* Storefront Notification & Quick Navigation */}
            <div className="flex items-center justify-between bg-slate-900/90 border border-blue-900/60 rounded-xl px-4 py-2.5 shadow-sm">
              <span className="text-xs font-black flex items-center gap-1.5 text-white" style={{ color: "#ffffff" }}>
                <Store className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                <span className="text-white" style={{ color: "#ffffff" }}>
                  Browsing {activeTenantSpace.tenant_name} Storefront
                </span>
              </span>
              <button
                onClick={() => {
                  const el = document.getElementById("tenant-products-section");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="text-[11px] font-black flex items-center gap-1 bg-blue-950/90 border border-blue-600/80 px-3 py-1 rounded-lg cursor-pointer transition-colors shadow-sm hover:bg-blue-900/90 text-white"
                style={{ color: "#ffffff" }}
              >
                <span className="text-white" style={{ color: "#ffffff" }}>Jump to Products</span>
                <span className="text-white" style={{ color: "#ffffff" }}>↓</span>
              </button>
            </div>

            {/* 1. Tenant Name & Business Introduction */}
            <section className="bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl relative flex flex-col gap-4">
              <div className="flex items-start gap-4">
                {visitorPhotos.length > 0 && (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 shadow-inner flex items-center justify-center">
                    <img
                      src={visitorPhotos[0]}
                      alt={activeTenantSpace.tenant_name}
                      className={`w-full h-full ${isCustomOnly ? "object-contain p-1.5" : "object-cover"}`}
                    />
                  </div>
                )}

                <div className="flex-1 flex flex-col gap-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeTenantSpace.category && (
                      <span className="text-[10px] uppercase font-bold tracking-widest bg-emerald-950/80 text-white border border-emerald-500/60 px-2.5 py-1 rounded-md shadow-sm" style={{ color: "#ffffff" }}>
                        {activeTenantSpace.category}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-white bg-slate-900 border border-slate-700 px-2 py-1 rounded shadow-sm" style={{ color: "#ffffff" }}>
                      Promo Code: <strong className="text-white font-black">{activeTenantSpace.referral_code}</strong>
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight" style={{ color: "#ffffff" }}>
                    {activeTenantSpace.tenant_name}
                  </h2>
                </div>
              </div>

              {/* Matching stacked Tenant & HiTech Distributors banners directly under the tenant name */}
              <TenantShowroomBanners
                tenant={activeTenantSpace}
                visitorPhotos={visitorPhotos}
                tenantProducts={currentTenantProducts}
                onJumpToStore={() => {
                  const el = document.getElementById("tenant-products-section");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                onEnterHiTechShowroom={() => setPendingShowroomConfirm(activeTenantSpace)}
              />

              {(activeTenantSpace.contact_info?.owner_name || activeTenantSpace.contact_info?.location || activeTenantSpace.contact_info?.facebook) && (
                <div className="flex flex-wrap gap-2 text-[11px] text-white">
                  {activeTenantSpace.contact_info?.owner_name && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white flex items-center gap-1.5" style={{ color: "#ffffff" }}>
                      <User className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Owner: <strong className="text-white">{activeTenantSpace.contact_info.owner_name}</strong></span>
                    </span>
                  )}
                  {activeTenantSpace.contact_info?.location && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white flex items-center gap-1.5" style={{ color: "#ffffff" }}>
                      <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{activeTenantSpace.contact_info.location}</span>
                    </span>
                  )}
                  {activeTenantSpace.contact_info?.facebook && (
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white flex items-center gap-1.5" style={{ color: "#ffffff" }}>
                      <Facebook className="w-3.5 h-3.5 text-blue-400" />
                      <span>{activeTenantSpace.contact_info.facebook}</span>
                    </span>
                  )}
                </div>
              )}

              {activeTenantSpace.description && (
                <div className="text-xs sm:text-sm text-white leading-relaxed bg-slate-950/80 p-4 rounded-xl border border-slate-800 shadow-inner" style={{ color: "#ffffff" }}>
                  <h4 className="text-xs font-black uppercase tracking-widest text-white mb-2 flex items-center gap-1.5" style={{ color: "#ffffff" }}>
                    <Store className="w-3.5 h-3.5 text-white" />
                    <span>About This Merchant</span>
                  </h4>
                  <p className="text-white text-xs sm:text-sm leading-relaxed font-normal" style={{ color: "#ffffff" }}>{activeTenantSpace.description}</p>
                </div>
              )}

              {/* Second matching pair directly under the About text */}
              <TenantShowroomBanners
                tenant={activeTenantSpace}
                visitorPhotos={visitorPhotos}
                tenantProducts={currentTenantProducts}
                onJumpToStore={() => {
                  const el = document.getElementById("tenant-products-section");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                onEnterHiTechShowroom={() => setPendingShowroomConfirm(activeTenantSpace)}
              />
            </section>

            {/* 2. CONTACT ROW (one full-width gold-and-green Chat button; hidden if tenant has no number) */}
            {(tenantOwnWaDigits || hitechContactNotice) && (
              <div className="flex flex-col gap-2">
                {tenantOwnWaDigits && (
                  <>
                    <a
                      href={`https://wa.me/${tenantOwnWaDigits}?text=${encodeURIComponent(tenantDirectMessage)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full min-h-[64px] px-5 py-3.5 rounded-2xl flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
                      style={{
                        background: "linear-gradient(135deg, #facc15 0%, #eab308 32%, #22c55e 72%, #10b981 100%)",
                        color: "#052e16",
                        boxShadow: "0 0 24px rgba(250, 204, 21, 0.35), 0 8px 22px rgba(16, 185, 129, 0.28)",
                        border: "1px solid rgba(254, 240, 138, 0.85)",
                      }}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <MessageSquare className="w-5 h-5 flex-shrink-0" style={{ color: "#052e16" }} />
                        <span
                          className="text-sm sm:text-base font-black tracking-wide truncate"
                          style={{ color: "#052e16" }}
                        >
                          Chat with {tenantFirstName}
                        </span>
                      </span>
                      {tenantDisplayPhone && (
                        <span
                          className="text-xs sm:text-sm font-mono font-black flex-shrink-0"
                          style={{ color: "#052e16" }}
                        >
                          {tenantDisplayPhone}
                        </span>
                      )}
                    </a>
                    <p className="text-xs text-white leading-snug" style={{ color: "#e2e8f0" }}>
                      To buy a product, tap Ask for price so HiTech Distributors can confirm your order.
                    </p>
                  </>
                )}
                {hitechContactNotice && (
                  <div className="px-3 py-2 rounded-lg bg-amber-950/90 border border-amber-700/80 text-amber-200 text-[11px] font-mono flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span>{hitechContactNotice}</span>
                  </div>
                )}
              </div>
            )}

            {/* 3. BIG BLUE DROP-DOWN BUTTON (closed by default, directly above Product Catalog) */}
            <StorefrontEnquirySection tenant={activeTenantSpace} />

            {/* 4. Category Filters & Product Catalog Section */}
            <section id="tenant-products-section" className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-lg font-black text-white uppercase tracking-wider flex items-center gap-2" style={{ color: "#ffffff" }}>
                    <Store className="w-5 h-5 text-emerald-400" />
                    <span style={{ color: "#ffffff" }}>Product Catalog & Listings</span>
                  </h3>
                  <p className="text-xs text-white mt-0.5" style={{ color: "#ffffff" }}>
                    Browse items from {activeTenantSpace.tenant_name} and tap Ask for price to chat directly with HiTech Distributors
                  </p>
                </div>
                <div className="text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-3 py-1 rounded-full w-fit">
                  {visibleTenantProducts.length} {visibleTenantProducts.length === 1 ? "Product" : "Products"} Available
                </div>
              </div>

              {uniqueCategories.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {["All", ...uniqueCategories].map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveTenantCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer text-white ${
                        activeTenantCategoryFilter === cat
                          ? "bg-emerald-600 text-white border-emerald-400 shadow-sm"
                          : "bg-slate-900 text-white border-slate-700 hover:border-slate-500 hover:bg-slate-800"
                      }`}
                      style={{ color: "#ffffff" }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {loadingTenantProducts ? (
                <div className="py-16 text-center flex flex-col items-center justify-center gap-3">
                  <RefreshCw className="w-8 h-8 text-emerald-400 animate-spin" />
                  <p className="text-xs text-white font-mono" style={{ color: "#ffffff" }}>
                    Opening {activeTenantSpace.tenant_name}&apos;s storefront
                  </p>
                </div>
              ) : visibleTenantProducts.length === 0 ? (
                <div className="py-12 px-6 rounded-2xl bg-slate-900/60 border border-dashed border-slate-800 text-center flex flex-col items-center gap-3">
                  <Store className="w-10 h-10 text-slate-400" />
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider" style={{ color: "#ffffff" }}>
                    {activeTenantSpace.contact_info?.is_affiliate_only
                      ? "Official HiTech Distributors Affiliate Partner"
                      : "No Products Currently Listed"}
                  </h4>
                  <p className="text-xs text-white max-w-sm" style={{ color: "#e2e8f0" }}>
                    {activeTenantSpace.contact_info?.is_affiliate_only
                      ? `${activeTenantSpace.tenant_name} is a full affiliate marketer for HiTech Distributors. Browse the HiTech Distributors showroom or chat with HiTech Distributors using referral code ${activeTenantSpace.referral_code}.`
                      : `Products are being updated for ${activeTenantSpace.tenant_name}. Reach out via WhatsApp for availability.`}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                    {activeTenantSpace.contact_info?.is_affiliate_only && (
                      <button
                        type="button"
                        onClick={() => {
                          setPendingShowroomConfirm(activeTenantSpace);
                        }}
                        className="px-5 py-2.5 bg-blue-700 hover:bg-blue-600 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                        style={{ color: "#ffffff" }}
                      >
                        <Store className="w-4 h-4 text-white" />
                        <span style={{ color: "#ffffff" }}>Browse HiTech Distributors Showroom</span>
                      </button>
                    )}
                    {hitechContactWaDigits && (
                      <a 
                        href={`https://wa.me/${hitechContactWaDigits}?text=${encodeURIComponent(`Good day HiTech Distributors. I am coming from ${activeTenantSpace.tenant_name}. Please send me product availability. Referral code: ${activeTenantSpace.referral_code}`)}`}
                        target="_blank" 
                        rel="noreferrer"
                        onClick={() => {
                          rememberEnteredTenant(activeTenantSpace);
                          db.logTenantInterest({
                            referralCode: activeTenantSpace.referral_code,
                            action: "whatsapp",
                          });
                        }}
                        className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2"
                        style={{ color: "#ffffff" }}
                      >
                        <MessageSquare className="w-4 h-4 text-white" />
                        <span style={{ color: "#ffffff" }}>Contact HiTech Distributors</span>
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {visibleTenantProducts.map(prod => {
                    const prodPhotos = db.getProductPhotos(prod);
                    const activeIdx = Math.min(activeProductPhotoIndex[prod.id] || 0, Math.max(0, prodPhotos.length - 1));
                    const activePhoto = prodPhotos[activeIdx] || "";
                    const askPriceMessage = `Hello HiTech Distributors, I am interested in ${prod.product_name}. Please send me the price and availability. Referral code: ${activeTenantSpace.referral_code}`;

                    return (
                      <div 
                        key={prod.id} 
                        className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 flex flex-col gap-3 transition-all hover:shadow-[0_4px_20px_rgba(16,185,129,0.1)] group"
                      >
                        {/* Photo (uncropped object-contain + multi-photo switcher) */}
                        <div className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-slate-950 border border-slate-800/80 relative flex items-center justify-center">
                          {activePhoto ? (
                            <img 
                              src={activePhoto} 
                              alt={prod.product_name} 
                              onClick={() => setTenantProductLightbox({ product: prod, photos: prodPhotos, index: activeIdx })}
                              className={`w-full h-full cursor-zoom-in transition-transform duration-300 ${isCustomOnly || prodPhotos.length > 0 ? "object-contain p-1" : "object-cover"}`}
                            />
                          ) : (
                            <Box className="w-10 h-10 text-slate-700" />
                          )}
                          {prodPhotos.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveProductPhotoIndex(prev => ({
                                    ...prev,
                                    [prod.id]: (activeIdx - 1 + prodPhotos.length) % prodPhotos.length
                                  }));
                                }}
                                className="absolute left-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white border border-slate-700 cursor-pointer"
                                aria-label="Previous product photo"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveProductPhotoIndex(prev => ({
                                    ...prev,
                                    [prod.id]: (activeIdx + 1) % prodPhotos.length
                                  }));
                                }}
                                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-full bg-slate-900/85 hover:bg-slate-800 text-white border border-slate-700 cursor-pointer"
                                aria-label="Next product photo"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                              <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-slate-950/90 text-[9px] font-mono text-white border border-slate-700">
                                {activeIdx + 1} / {prodPhotos.length}
                              </span>
                            </>
                          )}
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-widest bg-emerald-950/80 text-emerald-400 border border-emerald-800/60 backdrop-blur-sm">
                            In Stock
                          </span>
                          {prod.category && (
                            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-slate-950/90 text-white border border-slate-700 backdrop-blur-sm" style={{ color: "#ffffff" }}>
                              {prod.category}
                            </span>
                          )}
                        </div>

                        {/* Title & Description */}
                        <div className="flex-1 flex flex-col gap-1.5">
                          <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors line-clamp-2" style={{ color: "#ffffff" }}>
                            {prod.product_name}
                          </h4>
                          {prod.description && (
                            <p className="text-xs text-white line-clamp-3 leading-relaxed" style={{ color: "#e2e8f0" }}>
                              {prod.description}
                            </p>
                          )}
                        </div>

                        {/* Action (no price shown in any tenant store) */}
                        <div className="pt-2 border-t border-slate-800/80">
                          <a
                            href={`https://wa.me/${hitechContactWaDigits}?text=${encodeURIComponent(askPriceMessage)}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => {
                              rememberEnteredTenant(activeTenantSpace);
                              db.logTenantInterest({
                                referralCode: activeTenantSpace.referral_code,
                                productId: prod.id,
                                productName: prod.product_name,
                                action: "whatsapp",
                              });
                              db.saveTenantOrder({
                                tenant_id: activeTenantSpace.id,
                                tenant_name: activeTenantSpace.tenant_name,
                                product_id: prod.id,
                                product_name: prod.product_name,
                                quantity: 1,
                                unit: prod.unit || "piece",
                                unit_price: null,
                                total_amount: 0,
                                customer_name: "WhatsApp Price Inquiry",
                                customer_phone: "",
                                delivery: false,
                                notes: `Asked for price via HiTech Distributors WhatsApp (Referral: ${activeTenantSpace.referral_code})`,
                                status: "New"
                              }).catch(() => {});
                            }}
                            className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                            style={{ color: "#ffffff" }}
                          >
                            <MessageSquare className="w-4 h-4 text-white" />
                            <span style={{ color: "#ffffff" }}>Ask for price</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Merchant Showcase Gallery (below Product Catalog) */}
            {visitorPhotos.length > 0 && (
              <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-white flex items-center gap-1.5" style={{ color: "#ffffff" }}>
                    <Camera className="w-4 h-4 text-white" />
                    <span className="text-white" style={{ color: "#ffffff" }}>
                      {isCustomOnly ? "Merchant Showcase Gallery" : "30-Slot Merchant Showcase Gallery"}
                    </span>
                  </h4>
                  <span className="text-[10px] font-mono font-bold text-white bg-slate-950 border border-slate-700 px-2.5 py-0.5 rounded shadow-sm" style={{ color: "#ffffff" }}>
                    {isCustomOnly ? `${visitorPhotos.length} Uploaded Photo${visitorPhotos.length === 1 ? "" : "s"}` : `${visitorPhotos.length} Photo Slots Available`}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {visitorPhotos.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setLightboxPhotoIndex(idx)}
                      className="group relative aspect-square rounded-lg overflow-hidden border border-slate-800 bg-slate-950 cursor-pointer hover:border-emerald-500/80 transition-all hover:shadow-[0_0_10px_rgba(16,185,129,0.3)] flex items-center justify-center"
                      title={isCustomOnly ? `Click to view photo ${idx + 1}` : `Click to view Slot #${idx + 1}`}
                    >
                      <img
                        src={url}
                        alt={isCustomOnly ? `Photo ${idx + 1}` : `Slot ${idx + 1}`}
                        className={`w-full h-full transition-transform duration-300 ${isCustomOnly ? "object-contain p-1" : "object-cover group-hover:scale-110"}`}
                      />
                      {!isCustomOnly && (
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-1 text-center">
                          <span className="text-[9px] font-mono text-white font-bold bg-slate-900/90 px-1.5 py-0.5 rounded border border-white/20">
                            Slot #{idx + 1}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </main>

          {/* Compact Round Floating Quick Actions Trigger */}
          <TenantFloatingMenu
            tenant={activeTenantSpace}
            tenantFirstName={tenantFirstName}
            tenantOwnWaDigits={tenantOwnWaDigits}
            tenantDirectMessage={tenantDirectMessage}
            hitechContactWaDigits={hitechContactWaDigits}
            storefrontEnquiryWaDigits={storefrontEnquiryWaDigits}
            storefrontEnquiryLoaded={storefrontEnquiryLoaded}
            storefrontEnquiryMessage={storefrontEnquiryMessage}
            storefrontEnquiryNotice={storefrontEnquiryNotice}
            onSetStorefrontEnquiryWhatsapp={setStorefrontEnquiryWhatsapp}
            onSetStorefrontEnquiryLoaded={setStorefrontEnquiryLoaded}
            onSetStorefrontEnquiryNotice={setStorefrontEnquiryNotice}
            onContactHiTechClick={() => {
              rememberEnteredTenant(activeTenantSpace);
              db.logTenantInterest({
                referralCode: activeTenantSpace.referral_code,
                action: "whatsapp",
              });
            }}
            onExit={() => {
              setActiveTenantSpace(null);
              setInStore(true);
            }}
          />
        </div>
      );})()}

      {/* Active Ally Modal */}
      {activeAllyModal && (
        <div className="fixed inset-0 z-[2150] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#0f172a] border border-blue-500/30 rounded-xl w-full max-w-lg overflow-hidden shadow-[0_0_20px_rgba(59,130,246,0.15)] relative">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-blue-950/20">
              <div className="flex items-center gap-2">
                <Handshake className="w-5 h-5 text-blue-400" />
                <h3 className="font-black text-white uppercase tracking-widest text-sm">HubAlly: {activeAllyModal.ally_name}</h3>
              </div>
              <button onClick={() => setActiveAllyModal(null)} className="text-slate-400 hover:text-white transition-colors p-1 bg-slate-900 rounded-full hover:bg-slate-800 border border-slate-800">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-6 bg-slate-950 flex flex-col items-center text-center gap-4">
              <div className="w-24 h-24 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                {activeAllyModal.logo_or_photo ? (
                  <img src={activeAllyModal.logo_or_photo} alt={activeAllyModal.ally_name} className="w-full h-full object-cover" />
                ) : (
                  <Handshake className="w-10 h-10 text-blue-900/50" />
                )}
              </div>
              
              <div>
                <span className="text-[10px] px-2 py-1 rounded uppercase font-bold tracking-widest bg-blue-950/40 text-blue-400 border border-blue-800/50">{activeAllyModal.business_type}</span>
                <h2 className="text-xl font-black text-white uppercase mt-3">{activeAllyModal.ally_name}</h2>
              </div>
              
              <p className="text-sm text-slate-300 leading-relaxed max-w-sm">{activeAllyModal.description}</p>
              
              {activeAllyModal.external_link && (
                <a href={activeAllyModal.external_link} target="_blank" rel="noreferrer" className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold uppercase tracking-wider text-xs transition-colors shadow-lg mt-2 flex items-center justify-center gap-2">
                  <ExternalLink className="w-4 h-4" /> Visit Partner Website
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Ally Directory Modal */}
      {showAllyDirectory && (
        <div className="fixed inset-0 z-[2100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-[#0f172a] border border-blue-500/30 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-[0_0_20px_rgba(59,130,246,0.15)] relative">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-blue-950/20">
              <div className="flex items-center gap-2">
                <Handshake className="w-5 h-5 text-blue-400" />
                <h3 className="font-black text-white uppercase tracking-widest text-sm">HubAlly Directory</h3>
              </div>
              <button onClick={() => setShowAllyDirectory(false)} className="text-slate-400 hover:text-white transition-colors p-1 bg-slate-900 rounded-full hover:bg-slate-800 border border-slate-800 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto overscroll-contain flex-1 bg-slate-950 flex flex-col gap-3" style={{ WebkitOverflowScrolling: "touch" }}>
              {hubAllies.length > 0 ? (
                hubAllies.map(ally => (
                  <div key={ally.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900 flex flex-col sm:flex-row gap-4 items-center sm:items-start group hover:border-blue-500/50 transition-colors">
                    <div className="w-16 h-16 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {ally.logo_or_photo ? (
                        <img src={ally.logo_or_photo} alt={ally.ally_name} className="w-full h-full object-cover" />
                      ) : (
                        <Handshake className="w-8 h-8 text-blue-900/50" />
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-1 text-center sm:text-left">
                      <div className="flex items-center gap-2 justify-center sm:justify-start">
                        <h4 className="font-bold text-white uppercase">{ally.ally_name}</h4>
                        <span className="text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-widest bg-blue-950/40 text-blue-400 border border-blue-800/50">{ally.business_type}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-md line-clamp-2">{ally.description}</p>
                      
                      <div className="flex flex-wrap gap-2 mt-2 justify-center sm:justify-start">
                        {ally.external_link && (
                          <a href={ally.external_link} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded transition-colors shadow-sm">
                            <ExternalLink className="w-3 h-3" /> Visit Site
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center border border-slate-800 border-dashed rounded-xl bg-slate-900/50">
                  <Handshake className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">No Allies Found</p>
                  <p className="text-xs text-slate-600 mt-1">Check back later for new partnerships.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tenant Directory Modal */}
      {showTenantDirectory && (
        <div className="fixed inset-0 z-[2100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="bg-[#0f172a] border border-emerald-500/30 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-[0_0_20px_rgba(16,185,129,0.15)] relative">
            <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-emerald-950/40">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-400" />
                <h3 className="font-black text-white uppercase tracking-widest text-sm">HubTenant Directory</h3>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={async () => {
                    const refreshed = await db.fetchHubTenants();
                    setHubTenants(refreshed);
                  }}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300 font-mono uppercase bg-emerald-950/80 hover:bg-emerald-900 px-2.5 py-1 rounded border border-emerald-800/60 cursor-pointer flex items-center gap-1 transition-colors"
                  title="Reload active tenant directory"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refresh</span>
                </button>
                <button onClick={() => setShowTenantDirectory(false)} className="text-slate-400 hover:text-white transition-colors p-1 bg-slate-900 rounded-full hover:bg-slate-800 border border-slate-800 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            <div className="p-4 overflow-y-auto overscroll-contain flex-1 bg-slate-950 flex flex-col gap-3" style={{ WebkitOverflowScrolling: "touch" }}>
              {hubTenants.length > 0 ? (
                hubTenants.map(tenant => {
                  const dirPhotos = db.getVisitorGalleryPhotos(tenant);
                  const isCustomDir = db.isCustomGalleryOnlyTenant(tenant);
                  return (
                  <div key={tenant.id} className="p-4 rounded-xl border border-slate-800 bg-slate-900 flex flex-col sm:flex-row gap-4 items-center sm:items-start group hover:border-emerald-500/50 transition-colors shadow-sm">
                    <div className="w-16 h-16 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {dirPhotos.length > 0 ? (
                        <img src={dirPhotos[0]} alt={tenant.tenant_name} className={`w-full h-full ${isCustomDir ? "object-contain p-1" : "object-cover"}`} />
                      ) : (
                        <Store className="w-8 h-8 text-emerald-900/50" />
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-1 text-center sm:text-left">
                      <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                        <h4 className="font-bold text-white uppercase">{tenant.tenant_name}</h4>
                        <span className="text-[9px] px-2 py-0.5 rounded-full uppercase font-bold tracking-widest bg-emerald-950/60 text-emerald-400 border border-emerald-800/50">{tenant.category}</span>
                        <span className="text-[9px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">Code: {tenant.referral_code}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-md line-clamp-2 mt-1">{tenant.description}</p>
                      
                      <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                        <button 
                          onClick={() => { 
                            setPendingTenantConfirmation({ tenant, source: 'discovery' });
                          }} 
                          className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg transition-colors shadow-sm cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>Enter Space →</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );})
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center border border-slate-800 border-dashed rounded-xl bg-slate-900/50">
                  <Store className="w-8 h-8 text-slate-700 mb-2" />
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No Tenants Loaded</p>
                  <p className="text-xs text-slate-500 mt-1 mb-3">Load the official HiTech Hublet tenants.</p>
                  <button
                    onClick={async () => {
                      const loaded = await db.fetchHubTenants();
                      setHubTenants(loaded);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-sm transition-colors cursor-pointer"
                  >
                    Restore Official Tenants
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer Full-Screen Lightbox for Tenant Space */}
      {activeTenantSpace && lightboxPhotoIndex !== null && (
        <TenantPhotoLightbox
          photos={db.getVisitorGalleryPhotos(activeTenantSpace)}
          initialIndex={lightboxPhotoIndex}
          isOpen={lightboxPhotoIndex !== null}
          onClose={() => setLightboxPhotoIndex(null)}
          isEditable={false}
          useMockupFallback={!db.isCustomGalleryOnlyTenant(activeTenantSpace)}
          tenantName={activeTenantSpace.tenant_name}
        />
      )}

      {/* Customer Full-Screen Uncropped Lightbox for Product Photos */}
      {tenantProductLightbox && (
        <TenantPhotoLightbox
          photos={tenantProductLightbox.photos}
          initialIndex={tenantProductLightbox.index}
          isOpen={true}
          onClose={() => setTenantProductLightbox(null)}
          isEditable={false}
          useMockupFallback={false}
          slotLabel="Photo"
          tenantName={tenantProductLightbox.product.product_name}
        />
      )}

      {/* Admin-only Tenant Photo / Logo Uploader Modal (Manager & Master only) */}
      {managerIsLoggedIn && managerPhotoTenant && (
        <TenantPhotoManagerModal
          tenant={managerPhotoTenant}
          session={hitechSession}
          onClose={() => setManagerPhotoTenant(null)}
          onTenantUpdated={(updated) => {
            setHubTenants(prev => prev.map(t => t.id === updated.id ? updated : t));
            setManagerPhotoTenant(updated);
            if (activeTenantSpace && activeTenantSpace.id === updated.id) {
              setActiveTenantSpace(updated);
            }
            if (authenticatedMerchantSession && authenticatedMerchantSession.id === updated.id) {
              setAuthenticatedMerchantSession(updated);
            }
          }}
        />
      )}

      {/* Tenant Self-Service (My Gallery, My Products, My Earnings, Settings) */}
      {showTenantSelfService && (
        <TenantSelfService
          initialTenant={tenantSelfServiceInitialTenant}
          currentSessionTenant={authenticatedMerchantSession}
          adminSession={hitechSession}
          initialTab={tenantSelfServiceTab}
          onClose={() => {
            setShowTenantSelfService(false);
            setTenantSelfServiceInitialTenant(null);
            setTenantSelfServiceTab("gallery");
          }}
          onAuthenticated={(tenant) => {
            setAuthenticatedMerchantSession(tenant);
            sessionStorage.setItem("hitech_auth_merchant_id", tenant.id);
          }}
          onLogout={() => {
            setAuthenticatedMerchantSession(null);
            sessionStorage.removeItem("hitech_auth_merchant_id");
            setShowTenantSelfService(false);
            setTenantSelfServiceInitialTenant(null);
            setTenantSelfServiceTab("gallery");
          }}
          onTenantUpdated={(updated) => {
            setHubTenants(prev => prev.map(t => t.id === updated.id ? updated : t));
            if (activeTenantSpace && activeTenantSpace.id === updated.id) {
              setActiveTenantSpace(updated);
            }
            if (authenticatedMerchantSession && authenticatedMerchantSession.id === updated.id) {
              setAuthenticatedMerchantSession(updated);
            }
          }}
          onProductUpdated={async (tid) => {
            const refreshed = await db.fetchTenantProducts(tid);
            if (activeTenantSpace && activeTenantSpace.id === tid) {
              setCurrentTenantProducts(refreshed.filter(p => p.in_stock));
            }
            if (selectedTenantForProducts && selectedTenantForProducts.id === tid) {
              setTenantProductsList(refreshed);
            }
          }}
          onOpenStorefront={(tenant) => {
            setShowTenantSelfService(false);
            setTenantSelfServiceInitialTenant(null);
            setTenantSelfServiceTab("gallery");
            setPendingTenantConfirmation({ tenant, source: 'referral' });
          }}
        />
      )}
      {/* Customer Direct Order Modal for Tenant Products */}
      {orderingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full text-slate-100 shadow-2xl relative my-8">
            <button
              onClick={() => {
                setOrderingProduct(null);
                setOrderSuccessNotice(null);
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {orderSuccessNotice ? (
              <div className="text-center py-6 flex flex-col items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">Order Received!</h3>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Your order was submitted directly to <strong className="text-emerald-400">{orderingProduct.tenant.tenant_name}</strong>.
                  </p>
                </div>
                <div className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-left text-xs font-mono flex flex-col gap-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Order Ref:</span>
                    <span className="text-slate-200 font-bold">{orderSuccessNotice.id.slice(0, 8)}...</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Item:</span>
                    <span className="text-slate-200">{orderSuccessNotice.product_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Quantity:</span>
                    <span className="text-emerald-400 font-bold">{orderSuccessNotice.quantity} {orderSuccessNotice.unit}</span>
                  </div>
                  {orderSuccessNotice.total_amount > 0 && (
                    <div className="flex justify-between border-t border-slate-800 pt-1.5">
                      <span className="text-slate-500">Total:</span>
                      <span className="text-emerald-400 font-bold text-sm">₦{Number(orderSuccessNotice.total_amount).toLocaleString()}</span>
                    </div>
                  )}
                  {orderSuccessNotice.delivery && (
                    <div className="border-t border-slate-800 pt-1.5 text-slate-400">
                      <span>Delivery: {orderSuccessNotice.delivery_address}</span>
                    </div>
                  )}
                </div>

                {orderingProduct.tenant.contact_info?.whatsapp && (
                  <a
                    href={`https://wa.me/${orderingProduct.tenant.contact_info.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Hello ${orderingProduct.tenant.tenant_name}, I just placed order #${orderSuccessNotice.id.slice(0, 8)} for ${orderSuccessNotice.quantity} ${orderSuccessNotice.unit} of ${orderSuccessNotice.product_name}. Customer: ${orderSuccessNotice.customer_name} (${orderSuccessNotice.customer_phone}).`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-950/50"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Chat with {orderingProduct.tenant.tenant_name} on WhatsApp</span>
                  </a>
                )}

                <button
                  onClick={() => {
                    setOrderingProduct(null);
                    setOrderSuccessNotice(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white underline cursor-pointer mt-1"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
                    <ShoppingCart className="w-4 h-4" />
                    <span>Place Order &bull; {orderingProduct.tenant.tenant_name}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1">
                    {orderingProduct.product.product_name}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {orderingProduct.product.price ? (
                      <span className="text-emerald-400 font-bold font-mono">
                        ₦{Number(orderingProduct.product.price).toLocaleString()} per {orderingProduct.product.unit || "unit"}
                      </span>
                    ) : (
                      <span className="text-amber-400 font-mono italic">
                        Price on request {orderingProduct.product.unit ? `(per ${orderingProduct.product.unit})` : ""}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {/* Quantity and Live Calculation */}
                  <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
                    <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex justify-between">
                      <span>Quantity ({orderingProduct.product.unit || "units"})</span>
                      <span className="text-[10px] text-slate-500">Supports decimals (e.g. 2.5)</span>
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        step="any"
                        min="0.1"
                        value={orderQty}
                        onChange={(e) => setOrderQty(e.target.value)}
                        className="w-32 px-3 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-bold text-base focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        placeholder="1"
                      />
                      <span className="text-sm font-semibold text-slate-300 uppercase tracking-wider font-mono">
                        {orderingProduct.product.unit || "units"}
                      </span>
                    </div>

                    {/* Live total display */}
                    <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-400 font-mono">Total Estimated:</span>
                      {orderingProduct.product.price ? (
                        <span className="text-lg font-extrabold text-emerald-400 font-mono">
                          ₦{(Math.max(0, parseFloat(orderQty) || 0) * Number(orderingProduct.product.price)).toLocaleString()}
                        </span>
                      ) : (
                        <span className="text-xs text-amber-400 italic">
                          Price on request (Quote via WhatsApp)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Customer Details */}
                  <div className="flex flex-col gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Your Name <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="text"
                        value={orderCustomerName}
                        onChange={(e) => setOrderCustomerName(e.target.value)}
                        placeholder="e.g. Amaka Okafor"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Phone / WhatsApp Number <span className="text-red-400">*</span>
                      </label>
                      <input
                        type="tel"
                        value={orderCustomerPhone}
                        onChange={(e) => setOrderCustomerPhone(e.target.value)}
                        placeholder="e.g. 0816 510 3607"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>

                    {/* Delivery Option */}
                    <div className="pt-1">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={orderIsDelivery}
                          onChange={(e) => setOrderIsDelivery(e.target.checked)}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-blue-400" />
                          <span>Request Delivery to Address</span>
                        </span>
                      </label>

                      {orderIsDelivery && (
                        <div className="mt-2 pl-6">
                          <label className="block text-[11px] font-bold text-slate-300 mb-1">
                            Delivery Address in Nigeria <span className="text-red-400">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={orderDeliveryAddress}
                            onChange={(e) => setOrderDeliveryAddress(e.target.value)}
                            placeholder="Enter street address, landmark, town/city, and state"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Customer Notes */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">
                        Special Instructions / Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={orderCustomerNotes}
                        onChange={(e) => setOrderCustomerNotes(e.target.value)}
                        placeholder="e.g. please package tightly, call when nearby"
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Submit Action */}
                <div className="flex gap-3 pt-2">
                  <button
                    disabled={orderSubmitting || !orderCustomerName.trim() || !orderCustomerPhone.trim() || (orderIsDelivery && !orderDeliveryAddress.trim())}
                    onClick={async () => {
                      if (!orderCustomerName.trim() || !orderCustomerPhone.trim()) {
                        alert("Please enter your name and phone number.");
                        return;
                      }
                      if (orderIsDelivery && !orderDeliveryAddress.trim()) {
                        alert("Please provide your delivery address.");
                        return;
                      }
                      setOrderSubmitting(true);
                      try {
                        const qty = Math.max(0.1, parseFloat(orderQty) || 1);
                        const unitPrice = orderingProduct.product.price ? Number(orderingProduct.product.price) : null;
                        const totalPrice = unitPrice !== null ? qty * unitPrice : null;

                        const newOrder = await db.saveTenantOrder({
                          tenant_id: orderingProduct.tenant.id,
                          tenant_name: orderingProduct.tenant.tenant_name,
                          product_id: orderingProduct.product.id,
                          product_name: orderingProduct.product.product_name,
                          quantity: qty,
                          unit: orderingProduct.product.unit || "unit",
                          unit_price: unitPrice,
                          total_amount: totalPrice || 0,
                          customer_name: orderCustomerName.trim(),
                          customer_phone: orderCustomerPhone.trim(),
                          delivery: orderIsDelivery,
                          delivery_address: orderIsDelivery ? orderDeliveryAddress.trim() : undefined,
                          notes: orderCustomerNotes.trim() || undefined,
                          status: "New",
                        });

                        if (totalPrice && totalPrice > 0) {
                          const commRate = orderingProduct.tenant.commission_rate ?? 1.0;
                          const commAmount = Math.round((totalPrice * commRate) / 100);
                          await db.logTenantCommission({
                            tenant_id: orderingProduct.tenant.id,
                            tenant_name: orderingProduct.tenant.tenant_name,
                            invoice_reference: `Order #${newOrder.id.slice(0, 8)} (${newOrder.product_name})`,
                            customer_name: orderCustomerName.trim(),
                            sale_amount: totalPrice,
                            commission_rate_applied: commRate,
                            commission_amount: commAmount,
                            status: "Pending",
                            logged_by_staff: "Customer Direct Order"
                          });
                        }

                        setOrderSuccessNotice(newOrder);
                      } catch (err) {
                        console.error("Failed to place order:", err);
                        alert("Failed to submit order. Please try again or reach out on WhatsApp.");
                      } finally {
                        setOrderSubmitting(false);
                      }
                    }}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-950/50 cursor-pointer"
                  >
                    {orderSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Submitting Order...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Confirm & Submit Order</span>
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setOrderingProduct(null)}
                    className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Manager / Master Security: Tenant PIN Management Modal (server-side RPC with re-auth) */}
      {masterEditingPinTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full text-slate-100 shadow-2xl relative">
            <button
              onClick={() => {
                setMasterEditingPinTenant(null);
                setTenantPinFirst("");
                setTenantPinConfirm("");
                setTenantPinModalError("");
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
              <Key className="w-4 h-4" />
              <span>Set Tenant PIN</span>
            </div>

            <h3 className="text-lg font-bold text-white">
              {masterEditingPinTenant.tenant_name}
            </h3>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Set or reset the private Owner Access PIN for this storefront. Existing PINs cannot be viewed.
            </p>

            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3 mb-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  New PIN
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={tenantPinFirst}
                  onChange={(e) => {
                    setTenantPinFirst(e.target.value);
                    setTenantPinModalError("");
                  }}
                  placeholder="Enter new PIN"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-mono font-bold text-center text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-500"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Confirm New PIN
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={tenantPinConfirm}
                  onChange={(e) => {
                    setTenantPinConfirm(e.target.value);
                    setTenantPinModalError("");
                  }}
                  placeholder="Re-enter new PIN"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-slate-900 font-mono font-bold text-center text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-500"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                />
              </div>
              {tenantPinModalError && (
                <p className="text-xs text-red-400 font-mono">{tenantPinModalError}</p>
              )}
              <p className="text-[11px] text-slate-500">
                Tenant code: <span className="font-mono text-slate-300">{masterEditingPinTenant.referral_code}</span>
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!tenantPinFirst.trim() || !tenantPinConfirm.trim()) {
                    setTenantPinModalError("Please enter the new PIN twice.");
                    return;
                  }
                  if (tenantPinFirst.trim() !== tenantPinConfirm.trim()) {
                    setTenantPinModalError("New PIN entries do not match.");
                    return;
                  }
                  const pinToSet = tenantPinFirst.trim();
                  const targetRef = masterEditingPinTenant.referral_code;
                  const targetName = masterEditingPinTenant.tenant_name;
                  setTenantPinFirst("");
                  setTenantPinConfirm("");
                  setTenantPinModalError("");
                  setMasterEditingPinTenant(null);
                  setPendingManagerTenantPinSet({
                    referralCode: targetRef,
                    tenantName: targetName,
                    newPin: pinToSet,
                  });
                }}
                className="flex-1 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => {
                  setMasterEditingPinTenant(null);
                  setTenantPinFirst("");
                  setTenantPinConfirm("");
                  setTenantPinModalError("");
                }}
                className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showChangeMyPinModal && hitechSession && (
        <ChangeMyPinModal
          personCode={hitechSession.code}
          personName={hitechSession.name}
          onClose={() => setShowChangeMyPinModal(false)}
        />
      )}

      {showQuestionLog && hitechSession && (
        <CustomerQuestionLog
          person={hitechSession}
          onBack={() => setShowQuestionLog(false)}
        />
      )}

      {(coopRequestTarget || showCheckMyInvite) && (
        <CoopRequestModal
          product={coopRequestTarget}
          initialMode={coopRequestTarget ? "request" : "check_invite"}
          referralCode={enteredTenant?.referral_code || invoiceTenantCode || ""}
          onClose={() => {
            setCoopRequestTarget(null);
            setShowCheckMyInvite(false);
          }}
          onOpenMyRequest={(prefill) => {
            setCoopRequestTarget(null);
            setShowCheckMyInvite(false);
            setCoopMyRequestPrefill(prefill || "");
            setShowCoopMyRequest(true);
          }}
        />
      )}

      {showCoopMyRequest && (
        <CoopMyRequestModal
          initialRequestNo={coopMyRequestPrefill}
          onClose={() => setShowCoopMyRequest(false)}
        />
      )}

      {showCoopDesk && (
        <CooperativeDesk onClose={() => setShowCoopDesk(false)} />
      )}

      <AdminReAuthDialog
        isOpen={pendingManagerTenantPinSet !== null}
        title={pendingManagerTenantPinSet ? `Set PIN for ${pendingManagerTenantPinSet.tenantName}` : "Confirm Identity"}
        onCancel={() => setPendingManagerTenantPinSet(null)}
        onConfirm={async (adminCode, adminPin) => {
          const payload = pendingManagerTenantPinSet;
          setPendingManagerTenantPinSet(null);
          if (!payload) return;
          const res = await db.hitechAdminSetTenantPin(
            adminCode,
            adminPin,
            payload.referralCode,
            payload.newPin
          );
          setTenantPinNotice({
            ok: Boolean(res.ok),
            message: res.message || (res.ok ? `PIN updated for ${payload.tenantName}.` : "Failed to update tenant PIN."),
          });
        }}
      />
      <ArticleModal
        article={activeArticle}
        relatedArticles={
          activeArticle
            ? EDITORIAL_ARTICLES.filter((a) => a.id !== activeArticle.id)
            : []
        }
        recommendedProducts={
          activeArticle
            ? products.filter((p) => p.cat === activeArticle.relatedCatalogueCategory)
            : []
        }
        onClose={() => setActiveArticle(null)}
        onSelectArticle={(article) => setActiveArticle(article)}
        onSelectProduct={(prod) => {
          handleViewProduct(prod);
          setInStore(true);
          setCurrentRoom("showroom");
        }}
        onExploreCategory={(catId) => {
          if (catId === "solar") {
            setInStore(true);
            setCurrentRoom("solar");
          } else {
            setActiveCategory(catId);
            setInStore(true);
            setCurrentRoom("showroom");
          }
        }}
      />

      <LegalPageModal
        page={activeLegalPage}
        onClose={() => setActiveLegalPage(null)}
        onSelectPage={(page) => setActiveLegalPage(page)}
        storeAddr={STORE.addr}
        storePhone={STORE.phone}
        storeHours={STORE.hours}
        whatsappUrl={`https://wa.me/${db.formatWhatsAppDigits(
          hitechContactWhatsapp || db.HITECH_CONTACT_FALLBACK_WHATSAPP
        )}?text=${encodeURIComponent(
          "Good day HiTech Distributors. I have an enquiry from the Hublet."
        )}`}
      />
    </div>
    </>
  );
}

function SparklesIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275Z" />
      <path d="m5 3 1 2.5L8.5 6 6 7 5 9.5 4 7 1.5 6 4 5Z" />
      <path d="m19 17 1 2.5 2.5.5-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" />
    </svg>
  );
}
