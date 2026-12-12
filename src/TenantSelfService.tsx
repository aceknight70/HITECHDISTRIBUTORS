import React, { useState, useEffect } from "react";
import {
  Store,
  Camera,
  Box,
  DollarSign,
  X,
  Upload,
  Check,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  LogOut,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Info,
  Lock,
  Share2,
  Copy,
  Link,
  ShoppingCart,
  CheckCircle2,
  Truck,
  Key
} from "lucide-react";
import * as db from "./lib/supabase";
import { HubTenant, HubTenantProduct, HubTenantCommission, HubTenantOrder, uploadToSupabaseStorage, DEFAULT_30_SLOT_MOCKUPS } from "./lib/supabase";
import TenantPhotoLightbox from "./components/TenantPhotoLightbox";
import LockoutCountdownBanner, { useLockoutRemainingSeconds } from "./components/LockoutCountdownBanner";

interface TenantSelfServiceProps {
  initialTenant?: HubTenant | null;
  currentSessionTenant?: HubTenant | null;
  adminSession?: db.HiTechSession | null;
  initialTab?: "gallery" | "products" | "orders" | "earnings" | "settings";
  onClose: () => void;
  onTenantUpdated?: (updated: HubTenant) => void;
  onProductUpdated?: (tenantId: string) => void;
  onOpenStorefront?: (tenant: HubTenant) => void;
  onAuthenticated?: (tenant: HubTenant) => void;
  onLogout?: () => void;
}

