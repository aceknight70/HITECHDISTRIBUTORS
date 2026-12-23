import React, { useEffect, useRef, useState } from "react";
import { X, Upload, Loader2, Star, Trash2, CheckCircle2, AlertCircle, Image as ImageIcon } from "lucide-react";
import * as db from "../lib/supabase";

interface TenantPhotoManagerModalProps {
  tenant: db.HubTenant | null;
  session?: db.HiTechSession | null;
  onClose: () => void;
  onTenantUpdated: (updated: db.HubTenant) => void;
}

/**
 * Returns the tenant's real (non-empty, non-mockup) photo URLs in exact order.
 * Index 0 is always the tenant's main logo.
 */
function getRealPhotos(tenant: db.HubTenant): string[] {
  const raw = Array.isArray(tenant.photos) ? tenant.photos : [];
  return raw
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter((url) => url !== "" && !db.DEFAULT_30_SLOT_MOCKUPS.includes(url));
}

/**
 * Builds the `photos` array to save back to `hublet_tenants` without losing
 * default mockup slots for standard tenants or leaking mockups into custom/affiliate tenants.
 */
function buildNextTenantPhotos(tenant: db.HubTenant, realPhotos: string[]): string[] {
  const isCustomOnly =
    db.isCustomGalleryOnlyTenant(tenant) || Boolean(tenant.contact_info?.is_affiliate_only);

  if (isCustomOnly) {
    return db.ensureEmpty30PhotoSlots(realPhotos);
  }

  // Keep real photos at the front in their exact order, followed by any existing mockup slots up to 30
  const raw = Array.isArray(tenant.photos) ? tenant.photos : [];
  const existingMockups = raw
    .map((url) => (typeof url === "string" ? url.trim() : ""))
    .filter((url) => url !== "" && db.DEFAULT_30_SLOT_MOCKUPS.includes(url));

  const combined = [...realPhotos];
  for (const m of existingMockups) {
    if (combined.length >= 30) break;
    combined.push(m);
  }
  return db.ensure30PhotoSlots(combined);
}

