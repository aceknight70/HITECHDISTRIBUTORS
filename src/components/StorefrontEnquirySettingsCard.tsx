import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, MessageSquare, RefreshCw } from "lucide-react";
import * as db from "../lib/supabase";
import AdminReAuthDialog from "./AdminReAuthDialog";

type PendingSettingSave =
  | { type: "enquiry"; number: string }
  | { type: "contact"; number: string };

export default function StorefrontEnquirySettingsCard() {
  // 1) Storefront enquiry WhatsApp number
  const [enquiryInput, setEnquiryInput] = useState("");
  const [currentEnquiryNumber, setCurrentEnquiryNumber] = useState("");
  const [loadingEnquiry, setLoadingEnquiry] = useState(true);
  const [savingEnquiry, setSavingEnquiry] = useState(false);
  const [enquiryNotice, setEnquiryNotice] = useState<{ ok: boolean; message: string } | null>(null);

  // 2) HiTech contact WhatsApp number (used by Contact HiTech and Ask for price)
  const [contactInput, setContactInput] = useState("");
  const [currentContactNumber, setCurrentContactNumber] = useState("");
  const [loadingContact, setLoadingContact] = useState(true);
  const [savingContact, setSavingContact] = useState(false);
  const [contactNotice, setContactNotice] = useState<{ ok: boolean; message: string } | null>(null);

  const [pendingSave, setPendingSave] = useState<PendingSettingSave | null>(null);

  const loadEnquiryNumber = async () => {
    setLoadingEnquiry(true);
    const res = await db.hitechGetEnquiryWhatsapp();
    setCurrentEnquiryNumber(res.number);
    setEnquiryInput(res.number);
    if (res.usedFallback) {
      setEnquiryNotice({
        ok: false,
        message: res.message || "Could not load current number from server; showing fallback.",
      });
    }
    setLoadingEnquiry(false);
  };

  const loadContactNumber = async () => {
    setLoadingContact(true);
    const res = await db.hitechGetContactWhatsapp();
    const formatted = db.normalizeHiTechContactNumber(res.number) || res.number;
    setCurrentContactNumber(formatted);
    setContactInput(formatted);
    if (res.usedFallback) {
      setContactNotice({
        ok: false,
        message: res.message || "Could not load current number from server; showing fallback.",
      });
    }
    setLoadingContact(false);
  };

  useEffect(() => {
    loadEnquiryNumber();
    loadContactNumber();
  }, []);

  const handleSubmitEnquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryNotice(null);
    const trimmed = enquiryInput.trim();
    if (!trimmed) {
      setEnquiryNotice({ ok: false, message: "Please enter a WhatsApp number." });
      return;
    }
    setPendingSave({ type: "enquiry", number: trimmed });
  };

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    setContactNotice(null);
    const formatted = db.normalizeHiTechContactNumber(contactInput);
    if (!formatted) {
      setContactNotice({ ok: false, message: "Please enter a valid WhatsApp number." });
      return;
    }
    setContactInput(formatted);
    setPendingSave({ type: "contact", number: formatted });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Setting 1: Storefront enquiry WhatsApp number */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 flex flex-col gap-3 text-white">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h5 className="text-xs font-bold text-white uppercase flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>Storefront enquiry WhatsApp number</span>
            </h5>
            <p className="text-[10px] text-slate-200 mt-0.5">
              Current:{" "}
              <span className="font-mono text-emerald-300">
                {loadingEnquiry ? "Loading..." : currentEnquiryNumber}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={loadEnquiryNumber}
            disabled={loadingEnquiry}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer"
            title="Refresh current number"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingEnquiry ? "animate-spin" : ""}`} />
          </button>
        </div>

        <form onSubmit={handleSubmitEnquiry} className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={enquiryInput}
              onChange={(e) => {
                setEnquiryInput(e.target.value);
                setEnquiryNotice(null);
              }}
              placeholder="Enter WhatsApp number"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-900 font-mono text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            />
            <button
              type="submit"
              disabled={savingEnquiry || loadingEnquiry}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {savingEnquiry ? "Saving..." : "Save"}
            </button>
          </div>
          <p className="text-[10px] font-mono text-slate-200">
            FATap-CT: {db.STOREFRONT_ENQUIRY_FALLBACK_WHATSAPP}
          </p>
        </form>

        {enquiryNotice && (
          <div
            className={`p-2.5 rounded-xl text-xs font-mono flex items-start gap-2 border ${
              enquiryNotice.ok
                ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
                : "bg-red-950/90 border-red-700 text-red-200"
            }`}
          >
            {enquiryNotice.ok ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <span>{enquiryNotice.message}</span>
          </div>
        )}
      </div>

      {/* Setting 2: HiTech contact WhatsApp number */}
      <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 flex flex-col gap-3 text-white">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h5 className="text-xs font-bold text-white uppercase flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>HiTech contact WhatsApp number (used by Contact HiTech and Ask for price)</span>
            </h5>
            <p className="text-[10px] text-slate-200 mt-0.5">
              Current:{" "}
              <span className="font-mono text-emerald-300">
                {loadingContact ? "Loading..." : currentContactNumber}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={loadContactNumber}
            disabled={loadingContact}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg cursor-pointer"
            title="Refresh current number"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingContact ? "animate-spin" : ""}`} />
          </button>
        </div>

        <form onSubmit={handleSubmitContact} className="flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={contactInput}
              onChange={(e) => {
                setContactInput(e.target.value);
                setContactNotice(null);
              }}
              placeholder="e.g. 08034832773 or +2348034832773"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-slate-900 font-mono text-xs outline-none focus:ring-2 focus:ring-emerald-500"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            />
            <button
              type="submit"
              disabled={savingContact || loadingContact}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {savingContact ? "Saving..." : "Save"}
            </button>
          </div>
          <p className="text-[10px] font-mono text-slate-200">
            Main HiTech number: {db.HITECH_CONTACT_FALLBACK_WHATSAPP}
          </p>
        </form>

        {contactNotice && (
          <div
            className={`p-2.5 rounded-xl text-xs font-mono flex items-start gap-2 border ${
              contactNotice.ok
                ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
                : "bg-red-950/90 border-red-700 text-red-200"
            }`}
          >
            {contactNotice.ok ? (
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <span>{contactNotice.message}</span>
          </div>
        )}
      </div>

      <AdminReAuthDialog
        isOpen={pendingSave !== null}
        title={
          pendingSave?.type === "contact"
            ? "Save HiTech Contact WhatsApp Number"
            : "Save Storefront Enquiry WhatsApp Number"
        }
        onCancel={() => setPendingSave(null)}
        onConfirm={async (adminCode, adminPin) => {
          const payload = pendingSave;
          setPendingSave(null);
          if (!payload) return;

          if (payload.type === "enquiry") {
            setSavingEnquiry(true);
            try {
              const res = await db.hitechAdminSetEnquiryWhatsapp(
                adminCode,
                adminPin,
                payload.number
              );
              setEnquiryNotice({
                ok: Boolean(res.ok),
                message:
                  res.message ||
                  (res.ok
                    ? "Storefront enquiry WhatsApp number updated."
                    : "Could not update storefront enquiry WhatsApp number."),
              });
              if (res.ok) {
                setCurrentEnquiryNumber(payload.number);
                setEnquiryInput(payload.number);
              }
            } finally {
              setSavingEnquiry(false);
            }
          } else {
            setSavingContact(true);
            try {
              const formatted = db.normalizeHiTechContactNumber(payload.number) || payload.number;
              const res = await db.hitechAdminSetContactWhatsapp(
                adminCode,
                adminPin,
                formatted
              );
              setContactNotice({
                ok: Boolean(res.ok),
                message:
                  res.message ||
                  (res.ok
                    ? "HiTech contact WhatsApp number updated."
                    : "Could not update HiTech contact WhatsApp number."),
              });
              if (res.ok) {
                setCurrentContactNumber(formatted);
                setContactInput(formatted);
              }
            } finally {
              setSavingContact(false);
            }
          }
        }}
      />
    </div>
  );
}