export default function TenantSelfService({
  initialTenant,
  currentSessionTenant,
  adminSession,
  initialTab,
  onClose,
  onTenantUpdated,
  onProductUpdated,
  onOpenStorefront,
  onAuthenticated,
  onLogout
}: TenantSelfServiceProps) {
  const adminRole = (adminSession?.role || "").toLowerCase();
  const isAdminManaged = Boolean(
    adminSession && (adminRole === "master" || adminRole === "manager") && initialTenant
  );

  // If user is already authenticated in this session for initialTenant (or opened by Master/Manager)
  const isAlreadyAuthenticatedForTarget =
    isAdminManaged ||
    (currentSessionTenant && (!initialTenant || currentSessionTenant.id === initialTenant.id));
  const isCrossTenantMismatch =
    !isAdminManaged &&
    Boolean(currentSessionTenant && initialTenant && currentSessionTenant.id !== initialTenant.id);

  // Authentication & Access Control state - strictly isolated
  const [targetTenant, setTargetTenant] = useState<HubTenant | null>(initialTenant || null);
  const [authenticatedTenant, setAuthenticatedTenant] = useState<HubTenant | null>(
    isAdminManaged
      ? (initialTenant || null)
      : (isAlreadyAuthenticatedForTarget ? currentSessionTenant || null : null)
  );
  const [inputPin, setInputPin] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState(initialTenant ? initialTenant.id : "");
  const [allTenantsList, setAllTenantsList] = useState<HubTenant[]>([]);
  const [loginError, setLoginError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Server-enforced lockout state returned by hitech_tenant_login
  const [isLocked, setIsLocked] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const lockoutRemainingSecs = useLockoutRemainingSeconds(lockedUntil, () => {
    setLockedUntil(null);
    setIsLocked(false);
  });

  // Settings & Profile Edit State (no PIN stored here)
  const [profileForm, setProfileForm] = useState({
    tenant_name: "",
    category: "",
    description: "",
    owner_name: "",
    location: "",
    facebook: "",
    whatsapp: "",
    phone: "",
    email: "",
    pixel_id: ""
  });
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<string | null>(null);

  // Change Tenant PIN State (via hitech_change_tenant_pin)
  const [tenantOldPin, setTenantOldPin] = useState("");
  const [tenantNewPin, setTenantNewPin] = useState("");
  const [tenantConfirmPin, setTenantConfirmPin] = useState("");
  const [changingTenantPin, setChangingTenantPin] = useState(false);
  const [tenantPinFeedback, setTenantPinFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  // Load all registered merchants for dropdown
  useEffect(() => {
    db.fetchHubTenants().then(setAllTenantsList).catch(console.error);
  }, []);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"gallery" | "products" | "orders" | "earnings" | "settings">(
    initialTab || "gallery"
  );

  // Gallery state (30 slots)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [replacingSlotIndex, setReplacingSlotIndex] = useState<number | null>(null);
  const [slotPhotoUrlInput, setSlotPhotoUrlInput] = useState("");
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [gallerySaveNotice, setGallerySaveNotice] = useState<string | null>(null);

  // Products state
  const [products, setProducts] = useState<HubTenantProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [editingProduct, setEditingProduct] = useState<HubTenantProduct | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [productForm, setProductForm] = useState<{
    id?: string;
    product_name: string;
    price: string;
    unit: string;
    description: string;
    category: string;
    photo_url: string;
    photos: string[];
    in_stock: boolean;
  }>({
    product_name: "",
    price: "",
    unit: "piece",
    description: "",
    category: "",
    photo_url: "",
    photos: [],
    in_stock: true
  });
  const [productPhotoUrlDraft, setProductPhotoUrlDraft] = useState("");
  const [isUploadingProductPhotos, setIsUploadingProductPhotos] = useState(false);
  const [productSaveError, setProductSaveError] = useState("");

  // Orders state - strictly isolated to current tenant
  const [orders, setOrders] = useState<HubTenantOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Earnings state
  const [commissions, setCommissions] = useState<HubTenantCommission[]>([]);
  const [loadingCommissions, setLoadingCommissions] = useState(false);

  useEffect(() => {
    if (isAdminManaged && initialTenant) {
      setAuthenticatedTenant(initialTenant);
      setTargetTenant(initialTenant);
      if (initialTab) setActiveTab(initialTab);
    }
  }, [isAdminManaged, initialTenant, initialTab]);

  // Load tenant data and profile settings when authenticated
  useEffect(() => {
    if (authenticatedTenant) {
      loadTenantProducts(authenticatedTenant.id);
      loadTenantOrders(authenticatedTenant.id);
      loadTenantCommissions(authenticatedTenant.id);
      setProfileForm({
        tenant_name: authenticatedTenant.tenant_name || "",
        category: authenticatedTenant.category || "",
        description: authenticatedTenant.description || "",
        owner_name: authenticatedTenant.contact_info?.owner_name || "",
        location: authenticatedTenant.contact_info?.location || "",
        facebook: authenticatedTenant.contact_info?.facebook || "",
        whatsapp: authenticatedTenant.contact_info?.whatsapp || "",
        phone: authenticatedTenant.contact_info?.phone || "",
        email: authenticatedTenant.contact_info?.email || "",
        pixel_id: authenticatedTenant.pixel_id || ""
      });
    }
  }, [authenticatedTenant?.id]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedTenant) return;
    if (!profileForm.tenant_name.trim()) {
      setProfileSaveSuccess(null);
      return;
    }

    const updated: HubTenant = {
      ...authenticatedTenant,
      tenant_name: profileForm.tenant_name.trim(),
      category: profileForm.category.trim() || authenticatedTenant.category,
      description: profileForm.description.trim(),
      contact_info: {
        ...(authenticatedTenant.contact_info || {}),
        owner_name: profileForm.owner_name.trim() || undefined,
        location: profileForm.location.trim() || undefined,
        facebook: profileForm.facebook.trim() || undefined,
        whatsapp: profileForm.whatsapp.trim(),
        phone: profileForm.phone.trim(),
        email: profileForm.email.trim()
      },
      pixel_id: profileForm.pixel_id.trim()
    };

    setAuthenticatedTenant(updated);
    await db.saveHubTenant(updated);
    if (onTenantUpdated) onTenantUpdated(updated);
    setProfileSaveSuccess("Storefront profile settings updated successfully!");
    setTimeout(() => setProfileSaveSuccess(null), 3000);
  };

  const handleChangeTenantPin = async () => {
    if (!authenticatedTenant) return;
    setTenantPinFeedback(null);

    if (!tenantOldPin.trim() || !tenantNewPin.trim() || !tenantConfirmPin.trim()) {
      setTenantPinFeedback({ ok: false, message: "Please enter your current PIN and enter the new PIN twice." });
      return;
    }
    if (tenantNewPin.trim() !== tenantConfirmPin.trim()) {
      setTenantPinFeedback({ ok: false, message: "New PIN entries do not match." });
      return;
    }

    const oldVal = tenantOldPin.trim();
    const newVal = tenantNewPin.trim();
    setTenantOldPin("");
    setTenantNewPin("");
    setTenantConfirmPin("");
    setChangingTenantPin(true);

    try {
      const res = await db.hitechChangeTenantPin(authenticatedTenant.referral_code, oldVal, newVal);
      setTenantPinFeedback({
        ok: Boolean(res.ok),
        message: res.message || (res.ok ? "PIN updated successfully." : "Unable to update PIN."),
      });
    } finally {
      setChangingTenantPin(false);
    }
  };

  const loadTenantProducts = async (tenantId: string) => {
    setLoadingProducts(true);
    try {
      const prods = await db.fetchTenantProducts(tenantId);
      setProducts(prods);
    } catch (e) {
      console.error("Error loading tenant products:", e);
    } finally {
      setLoadingProducts(false);
    }
  };

  const loadTenantOrders = async (tenantId: string) => {
    setLoadingOrders(true);
    try {
      const ords = await db.fetchTenantOrders(tenantId);
      // Strictly filter to authenticated tenant's ID
      setOrders(ords.filter(o => o.tenant_id === tenantId));
    } catch (e) {
      console.error("Error loading tenant orders:", e);
    } finally {
      setLoadingOrders(false);
    }
  };

  const loadTenantCommissions = async (tenantId: string) => {
    setLoadingCommissions(true);
    try {
      const comms = await db.fetchTenantCommissions(tenantId);
      setCommissions(comms);
    } catch (e) {
      console.error("Error loading tenant commissions:", e);
    } finally {
      setLoadingCommissions(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (lockoutRemainingSecs > 0) {
      return;
    }

    const chosenTenant = targetTenant || allTenantsList.find(t => t.id === selectedTenantId);
    if (!chosenTenant || !chosenTenant.referral_code) {
      setLoginError("Please select your storefront.");
      return;
    }

    const pin = inputPin.trim();
    if (!pin) {
      setLoginError("Please enter your secret PIN.");
      return;
    }

    setIsVerifying(true);
    setLoginError("");
    setInputPin("");

    try {
      const res = await db.hitechTenantLogin(chosenTenant.referral_code, pin);

      if (res.ok) {
        const latestTenants = await db.fetchHubTenants();
        setAllTenantsList(latestTenants);
        const matched =
          latestTenants.find(t => t.id === res.tenant_id) ||
          latestTenants.find(t => t.referral_code?.toUpperCase() === chosenTenant.referral_code.toUpperCase()) ||
          chosenTenant;

        setIsLocked(false);
        setLockedUntil(null);
        setAuthenticatedTenant(matched);
        if (onAuthenticated) onAuthenticated(matched);
        setLoginError("");
      } else {
        setLoginError(db.formatConnectionErrorMessage(res.message, "Invalid credentials. Access denied."));
        if (res.locked) {
          setIsLocked(true);
          setLockedUntil(res.locked_until || null);
        } else {
          setIsLocked(false);
          setLockedUntil(null);
        }
      }
    } catch (err: any) {
      setLoginError(db.formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."));
    } finally {
      setIsVerifying(false);
    }
  };

  // Save photo to a specific slot index immediately
  const handleSaveSlotPhotoByIndex = async (slotIndex: number, newUrl: string) => {
    if (!authenticatedTenant || slotIndex < 0 || slotIndex >= 30) return;

    const currentPhotos = [...authenticatedTenant.photos];
    currentPhotos[slotIndex] = newUrl.trim();

    const updatedTenant: HubTenant = {
      ...authenticatedTenant,
      photos: currentPhotos
    };

    // Update state immediately so UI updates without delay
    setAuthenticatedTenant(updatedTenant);
    await db.saveHubTenant(updatedTenant);
    if (onTenantUpdated) onTenantUpdated(updatedTenant);

    setGallerySaveNotice(`Slot ${slotIndex + 1} updated with your photo!`);
    setTimeout(() => setGallerySaveNotice(null), 3000);
  };

  const handleDirectSlotUpload = async (slotIndex: number, file: File) => {
    if (!authenticatedTenant) return;
    setIsUploadingPhoto(true);

    // Instant optimistic preview with local object URL
    const localUrl = URL.createObjectURL(file);
    const optimisticPhotos = [...authenticatedTenant.photos];
    optimisticPhotos[slotIndex] = localUrl;
    const optimisticTenant: HubTenant = {
      ...authenticatedTenant,
      photos: optimisticPhotos
    };
    setAuthenticatedTenant(optimisticTenant);
    if (onTenantUpdated) onTenantUpdated(optimisticTenant);

    try {
      const publicUrl = await uploadToSupabaseStorage(file);
      await handleSaveSlotPhotoByIndex(slotIndex, publicUrl);
    } catch (err: any) {
      console.error("Upload error:", err);
      alert("Failed to upload image. Please try again.");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  // Replace individual photo slot (1-30) modal flow
  const handleSaveSlotPhoto = async (newUrl: string) => {
    if (replacingSlotIndex === null) return;
    await handleSaveSlotPhotoByIndex(replacingSlotIndex, newUrl);
    setReplacingSlotIndex(null);
    setSlotPhotoUrlInput("");
  };

  const handleResetSlotToDefault = async (slotIndex: number) => {
    if (!authenticatedTenant) return;
    const isCustomOnly = db.isCustomGalleryOnlyTenant(authenticatedTenant);
    const defaultVal = isCustomOnly ? "" : (DEFAULT_30_SLOT_MOCKUPS[slotIndex] || DEFAULT_30_SLOT_MOCKUPS[0]);
    const currentPhotos = [...authenticatedTenant.photos];
    currentPhotos[slotIndex] = defaultVal;

    const updatedTenant: HubTenant = {
      ...authenticatedTenant,
      photos: currentPhotos
    };

    setAuthenticatedTenant(updatedTenant);
    await db.saveHubTenant(updatedTenant);
    if (onTenantUpdated) onTenantUpdated(updatedTenant);

    setGallerySaveNotice(isCustomOnly ? `Slot ${slotIndex + 1} cleared.` : `Slot ${slotIndex + 1} reset to default mockup.`);
    setTimeout(() => setGallerySaveNotice(null), 3000);
    setReplacingSlotIndex(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || replacingSlotIndex === null || !authenticatedTenant) return;

    setIsUploadingPhoto(true);
    // Instant optimistic preview
    const localUrl = URL.createObjectURL(file);
    const optimisticPhotos = [...authenticatedTenant.photos];
    optimisticPhotos[replacingSlotIndex] = localUrl;
    const optimisticTenant: HubTenant = {
      ...authenticatedTenant,
      photos: optimisticPhotos
    };
    setAuthenticatedTenant(optimisticTenant);
    if (onTenantUpdated) onTenantUpdated(optimisticTenant);

    try {
      const publicUrl = await uploadToSupabaseStorage(file);
      await handleSaveSlotPhoto(publicUrl);
    } catch (err: any) {
      setGallerySaveNotice("Failed to upload image. Please paste an image URL instead.");
      console.error(err);
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleUploadMultipleProductFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingProductPhotos(true);
    setProductSaveError("");
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const url = await uploadToSupabaseStorage(files[i]);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        setProductForm(prev => {
          const nextPhotos = [...prev.photos];
          uploadedUrls.forEach(u => {
            if (!nextPhotos.includes(u)) nextPhotos.push(u);
          });
          return {
            ...prev,
            photos: nextPhotos,
            photo_url: nextPhotos[0] || ""
          };
        });
      }
    } catch (err) {
      setProductSaveError("Could not upload one or more photos. Please try again.");
    } finally {
      setIsUploadingProductPhotos(false);
    }
  };

  const handleAddProductPhotoUrl = () => {
    const url = productPhotoUrlDraft.trim();
    if (!url) return;
    setProductForm(prev => {
      const nextPhotos = prev.photos.includes(url) ? prev.photos : [...prev.photos, url];
      return {
        ...prev,
        photos: nextPhotos,
        photo_url: nextPhotos[0] || ""
      };
    });
    setProductPhotoUrlDraft("");
  };

  // Product CRUD
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticatedTenant) return;
    if (!productForm.product_name.trim()) {
      setProductSaveError("Product name is required.");
      return;
    }

    const noPriceMode = db.isNoPriceTenant(authenticatedTenant);
    const customOnly = db.isCustomGalleryOnlyTenant(authenticatedTenant);
    const combinedPhotos = [...productForm.photos];
    if (productForm.photo_url.trim() && !combinedPhotos.includes(productForm.photo_url.trim())) {
      combinedPhotos.unshift(productForm.photo_url.trim());
    }
    const cleanPhotos = combinedPhotos.filter(Boolean);
    const primaryPhoto = cleanPhotos[0] || (customOnly ? "" : DEFAULT_30_SLOT_MOCKUPS[0]);

    const priceNum = noPriceMode
      ? null
      : (productForm.price.trim() !== "" ? parseFloat(productForm.price) : null);
    const newId =
      productForm.id ||
      (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `prod-${Date.now()}-${Math.random().toString(36).substring(6)}`);

    const newOrUpdated: HubTenantProduct = {
      id: newId,
      tenant_id: authenticatedTenant.id,
      product_name: productForm.product_name.trim(),
      price: priceNum,
      unit: productForm.unit || "piece",
      description: productForm.description.trim(),
      category: productForm.category.trim() || authenticatedTenant.category,
      photo_url: primaryPhoto,
      photos: cleanPhotos,
      in_stock: productForm.in_stock,
      date_added: editingProduct?.date_added || new Date().toISOString()
    };

    await db.saveTenantProduct(newOrUpdated);
    await loadTenantProducts(authenticatedTenant.id);
    if (onProductUpdated) onProductUpdated(authenticatedTenant.id);

    setIsAddingProduct(false);
    setEditingProduct(null);
    setProductPhotoUrlDraft("");
    setProductForm({
      product_name: "",
      price: "",
      unit: "piece",
      description: "",
      category: "",
      photo_url: "",
      photos: [],
      in_stock: true
    });
    setProductSaveError("");
  };

  const handleToggleProductStock = async (product: HubTenantProduct) => {
    const updated = { ...product, in_stock: !product.in_stock };
    await db.saveTenantProduct(updated);
    setProducts(prev => prev.map(p => p.id === product.id ? updated : p));
    if (authenticatedTenant && onProductUpdated) onProductUpdated(authenticatedTenant.id);
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`Are you sure you want to delete "${productName}" from your storefront catalogue?`)) {
      return;
    }
    await db.deleteTenantProduct(productId, authenticatedTenant?.id);
    if (authenticatedTenant) {
      await loadTenantProducts(authenticatedTenant.id);
      if (onProductUpdated) onProductUpdated(authenticatedTenant.id);
    }
  };

  // Earnings calculations
  const totalEarned = commissions.reduce((sum, c) => sum + (c.status !== "Reversed" ? Number(c.commission_amount) : 0), 0);
  const totalPaid = commissions.reduce((sum, c) => sum + (c.status === "Paid" ? Number(c.commission_amount) : 0), 0);
  const totalPending = commissions.reduce((sum, c) => sum + (c.status === "Pending" ? Number(c.commission_amount) : 0), 0);
  const totalReversed = commissions.reduce((sum, c) => sum + (c.status === "Reversed" ? Number(c.commission_amount) : 0), 0);

  // Cross-Tenant Access Boundary Barrier
  if (isCrossTenantMismatch && initialTenant && currentSessionTenant) {
    return (
      <div 
        className="fixed inset-0 z-[2500] bg-black/85 backdrop-blur-md overflow-y-auto flex items-center justify-center p-4 touch-auto"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="bg-slate-900 border-2 border-red-500/60 rounded-2xl max-w-md w-full p-6 shadow-2xl relative my-auto touch-auto select-text">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center border-2 border-red-400 shadow-md">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black text-white uppercase tracking-wider">Access Restricted</h3>
              <p className="text-[11px] text-red-400 font-mono">Storefront Permission Boundary</p>
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-xl border border-red-900/60 mb-5 text-slate-200">
            <p className="text-xs leading-relaxed text-slate-300">
              You are currently authenticated as <strong className="text-emerald-400">{currentSessionTenant.tenant_name}</strong>.
            </p>
            <p className="text-xs leading-relaxed text-slate-400 mt-2">
              For security and tenant data isolation, you cannot edit or manage <strong className="text-white">{initialTenant.tenant_name}</strong>'s storefront while logged in as another merchant.
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => {
                setTargetTenant(currentSessionTenant);
                setAuthenticatedTenant(currentSessionTenant);
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Store className="w-4 h-4" />
              <span>Go To My Storefront Workspace ({currentSessionTenant.tenant_name.split(' ')[0]})</span>
            </button>
            <button
              onClick={() => {
                if (onLogout) onLogout();
                setAuthenticatedTenant(null);
                setInputPin("");
                setTargetTenant(initialTenant);
              }}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-red-500 hover:text-red-400 font-bold uppercase tracking-wider text-xs rounded-xl border border-red-900/60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              style={{ color: "#ef4444" }}
            >
              <LogOut className="w-4 h-4 text-red-500" />
              <span>Log Out / Change Tenant Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Login Modal if not authenticated
  if (!authenticatedTenant) {
    return (
      <div 
        className="fixed inset-0 z-[2500] bg-black/85 backdrop-blur-md overflow-y-auto flex items-center justify-center p-4 touch-auto"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="bg-slate-900 border-2 border-emerald-500/60 rounded-2xl max-w-md w-full p-6 shadow-2xl relative my-auto touch-auto select-text">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center border-2 border-emerald-400 shadow-md">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-black text-white uppercase tracking-wider">
                {targetTenant ? "Storefront Owner Login" : "Tenant Owner Access"}
              </h3>
              <p className="text-[11px] text-emerald-400 font-mono">
                {targetTenant ? targetTenant.tenant_name : "Private Tenant Workspace"}
              </p>
            </div>
          </div>

          {targetTenant ? (
            /* Targeted Login for a Specific Merchant */
            <div className="bg-slate-950 p-4 rounded-xl border border-emerald-900/60 mb-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Target Storefront:</span>
                <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                  {targetTenant.category}
                </span>
              </div>
              <h4 className="text-sm font-black text-white uppercase">{targetTenant.tenant_name}</h4>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Referral Code: <span className="text-slate-300 font-bold">{targetTenant.referral_code}</span>
              </p>
              <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                <span>Direct PIN Access — No password required. Enter your secret 4-digit PIN.</span>
              </div>
            </div>
          ) : (
            /* General Login from Main App */
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 mb-5 text-slate-200">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Direct Tenant Owner PIN Authentication</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Direct PIN Access — No password required. Only verified storefront owners can access and edit listings. Enter your private 4-digit PIN to unlock your workspace.
              </p>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {!targetTenant && (
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300 block mb-1.5">
                  Select Your Registered Storefront *
                </label>
                <select
                  value={selectedTenantId}
                  onChange={e => {
                    setSelectedTenantId(e.target.value);
                    setLoginError("");
                    setIsLocked(false);
                    setLockedUntil(null);
                  }}
                  disabled={lockoutRemainingSecs > 0}
                  className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs font-mono text-slate-900 outline-none cursor-pointer disabled:opacity-50 shadow-sm"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                >
                  <option value="">-- Select Your Storefront --</option>
                  {allTenantsList.filter(t => t.status === 'active' || t.status === 'trial').map(t => (
                    <option key={t.id} value={t.id}>
                      {t.tenant_name} ({t.referral_code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-300">
                  Secret PIN *
                </label>
                <span className="text-[10px] font-semibold text-emerald-400 font-mono">No Password Required</span>
              </div>

              <input
                type="password"
                autoComplete="current-password"
                value={inputPin}
                onChange={e => {
                  setInputPin(e.target.value);
                  setLoginError("");
                }}
                disabled={lockoutRemainingSecs > 0}
                placeholder="Enter your PIN"
                className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-xl px-3.5 py-3 text-sm font-mono text-slate-900 font-bold tracking-widest outline-none placeholder:text-slate-500 placeholder:tracking-normal disabled:opacity-50 shadow-sm"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                autoFocus
              />

              <p className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                Direct PIN access: Enter your secret numerical PIN. Public referral codes cannot unlock edit mode.
              </p>
            </div>

            {isLocked || lockedUntil ? (
              <LockoutCountdownBanner
                lockedUntil={lockedUntil}
                message={loginError}
                onExpired={() => {
                  setLockedUntil(null);
                  setIsLocked(false);
                }}
              />
            ) : loginError ? (
              <div className="p-3 bg-red-950/90 border border-red-800 text-red-300 rounded-xl text-xs font-mono flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span className="leading-snug">{loginError}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isVerifying || lockoutRemainingSecs > 0}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying PIN...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>{lockoutRemainingSecs > 0 ? "Locked (Wait Countdown)" : "Unlock Workspace (No Password Needed)"}</span>
                </>
              )}
            </button>

            {targetTenant && (
              <button
                type="button"
                onClick={() => {
                  setTargetTenant(null);
                  setSelectedTenantId("");
                  setInputPin("");
                  setLoginError("");
                }}
                className="text-[11px] text-slate-400 hover:text-emerald-400 text-center transition-colors cursor-pointer pt-1"
              >
                Not this storefront? Switch to different merchant →
              </button>
            )}
          </form>

          <div className="mt-4 pt-4 border-t border-slate-800 text-center">
            <span className="text-[10px] text-slate-500 font-mono">
              HiTech Hublet Secure Access Control • Isolated Tenant Workspaces
            </span>
          </div>
        </div>
      </div>
    );
  }

  const customGalleryOnly = db.isCustomGalleryOnlyTenant(authenticatedTenant);
  const noPriceMode = db.isNoPriceTenant(authenticatedTenant);
  const uploadedGalleryCount = authenticatedTenant.photos.filter((p, i) =>
    customGalleryOnly
      ? Boolean(p && p.trim() !== "" && !DEFAULT_30_SLOT_MOCKUPS.includes(p))
      : p !== DEFAULT_30_SLOT_MOCKUPS[i]
  ).length;

  // Render Full Dashboard once authenticated
  return (
    <div className="fixed inset-0 z-[2400] w-full h-[100dvh] max-h-[100dvh] overflow-y-auto bg-slate-950 text-slate-100 flex flex-col font-sans select-text">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 shadow-xl flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-emerald-500 bg-slate-950 flex-shrink-0 flex items-center justify-center">
            {authenticatedTenant.photos && authenticatedTenant.photos[0] ? (
              <img src={authenticatedTenant.photos[0]} alt="" className="w-full h-full object-contain" />
            ) : (
              <Store className="w-5 h-5 text-emerald-400" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-white uppercase truncate">
                {authenticatedTenant.tenant_name}
              </h2>
              <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider hidden sm:inline-block">
                {isAdminManaged ? `Admin Mode (${adminSession?.role})` : "Merchant Owner"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-mono text-white flex-wrap">
              <span>Code: <strong className="text-white font-bold">{authenticatedTenant.referral_code}</strong></span>
              <span className="text-slate-500">•</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                {isAdminManaged ? `🛠 Managing as ${adminSession?.name}` : "🔒 Verified Owner"}
              </span>
              {!noPriceMode && (
                <>
                  <span className="text-slate-500">•</span>
                  <span>Comm: <strong className="text-white">{authenticatedTenant.commission_rate ?? 1.0}%</strong></span>
                </>
              )}
              {authenticatedTenant.pixel_id && (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="text-blue-300 font-bold">Pixel Active</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Copy My Link Header Button */}
          <button
            onClick={() => {
              const link = `${window.location.origin}/?tenant=${authenticatedTenant.referral_code}`;
              navigator.clipboard.writeText(link);
              setCopiedShareLink(true);
              setTimeout(() => setCopiedShareLink(false), 2500);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-400 border border-emerald-900/60 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            title="Copy your direct tenant link (?tenant=CODE)"
          >
            {copiedShareLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedShareLink ? "Link Copied!" : "Copy My Link"}</span>
          </button>

          {onOpenStorefront && (
            <button
              onClick={() => onOpenStorefront(authenticatedTenant)}
              className="px-3 py-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-400 border border-emerald-800/80 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Preview how customers see this storefront"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Live</span> Storefront
            </button>
          )}
          <button
            onClick={() => {
              if (isAdminManaged) {
                onClose();
                return;
              }
              setAuthenticatedTenant(null);
              setInputPin("");
              if (onLogout) onLogout();
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-red-500 hover:text-red-400 border border-red-900/60 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
            style={{ color: "#ef4444" }}
            title={isAdminManaged ? "Return to Admin Hub" : "Log out of tenant workspace"}
          >
            {isAdminManaged ? <X className="w-3.5 h-3.5 text-red-500" /> : <LogOut className="w-3.5 h-3.5 text-red-500" />}
            <span className="hidden sm:inline font-bold">{isAdminManaged ? "Close" : "Log Out"}</span>
          </button>
        </div>
      </header>

      {/* Navigation Tabs - Smooth Horizontal Touch Scroll */}
      <div className="bg-slate-900 border-b border-slate-800 px-4">
        <div 
          className="max-w-5xl mx-auto flex gap-4 overflow-x-auto scrollbar-none touch-auto"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <button
            onClick={() => setActiveTab("gallery")}
            className={`py-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 ${
              activeTab === "gallery"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>My Gallery (30 Photo Slots)</span>
          </button>

          <button
            onClick={() => setActiveTab("products")}
            className={`py-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 ${
              activeTab === "products"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Box className="w-4 h-4" />
            <span>My Products ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`py-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 ${
              activeTab === "orders"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>My Orders ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("earnings")}
            className={`py-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 ${
              activeTab === "earnings"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>My Earnings</span>
          </button>

          <button
            onClick={() => setActiveTab("settings")}
            className={`py-3 px-2 text-xs font-bold uppercase tracking-wider border-b-2 flex items-center gap-2 transition-all cursor-pointer flex-shrink-0 ${
              activeTab === "settings"
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Storefront & PIN Settings</span>
          </button>
        </div>
      </div>

      {/* Persistent Shareable Storefront Link Bar - Direct ?tenant=CODE Access */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-950 p-3.5 rounded-xl border border-emerald-900/70 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-950 border border-emerald-800/80 flex items-center justify-center flex-shrink-0 text-emerald-400">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">Your Shareable Tenant Link</span>
                <span className="text-[9px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 hidden sm:inline">?tenant={authenticatedTenant.referral_code}</span>
              </div>
              <p className="text-xs font-mono text-slate-300 truncate mt-0.5 select-all">
                {window.location.origin}/?tenant={authenticatedTenant.referral_code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => {
                const link = `${window.location.origin}/?tenant=${authenticatedTenant.referral_code}`;
                navigator.clipboard.writeText(link);
                setCopiedShareLink(true);
                setTimeout(() => setCopiedShareLink(false), 2500);
              }}
              className="flex-1 sm:flex-initial py-2 px-3.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Copy your direct tenant link to clipboard"
            >
              {copiedShareLink ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedShareLink ? "Link Copied! ✓" : "Copy My Link"}</span>
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Welcome to ${authenticatedTenant.tenant_name} at HiTech Distributors! Browse my exclusive tech products & deals directly here: ${window.location.origin}/?tenant=${authenticatedTenant.referral_code}`)}`}
              target="_blank"
              rel="noreferrer"
              className="py-2 px-3.5 bg-[#25D366] hover:bg-[#20ba59] text-white rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              title="Post direct link to WhatsApp"
            >
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-5xl w-full mx-auto px-4 py-6 flex-grow flex flex-col gap-6 pb-24">
        {gallerySaveNotice && (
          <div className="p-3 bg-emerald-950 border border-emerald-600 text-emerald-300 rounded-xl text-xs font-mono flex items-center justify-between shadow-lg">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>{gallerySaveNotice}</span>
            </span>
            <button onClick={() => setGallerySaveNotice(null)} className="text-slate-400 hover:text-white">✕</button>
          </div>
        )}

        {/* ---------------- TAB 1: MY GALLERY (30 PHOTO SLOTS) ---------------- */}
        {activeTab === "gallery" && (
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Camera className="w-5 h-5 text-white" />
                  <span className="text-white">
                    {customGalleryOnly ? "Storefront Photo Gallery (30 Upload Slots)" : "30-Slot Storefront Photo Showcase"}
                  </span>
                </h3>
                <p className="text-xs text-white/90 mt-1 leading-relaxed">
                  {customGalleryOnly
                    ? "Upload real photos for this storefront. Visitors only see photos you have uploaded — empty slots stay hidden on the live shop."
                    : "Every rented space starts complete with all 30 slots pre-filled with high-grade mockups. Tap any individual slot to replace it with your own real product or brand photo. Unreplaced slots continue to show their default mockup so your storefront always looks full and professional."}
                </p>
              </div>
              <div className="bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-700 flex items-center gap-3 flex-shrink-0 shadow-sm">
                <span className="text-[10px] uppercase font-bold text-white">
                  {customGalleryOnly ? "Uploaded Photos" : "Customized Slots"}
                </span>
                <span className="text-sm font-mono font-bold text-white">
                  {uploadedGalleryCount} / 30
                </span>
              </div>
            </div>

            {/* 30 Slots Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
              {authenticatedTenant.photos.map((photoUrl, idx) => {
                const isEmptySlot = !photoUrl || photoUrl.trim() === "";
                const isDefault = !customGalleryOnly && photoUrl === DEFAULT_30_SLOT_MOCKUPS[idx];
                const isSlotBeingReplaced = replacingSlotIndex === idx;

                return (
                  <div
                    key={idx}
                    className={`bg-slate-900 border rounded-xl overflow-hidden flex flex-col transition-all shadow-md ${
                      isSlotBeingReplaced
                        ? "border-emerald-500 ring-2 ring-emerald-500/30 shadow-xl"
                        : "border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {/* Header with Slot Number & Status Badge */}
                    <div className="px-2.5 py-1.5 bg-slate-950/80 border-b border-slate-800/80 flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold text-white">
                        Slot #{idx + 1} {idx === 0 && "(Cover)"}
                      </span>
                      <span
                        className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isEmptySlot
                            ? "bg-slate-800 text-slate-400"
                            : isDefault
                            ? "bg-slate-800 text-slate-400"
                            : "bg-emerald-950 text-emerald-400 border border-emerald-800/60"
                        }`}
                      >
                        {isEmptySlot ? "Empty" : isDefault ? "Mockup" : "Uploaded"}
                      </span>
                    </div>

                    {/* Image Preview - Tapping opens full-screen lightbox at full size */}
                    <div
                      onClick={() => setLightboxIndex(idx)}
                      className="relative aspect-square bg-slate-950 overflow-hidden group cursor-pointer flex items-center justify-center p-1"
                      title="Tap to review photo at full size"
                    >
                      {!isEmptySlot ? (
                        <img
                          src={photoUrl}
                          alt={`Slot ${idx + 1}`}
                          className={`w-full h-full ${customGalleryOnly ? "object-contain" : "object-cover"} group-hover:scale-105 transition-transform duration-300`}
                          onError={e => {
                            if (!customGalleryOnly) {
                              (e.target as HTMLImageElement).src = DEFAULT_30_SLOT_MOCKUPS[idx] || DEFAULT_30_SLOT_MOCKUPS[0];
                            }
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center gap-1 text-slate-500 text-center px-2">
                          <Camera className="w-6 h-6 text-slate-600" />
                          <span className="text-[10px] font-mono">No photo yet</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 gap-1">
                        <span className="px-2.5 py-1 bg-slate-900/95 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider border border-white/20 shadow-md">
                          🔍 Review Full Size
                        </span>
                        <span className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[9px] font-bold uppercase tracking-wider shadow">
                          Tap to Enlarge / Swap
                        </span>
                      </div>
                    </div>

                    {/* Actions - Prominent direct 'Upload/Replace Photo' button opening phone photo picker */}
                    <div className="p-2 bg-slate-950/90 border-t border-slate-800 flex flex-col gap-1.5">
                      <label className="w-full py-2 px-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow-md active:scale-95">
                        <Upload className="w-4 h-4" />
                        <span>{isEmptySlot ? "Upload Photo" : "Replace Photo"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (file) handleDirectSlotUpload(idx, file);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      <div className="flex gap-1 justify-between">
                        <button
                          onClick={() => setLightboxIndex(idx)}
                          className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[9px] font-bold uppercase tracking-wider transition-colors"
                        >
                          Enlarge
                        </button>
                        <button
                          onClick={() => {
                            setReplacingSlotIndex(idx);
                            setSlotPhotoUrlInput(photoUrl || "");
                          }}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[9px] font-bold uppercase transition-colors"
                          title="Paste image URL"
                        >
                          URL
                        </button>
                        {!isEmptySlot && !isDefault && (
                          <button
                            onClick={() => handleResetSlotToDefault(idx)}
                            className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded text-[9px] transition-colors"
                            title={customGalleryOnly ? "Clear slot" : "Reset to default mockup"}
                          >
                            {customGalleryOnly ? "Clear" : "Reset"}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Full-Screen Lightbox with Replace Action directly from large view */}
            <TenantPhotoLightbox
              photos={authenticatedTenant.photos}
              initialIndex={lightboxIndex ?? 0}
              isOpen={lightboxIndex !== null}
              onClose={() => setLightboxIndex(null)}
              isEditable={true}
              useMockupFallback={!customGalleryOnly}
              tenantName={authenticatedTenant.tenant_name}
              onReplacePhoto={async (slotIdx, newUrl) => {
                await handleSaveSlotPhotoByIndex(slotIdx, newUrl);
              }}
              onResetToMockup={async (slotIdx) => {
                await handleResetSlotToDefault(slotIdx);
              }}
            />

            {/* Replace Photo Modal */}
            {replacingSlotIndex !== null && (
              <div className="fixed inset-0 z-[2600] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border-2 border-emerald-500 rounded-2xl max-w-lg w-full p-5 shadow-2xl flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
                      <Camera className="w-4 h-4 text-emerald-400" />
                      <span>Update Photo Slot #{replacingSlotIndex + 1} {replacingSlotIndex === 0 && "(Cover / Main Avatar)"}</span>
                    </h4>
                    <button
                      onClick={() => setReplacingSlotIndex(null)}
                      className="text-slate-400 hover:text-white p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <div className="w-32 h-32 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {(slotPhotoUrlInput || (!customGalleryOnly && DEFAULT_30_SLOT_MOCKUPS[replacingSlotIndex])) ? (
                        <img
                          src={slotPhotoUrlInput || DEFAULT_30_SLOT_MOCKUPS[replacingSlotIndex]}
                          alt="Preview"
                          className="w-full h-full object-contain"
                          onError={e => {
                            if (!customGalleryOnly) {
                              (e.target as HTMLImageElement).src = DEFAULT_30_SLOT_MOCKUPS[replacingSlotIndex];
                            }
                          }}
                        />
                      ) : (
                        <Camera className="w-8 h-8 text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-2 w-full">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        Option 1: Upload from Phone / Device
                      </label>
                      <label className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors">
                        <Upload className="w-4 h-4" />
                        <span>{isUploadingPhoto ? "Uploading..." : "Choose Image File"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileUpload}
                          disabled={isUploadingPhoto}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 border-t border-slate-800 pt-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      Option 2: Or Paste Photo URL
                    </label>
                    <input
                      type="url"
                      value={slotPhotoUrlInput}
                      onChange={e => setSlotPhotoUrlInput(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div className="flex gap-2 justify-end pt-2 border-t border-slate-800">
                    <button
                      onClick={() => handleResetSlotToDefault(replacingSlotIndex)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold uppercase tracking-wider"
                    >
                      {customGalleryOnly ? "Clear Slot" : "Use Mockup"}
                    </button>
                    <button
                      onClick={() => setReplacingSlotIndex(null)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold uppercase tracking-wider"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveSlotPhoto(slotPhotoUrlInput)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider"
                    >
                      Save Slot Photo
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---------------- TAB 2: MY PRODUCTS ---------------- */}
        {activeTab === "products" && (
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Box className="w-5 h-5 text-emerald-400" />
                  <span>{isAdminManaged ? "Tenant Product Listings & Photos" : "My Product Listings"}</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Manage products and upload multiple photos per item. Only items with <strong>In Stock = ON</strong> are visible to public customers.
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setProductPhotoUrlDraft("");
                  setProductForm({
                    product_name: "",
                    price: "",
                    unit: "piece",
                    description: "",
                    category: noPriceMode ? "Printers" : authenticatedTenant.category,
                    photo_url: "",
                    photos: [],
                    in_stock: true
                  });
                  setIsAddingProduct(true);
                }}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>

            {/* Product Add / Edit Modal */}
            {isAddingProduct && (
              <div className="bg-slate-900 border-2 border-emerald-500/80 rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                  <h4 className="text-xs font-black uppercase text-white flex items-center gap-2">
                    <Box className="w-4 h-4 text-emerald-400" />
                    <span>{editingProduct ? `Edit Product: ${editingProduct.product_name}` : "Add New Storefront Product"}</span>
                  </h4>
                  <button
                    onClick={() => {
                      setIsAddingProduct(false);
                      setEditingProduct(null);
                    }}
                    className="text-slate-400 hover:text-white p-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={productForm.product_name}
                      onChange={e => setProductForm({ ...productForm, product_name: e.target.value })}
                      placeholder="e.g. HP Smart Tank Ink-Tank Printer"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  {noPriceMode ? (
                    <div className="sm:col-span-2 p-3 bg-emerald-950/50 border border-emerald-800/70 rounded-xl text-xs text-emerald-200">
                      <strong>No-Price Mode Active:</strong> Prices are hidden for this shop. Customers tap <strong>Ask for price</strong> to message HiTech on WhatsApp with the product title and referral code <strong>{authenticatedTenant.referral_code}</strong>.
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1">
                          Price (₦) — Leave blank for "Price on request"
                        </label>
                        <input
                          type="number"
                          value={productForm.price}
                          onChange={e => setProductForm({ ...productForm, price: e.target.value })}
                          placeholder="e.g. 4500 (blank = Price on request)"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                          style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1">
                          Unit of Measure * (Sold By)
                        </label>
                        <select
                          value={productForm.unit || "piece"}
                          onChange={e => setProductForm({ ...productForm, unit: e.target.value })}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm cursor-pointer"
                          style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        >
                          <option value="piece">piece</option>
                          <option value="cup">cup</option>
                          <option value="kg">kg</option>
                          <option value="bundle">bundle</option>
                          <option value="pack">pack</option>
                          <option value="litre">litre</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1">
                      Category
                    </label>
                    <input
                      type="text"
                      value={productForm.category}
                      onChange={e => setProductForm({ ...productForm, category: e.target.value })}
                      placeholder="e.g. Printers, Laptops, Accessories, Solar & Power"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  {/* Multi-Photo Product Uploader */}
                  <div className="sm:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block">
                          Product Photos ({productForm.photos.length} uploaded — Uncropped)
                        </label>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          Upload one or several photos for this product. The first photo is shown as the main cover.
                        </p>
                      </div>
                      <label className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow">
                        {isUploadingProductPhotos ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        <span>{isUploadingProductPhotos ? "Uploading..." : "Upload Photos"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          disabled={isUploadingProductPhotos}
                          onChange={async e => {
                            await handleUploadMultipleProductFiles(e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>

                    {/* Add by URL */}
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={productPhotoUrlDraft}
                        onChange={e => setProductPhotoUrlDraft(e.target.value)}
                        placeholder="Or paste an image URL (https://...) and click Add URL"
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      />
                      <button
                        type="button"
                        onClick={handleAddProductPhotoUrl}
                        disabled={!productPhotoUrlDraft.trim()}
                        className="px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
                      >
                        + Add URL
                      </button>
                    </div>

                    {/* Uploaded Product Photos Grid (Uncropped object-contain) */}
                    {productForm.photos.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                        {productForm.photos.map((imgUrl, photoIdx) => (
                          <div key={`${imgUrl}-${photoIdx}`} className="bg-slate-900 border border-slate-700 rounded-lg overflow-hidden flex flex-col">
                            <div className="aspect-[4/3] bg-slate-950 flex items-center justify-center p-1 relative">
                              <img src={imgUrl} alt={`Product photo ${photoIdx + 1}`} className="w-full h-full object-contain" />
                              {photoIdx === 0 && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[8px] font-bold uppercase">
                                  Cover
                                </span>
                              )}
                            </div>
                            <div className="p-1.5 flex items-center justify-between gap-1 bg-slate-950 border-t border-slate-800">
                              {photoIdx > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setProductForm(prev => {
                                      const next = [...prev.photos];
                                      const [picked] = next.splice(photoIdx, 1);
                                      next.unshift(picked);
                                      return { ...prev, photos: next, photo_url: next[0] || "" };
                                    });
                                  }}
                                  className="px-1.5 py-0.5 bg-slate-800 hover:bg-emerald-700 text-slate-200 rounded text-[9px] font-bold uppercase cursor-pointer"
                                >
                                  Set Cover
                                </button>
                              ) : (
                                <span className="text-[9px] text-emerald-400 font-mono px-1">Main</span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setProductForm(prev => {
                                    const next = prev.photos.filter((_, i) => i !== photoIdx);
                                    return { ...prev, photos: next, photo_url: next[0] || "" };
                                  });
                                }}
                                className="px-1.5 py-0.5 bg-red-950/70 hover:bg-red-900 text-red-300 rounded text-[9px] font-bold uppercase cursor-pointer"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 italic">No photos uploaded for this product yet.</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block mb-1">
                      Description & Specs (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={productForm.description}
                      onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Optional specs or details..."
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none focus:border-emerald-500 shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center gap-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                    <input
                      type="checkbox"
                      id="in_stock"
                      checked={productForm.in_stock}
                      onChange={e => setProductForm({ ...productForm, in_stock: e.target.checked })}
                      className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                    />
                    <label htmlFor="in_stock" className="text-xs font-bold text-slate-200 cursor-pointer">
                      In Stock (Visible in storefront)
                    </label>
                  </div>

                  {productSaveError && (
                    <div className="sm:col-span-2 p-2.5 bg-red-950/80 border border-red-800 text-red-300 rounded text-xs">
                      {productSaveError}
                    </div>
                  )}

                  <div className="sm:col-span-2 flex gap-2 justify-end pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingProduct(false);
                        setEditingProduct(null);
                      }}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold uppercase tracking-wider"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUploadingProductPhotos}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold uppercase tracking-wider shadow-md"
                    >
                      {editingProduct ? "Update Product" : "Save Product"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Product List */}
            {loadingProducts ? (
              <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Loading product list...</span>
              </div>
            ) : products.length === 0 ? (
              <div className="py-12 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800 text-center flex flex-col items-center gap-3">
                <Box className="w-10 h-10 text-slate-700" />
                <h4 className="text-sm font-bold text-slate-300 uppercase">No Products Added Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  Add items to your storefront catalogue so customers browsing your space can view them.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {products.map(prod => {
                  const prodPhotos = db.getProductPhotos(prod);
                  return (
                    <div
                      key={prod.id}
                      className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden p-4 flex flex-col gap-3 shadow-md"
                    >
                      <div className="w-full aspect-[4/3] rounded-lg overflow-hidden bg-slate-950 border border-slate-800 relative flex items-center justify-center p-1">
                        {prodPhotos.length > 0 ? (
                          <img src={prodPhotos[0]} alt="" className="w-full h-full object-contain" />
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-1 text-slate-500">
                            <Camera className="w-7 h-7 text-slate-600" />
                            <span className="text-[10px] font-mono">No photo uploaded</span>
                          </div>
                        )}
                        {prodPhotos.length > 1 && (
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/90 text-emerald-300 border border-emerald-700/60 text-[9px] font-mono font-bold">
                            {prodPhotos.length} photos
                          </span>
                        )}
                        <button
                          onClick={() => handleToggleProductStock(prod)}
                          className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider cursor-pointer shadow-md ${
                            prod.in_stock
                              ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                              : "bg-red-950 text-red-400 border border-red-800"
                          }`}
                        >
                          {prod.in_stock ? "✓ In Stock" : "✕ Out of Stock"}
                        </button>
                      </div>

                      <div className="flex-1 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] text-emerald-400 font-mono font-bold">
                            {noPriceMode
                              ? "Ask for price (HiTech WhatsApp)"
                              : (prod.price
                                  ? `₦${Number(prod.price).toLocaleString()} per ${prod.unit || "piece"}`
                                  : `Price on request${prod.unit ? ` (per ${prod.unit})` : ""}`)}
                          </span>
                          {prod.category && (
                            <span className="text-[8px] bg-slate-950 text-slate-400 px-1.5 py-0.5 rounded border border-slate-800 uppercase font-mono">
                              {prod.category}
                            </span>
                          )}
                        </div>
                        <h4 className="text-xs font-bold text-white line-clamp-2">{prod.product_name}</h4>
                        {prod.description && (
                          <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{prod.description}</p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-800 flex gap-2">
                        <button
                          onClick={() => {
                            const existingPhotos = db.getProductPhotos(prod);
                            setEditingProduct(prod);
                            setProductPhotoUrlDraft("");
                            setProductForm({
                              id: prod.id,
                              product_name: prod.product_name,
                              price: prod.price ? String(prod.price) : "",
                              unit: prod.unit || "piece",
                              description: prod.description || "",
                              category: prod.category || authenticatedTenant.category,
                              photo_url: existingPhotos[0] || "",
                              photos: existingPhotos,
                              in_stock: prod.in_stock
                            });
                            setIsAddingProduct(true);
                          }}
                          className="flex-1 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Edit & Photos</span>
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(prod.id, prod.product_name)}
                          className="p-1.5 bg-red-950/60 hover:bg-red-900 text-red-400 rounded transition-colors cursor-pointer"
                          title="Delete product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------------- TAB: MY ORDERS ---------------- */}
        {activeTab === "orders" && (
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-emerald-400" />
                  <span>Customer Storefront Orders ({orders.length})</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Real-time customer orders placed for products in your storefront (<strong>{authenticatedTenant.tenant_name}</strong>). Strictly isolated to your account.
                </p>
              </div>
              <button
                onClick={() => loadTenantOrders(authenticatedTenant.id)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono flex items-center gap-1.5 self-start sm:self-center transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin text-emerald-400' : ''}`} />
                <span>Refresh Orders</span>
              </button>
            </div>

            {/* Orders Metric Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Received</span>
                <h4 className="text-lg font-black text-white mt-0.5 font-mono">
                  {orders.length}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">New</span>
                <h4 className="text-lg font-black text-emerald-400 mt-0.5 font-mono">
                  {orders.filter(o => o.status === "New").length}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider">Processing</span>
                <h4 className="text-lg font-black text-amber-400 mt-0.5 font-mono">
                  {orders.filter(o => o.status === "Processing").length}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-blue-400 tracking-wider">Completed</span>
                <h4 className="text-lg font-black text-blue-400 mt-0.5 font-mono">
                  {orders.filter(o => o.status === "Completed").length}
                </h4>
              </div>
            </div>

            {/* Orders List */}
            {loadingOrders ? (
              <div className="py-16 text-center flex flex-col items-center justify-center gap-2">
                <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Loading your orders...</span>
              </div>
            ) : orders.length === 0 ? (
              <div className="py-14 bg-slate-900/50 rounded-2xl border border-dashed border-slate-800 text-center flex flex-col items-center gap-3">
                <ShoppingCart className="w-10 h-10 text-slate-700" />
                <h4 className="text-sm font-bold text-slate-300 uppercase">No Orders Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  When customers browse your storefront and submit product orders (with quantity, unit, and delivery address), they will appear right here.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {orders.map(order => {
                  const formattedTotal = order.total_amount && order.total_amount > 0 
                    ? `₦${Number(order.total_amount).toLocaleString()}` 
                    : (order.unit_price ? `₦${Number(order.unit_price * order.quantity).toLocaleString()}` : "Price on request");

                  return (
                    <div
                      key={order.id}
                      className="bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-xl p-4.5 flex flex-col gap-3 shadow-md transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-white">
                            #{order.id.slice(0, 14)}
                          </span>
                          <span className="text-slate-600">•</span>
                          <span className="text-[11px] font-mono text-slate-400">
                            {new Date(order.created_at).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric"
                            })} {new Date(order.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider font-mono ${
                              order.status === "Completed"
                                ? "bg-blue-950 text-blue-400 border border-blue-800"
                                : order.status === "Processing"
                                ? "bg-amber-950 text-amber-400 border border-amber-800"
                                : "bg-emerald-950 text-emerald-400 border border-emerald-800"
                            }`}
                          >
                            {order.status}
                          </span>
                          <select
                            value={order.status}
                            onChange={async (e) => {
                              const newStatus = e.target.value as "New" | "Processing" | "Completed";
                              await db.updateTenantOrderStatus(order.id, newStatus);
                              await loadTenantOrders(authenticatedTenant.id);
                            }}
                            className="bg-slate-950 text-slate-300 border border-slate-700 text-[10px] rounded px-2 py-1 font-mono cursor-pointer"
                          >
                            <option value="New">Set: New</option>
                            <option value="Processing">Set: Processing</option>
                            <option value="Completed">Set: Completed</option>
                          </select>
                        </div>
                      </div>

                      {/* Main Item & Quantity Details */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Ordered Item</span>
                          <h4 className="text-base font-black text-white mt-0.5">
                            {order.quantity} {order.unit}{order.quantity !== 1 && !order.unit.endsWith('s') && order.unit !== 'kg' && order.unit !== 'litre' ? 's' : ''} of {order.product_name}
                          </h4>
                          <span className="text-xs text-slate-400 font-mono mt-0.5 block">
                            Rate: {order.unit_price ? `₦${Number(order.unit_price).toLocaleString()} per ${order.unit}` : "Price on request"}
                          </span>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block">Live Order Total</span>
                          <span className="text-lg font-black text-emerald-400 font-mono">
                            {formattedTotal}
                          </span>
                        </div>
                      </div>

                      {/* Customer Contact & Delivery Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 flex flex-col gap-1 text-xs">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Customer Details</span>
                          <p className="font-bold text-white text-xs mt-0.5">{order.customer_name}</p>
                          <p className="font-mono text-emerald-400 text-xs">{order.customer_phone}</p>
                          {order.notes && (
                            <p className="text-[11px] text-slate-400 italic mt-1 border-t border-slate-800/80 pt-1">
                              "{order.notes}"
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-2">
                          {order.delivery ? (
                            <div className="p-3 bg-amber-950/40 border border-amber-600/60 rounded-xl flex items-start gap-2 text-xs">
                              <Truck className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                              <div>
                                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">Delivery Requested</span>
                                <p className="text-xs text-white mt-0.5 font-medium leading-relaxed">
                                  {order.delivery_address || "Address requested by customer"}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-2 text-xs text-slate-300">
                              <Store className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                              <span>Customer Pickup at Storefront</span>
                            </div>
                          )}

                          {order.customer_phone && (
                            <a
                              href={`https://wa.me/${order.customer_phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Hello ${order.customer_name}, I am ${authenticatedTenant.tenant_name}. I received your order for ${order.quantity} ${order.unit} of ${order.product_name} (${formattedTotal})${order.delivery ? ` to be delivered to ${order.delivery_address}` : ''}. Let me know if you would like me to process it right away!`
                              )}`}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                            >
                              <span>Chat with Customer on WhatsApp</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------------- TAB: MY EARNINGS ---------------- */}
        {activeTab === "earnings" && (
          <div className="flex flex-col gap-6">
            {/* Header info */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-amber-400" />
                  <span>My Commission & Sales Ledger</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Every order placed or invoice issued with your promo code (<strong>{authenticatedTenant.referral_code}</strong>) logs directly to this ledger with an automatic {authenticatedTenant.commission_rate ?? 1.0}% commission.
                </p>
              </div>
              <button
                onClick={() => loadTenantCommissions(authenticatedTenant.id)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-mono flex items-center gap-1.5 self-start sm:self-center"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Ledger</span>
              </button>
            </div>

            {/* Metrics cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Commission</span>
                <h4 className="text-xl font-black text-emerald-400 mt-1 font-mono">
                  ₦{totalEarned.toLocaleString()}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Paid Out</span>
                <h4 className="text-xl font-black text-blue-400 mt-1 font-mono">
                  ₦{totalPaid.toLocaleString()}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Pending Payout</span>
                <h4 className="text-xl font-black text-amber-400 mt-1 font-mono">
                  ₦{totalPending.toLocaleString()}
                </h4>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Reversed</span>
                <h4 className="text-xl font-black text-slate-500 mt-1 font-mono">
                  ₦{totalReversed.toLocaleString()}
                </h4>
              </div>
            </div>

            {/* Commission Ledger Table / List */}
            <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Transaction History</span>
                <span className="text-[10px] font-mono text-slate-400">{commissions.length} entries</span>
              </div>

              {loadingCommissions ? (
                <div className="py-12 text-center flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-6 h-6 text-amber-400 animate-spin" />
                  <span className="text-xs text-slate-400 font-mono">Loading commission transactions...</span>
                </div>
              ) : commissions.length === 0 ? (
                <div className="py-12 px-6 text-center flex flex-col items-center gap-2">
                  <DollarSign className="w-8 h-8 text-slate-700" />
                  <p className="text-xs text-slate-400 font-medium">No sales attributed to code {authenticatedTenant.referral_code} yet.</p>
                  <p className="text-[11px] text-slate-500 max-w-sm">
                    Tell customers your code when they visit the store, or share your storefront link. When staff issues receipts with your code, commissions will appear here instantly.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col divide-y divide-slate-800">
                  {commissions.map(comm => (
                    <div key={comm.id} className="p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-400">#{comm.invoice_reference}</span>
                          <span className="text-slate-300 font-semibold">• {comm.customer_name || "Customer"}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {comm.created_at ? new Date(comm.created_at).toLocaleDateString() : "Recent"}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Sale Amount: ₦{Number(comm.sale_amount).toLocaleString()} @ {comm.commission_rate_applied}% = <strong className="text-emerald-400 font-mono font-bold">₦{Number(comm.commission_amount).toLocaleString()}</strong>
                        </p>
                        {comm.reversal_reason && (
                          <p className="text-[10px] text-red-400 font-mono mt-0.5">
                            Reversal Note: {comm.reversal_reason}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span
                          className={`text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                            comm.status === "Paid"
                              ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                              : comm.status === "Reversed"
                              ? "bg-red-950 text-red-400 border border-red-800"
                              : "bg-amber-950 text-amber-400 border border-amber-800"
                          }`}
                        >
                          {comm.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: STOREFRONT & PIN SETTINGS ---------------- */}
        {activeTab === "settings" && (
          <div className="flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 mb-5 gap-2">
                <div>
                  <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <span>Storefront Profile & Private PIN Settings</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Manage your merchant identity, customer channels, and private login credentials.
                  </p>
                </div>
                {profileSaveSuccess && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950 border border-emerald-800 px-3 py-1.5 rounded-lg flex items-center gap-1.5 self-start sm:self-auto">
                    <Check className="w-3.5 h-3.5" />
                    <span>{profileSaveSuccess}</span>
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveProfile} className="flex flex-col gap-5">
                {/* Security Section: Change Private Access PIN via server RPC */}
                {isAdminManaged ? (
                  <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-300">
                    To set or reset this tenant's PIN, use the amber <strong className="text-amber-400">PIN</strong> button in the Master or Manager tenant list.
                  </div>
                ) : (
                  <div className="bg-slate-950 p-4 rounded-xl border border-emerald-900/60 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <Key className="w-4 h-4" />
                        <span>Change Private Access PIN</span>
                      </label>
                      <span className="text-[10px] text-slate-300 font-mono">
                        Referral Code: <strong className="text-emerald-400">{authenticatedTenant.referral_code}</strong>
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      To update your storefront PIN, enter your current PIN and type your new PIN twice. Your PIN is verified on the server and never displayed.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                          Old PIN
                        </label>
                        <input
                          type="password"
                          autoComplete="current-password"
                          value={tenantOldPin}
                          onChange={e => setTenantOldPin(e.target.value)}
                          placeholder="Current PIN"
                          className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 font-bold tracking-widest outline-none shadow-sm placeholder:text-slate-500 placeholder:tracking-normal"
                          style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                          New PIN
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={tenantNewPin}
                          onChange={e => setTenantNewPin(e.target.value)}
                          placeholder="New PIN"
                          className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 font-bold tracking-widest outline-none shadow-sm placeholder:text-slate-500 placeholder:tracking-normal"
                          style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                          Confirm New PIN
                        </label>
                        <input
                          type="password"
                          autoComplete="new-password"
                          value={tenantConfirmPin}
                          onChange={e => setTenantConfirmPin(e.target.value)}
                          placeholder="Re-enter New PIN"
                          className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 font-bold tracking-widest outline-none shadow-sm placeholder:text-slate-500 placeholder:tracking-normal"
                          style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        />
                      </div>
                    </div>

                    {tenantPinFeedback && (
                      <div
                        className={`p-2.5 rounded-lg text-xs font-mono border flex items-center gap-2 ${
                          tenantPinFeedback.ok
                            ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
                            : "bg-red-950/90 border-red-700 text-red-200"
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span>{tenantPinFeedback.message}</span>
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={changingTenantPin}
                        onClick={handleChangeTenantPin}
                        className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold uppercase tracking-wider text-[11px] rounded-lg transition-colors cursor-pointer"
                      >
                        {changingTenantPin ? "Updating PIN..." : "Update Access PIN"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Profile Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Storefront Name *</label>
                    <input
                      type="text"
                      value={profileForm.tenant_name}
                      onChange={e => setProfileForm({ ...profileForm, tenant_name: e.target.value })}
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Category / Specialty</label>
                    <input
                      type="text"
                      value={profileForm.category}
                      onChange={e => setProfileForm({ ...profileForm, category: e.target.value })}
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Owner Name</label>
                    <input
                      type="text"
                      value={profileForm.owner_name}
                      onChange={e => setProfileForm({ ...profileForm, owner_name: e.target.value })}
                      placeholder="e.g. Shema'u Umar"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Location</label>
                    <input
                      type="text"
                      value={profileForm.location}
                      onChange={e => setProfileForm({ ...profileForm, location: e.target.value })}
                      placeholder="e.g. Rimi LGA, Katsina State"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">About / Bio</label>
                    <textarea
                      rows={3}
                      value={profileForm.description}
                      onChange={e => setProfileForm({ ...profileForm, description: e.target.value })}
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none leading-relaxed shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Facebook Page</label>
                    <input
                      type="text"
                      value={profileForm.facebook}
                      onChange={e => setProfileForm({ ...profileForm, facebook: e.target.value })}
                      placeholder="e.g. Shema'u Danjume"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">WhatsApp (Owner Record)</label>
                    <input
                      type="text"
                      value={profileForm.whatsapp}
                      onChange={e => setProfileForm({ ...profileForm, whatsapp: e.target.value })}
                      placeholder="e.g. +234..."
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="e.g. +234..."
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={e => setProfileForm({ ...profileForm, email: e.target.value })}
                      placeholder="merchant@example.com"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase text-slate-300 block mb-1">Meta Pixel ID (Optional)</label>
                    <input
                      type="text"
                      value={profileForm.pixel_id}
                      onChange={e => setProfileForm({ ...profileForm, pixel_id: e.target.value })}
                      placeholder="e.g. 1234567890"
                      className="w-full bg-white border border-slate-300 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-900 font-mono font-medium outline-none shadow-sm placeholder:text-slate-500"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider text-xs rounded-xl shadow-lg transition-colors cursor-pointer"
                  >
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