export default function TenantPhotoManagerModal({
  tenant,
  session,
  onClose,
  onTenantUpdated,
}: TenantPhotoManagerModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localTenant, setLocalTenant] = useState<db.HubTenant | null>(tenant);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setLocalTenant(tenant);
    setStatusMessage(null);
    setBusyAction(null);
  }, [tenant?.id]);

  // Strict admin gate: only signed-in Master or Manager may see or use this modal
  const roleLower = (session?.role || "").toLowerCase();
  const isAuthorized = Boolean(session && (roleLower === "master" || roleLower === "manager"));
  if (!isAuthorized || !localTenant) return null;

  const realPhotos = getRealPhotos(localTenant);
  const isBusy = busyAction !== null;

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !localTenant) return;

    setBusyAction("uploading");
    setStatusMessage(null);
    try {
      const publicUrl = await db.uploadTenantPhotoToBucket(file, localTenant.id);
      const nextReal = [...realPhotos, publicUrl];
      const nextPhotos = buildNextTenantPhotos(localTenant, nextReal);
      const updated = await db.updateHubTenantPhotos(localTenant, nextPhotos);

      setLocalTenant(updated);
      onTenantUpdated(updated);
      setStatusMessage({ type: "success", text: "Photo saved" });
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Could not upload photo. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleMakeMain = async (targetIndex: number) => {
    if (!localTenant || targetIndex <= 0 || targetIndex >= realPhotos.length) return;

    setBusyAction(`main-${targetIndex}`);
    setStatusMessage(null);
    try {
      const chosen = realPhotos[targetIndex];
      const nextReal = [chosen, ...realPhotos.filter((_, idx) => idx !== targetIndex)];
      const nextPhotos = buildNextTenantPhotos(localTenant, nextReal);
      const updated = await db.updateHubTenantPhotos(localTenant, nextPhotos);

      setLocalTenant(updated);
      onTenantUpdated(updated);
      setStatusMessage({ type: "success", text: "Photo saved" });
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Could not update main logo. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemove = async (targetIndex: number) => {
    if (!localTenant || targetIndex < 0 || targetIndex >= realPhotos.length) return;

    setBusyAction(`remove-${targetIndex}`);
    setStatusMessage(null);
    try {
      const nextReal = realPhotos.filter((_, idx) => idx !== targetIndex);
      const nextPhotos = buildNextTenantPhotos(localTenant, nextReal);
      const updated = await db.updateHubTenantPhotos(localTenant, nextPhotos);

      setLocalTenant(updated);
      onTenantUpdated(updated);
      setStatusMessage({ type: "success", text: "Photo saved" });
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Could not remove photo. Please try again.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[2600] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Photos and logo for ${localTenant.tenant_name}`}
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-black uppercase tracking-wide text-white truncate">
              {localTenant.tenant_name}
            </h3>
            <p className="text-[11px] font-mono text-emerald-400">
              Code: <strong className="text-white">{localTenant.referral_code}</strong> • Photos &amp; Logo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer disabled:opacity-50"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-3.5 overflow-y-auto">
          <p className="text-xs text-slate-300 leading-relaxed">
            The <strong className="text-white">first photo</strong> in this list is used as the tenant&apos;s main logo on their storefront banner.
          </p>

          {/* Upload Control */}
          <div className="flex flex-col gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelected}
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-900 disabled:opacity-70 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors"
            >
              {busyAction === "uploading" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Uploading to hitech-images...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Upload photo / logo</span>
                </>
              )}
            </button>
          </div>

          {/* Status Message ("Photo saved" or real error) */}
          {statusMessage && (
            <div
              role="status"
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold flex items-start gap-2 ${
                statusMessage.type === "success"
                  ? "bg-emerald-950/90 border-emerald-600/80 text-emerald-200"
                  : "bg-red-950/90 border-red-600/80 text-red-200"
              }`}
            >
              {statusMessage.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <span className="break-words">{statusMessage.text}</span>
            </div>
          )}

          {/* Photo List */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Saved Photos ({realPhotos.length})
              </span>
            </div>

            {realPhotos.length === 0 ? (
              <div className="py-8 px-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/80 text-center flex flex-col items-center gap-2">
                <ImageIcon className="w-7 h-7 text-slate-600" />
                <p className="text-xs text-slate-400">
                  No uploaded photos or logo yet for {localTenant.tenant_name}.
                </p>
                <p className="text-[11px] text-slate-500">
                  Tap &quot;Upload photo / logo&quot; above to add the first one as the main logo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {realPhotos.map((url, idx) => {
                  const isMain = idx === 0;
                  return (
                    <div
                      key={`${localTenant.id}-photo-${idx}-${url.slice(-16)}`}
                      className={`rounded-xl border p-2 bg-slate-950 flex flex-col gap-2 ${
                        isMain ? "border-emerald-500/80" : "border-slate-800"
                      }`}
                    >
                      <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-slate-900 border border-slate-800 flex items-center justify-center">
                        <img
                          src={url}
                          alt={`${localTenant.tenant_name} photo ${idx + 1}`}
                          className="w-full h-full object-contain"
                        />
                        {isMain && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase tracking-wider shadow">
                            Main Logo
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1.5">
                        {!isMain && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMakeMain(idx)}
                            className="w-full py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-[10px] font-bold uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer"
                          >
                            {busyAction === `main-${idx}` ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Star className="w-3 h-3 text-amber-400" />
                            )}
                            <span>Make main</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemove(idx)}
                          className="w-full py-1.5 px-2 rounded-lg bg-red-950/70 hover:bg-red-900/80 disabled:opacity-50 text-red-300 border border-red-900/60 text-[10px] font-bold uppercase tracking-wide flex items-center justify-center gap-1 cursor-pointer"
                        >
                          {busyAction === `remove-${idx}` ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
