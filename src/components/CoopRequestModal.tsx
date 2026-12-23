import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Search,
  Send,
  X,
} from "lucide-react";
import * as db from "../lib/supabase";

export type CoopRequestModalMode = "request" | "invite" | "check_invite";

interface CoopRequestModalProps {
  product?: {
    id: string;
    name: string;
    displayPrice: string;
  } | null;
  initialMode?: CoopRequestModalMode;
  referralCode?: string;
  onClose: () => void;
  onOpenMyRequest: (prefillRequestNo?: string) => void;
}

const INVITE_STORAGE_KEY = "hitech_last_coop_invite_code";

function readSavedInviteCode(): string {
  try {
    return localStorage.getItem(INVITE_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function saveInviteCodeLocally(code: string) {
  try {
    if (code.trim()) {
      localStorage.setItem(INVITE_STORAGE_KEY, code.trim().toUpperCase());
    }
  } catch {
    // Convenience storage only — safe to ignore if unavailable
  }
}

function formatInviteStatusLabel(
  status?: string,
  explicitLabel?: string
): string {
  if (explicitLabel && explicitLabel.trim()) return explicitLabel.trim();
  const s = (status || "").trim().toLowerCase();
  switch (s) {
    case "waiting":
    case "pending":
      return "Waiting";
    case "applied":
    case "cooperative_applied":
      return "Cooperative applied";
    case "verified":
    case "approved":
      return "Verified";
    case "closed":
    case "rejected":
      return "Closed";
    case "expired":
      return "Expired";
    default:
      return status || "Waiting";
  }
}

export default function CoopRequestModal({
  product,
  initialMode = "request",
  referralCode,
  onClose,
  onOpenMyRequest,
}: CoopRequestModalProps) {
  const cleanRefCode = (referralCode || "").trim().toUpperCase();
  const [mode, setMode] = useState<CoopRequestModalMode>(initialMode);

  const [coops, setCoops] = useState<db.CoopPublicItem[]>([]);
  const [loadingCoops, setLoadingCoops] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [listBanner, setListBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Standard Request Form state
  const [selectedCoopCode, setSelectedCoopCode] = useState("");
  const [memberCode, setMemberCode] = useState("");
  const [memberName, setMemberName] = useState("");
  const [memberPhone, setMemberPhone] = useState("");
  const [quantity, setQuantity] = useState<number>(1);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdRequestNo, setCreatedRequestNo] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // Invite Cooperative Form state
  const [inviteCoopName, setInviteCoopName] = useState("");
  const [inviteOfficerName, setInviteOfficerName] = useState("");
  const [inviteOfficerPhone, setInviteOfficerPhone] = useState("");
  const [inviteItemNote, setInviteItemNote] = useState("");
  const [inviteConsent, setInviteConsent] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState<{
    code: string;
    link: string;
    shareMessage: string;
    serverMessage: string;
  } | null>(null);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);

  // Check My Invite state
  const [checkInviteCode, setCheckInviteCode] = useState(() =>
    readSavedInviteCode()
  );
  const [checkInvitePhone, setCheckInvitePhone] = useState("");
  const [checkInviteBusy, setCheckInviteBusy] = useState(false);
  const [checkInviteError, setCheckInviteError] = useState("");
  const [checkInviteResult, setCheckInviteResult] =
    useState<db.CoopInviteStatusResult | null>(null);

  const unitPriceNum = product ? db.parseNairaNumeric(product.displayPrice) : 0;

  const loadCooperatives = async () => {
    setLoadingCoops(true);
    setLoadError("");
    const res = await db.hitechCoopPublicList();
    if (!res.ok) {
      setLoadError(res.message || "Could not load cooperatives.");
      setCoops([]);
    } else {
      const list = Array.isArray(res.cooperatives) ? res.cooperatives : [];
      setCoops(list);
      if (list.length > 0 && !selectedCoopCode) {
        setSelectedCoopCode(list[0].code);
      }
    }
    setLoadingCoops(false);
  };

  useEffect(() => {
    if (initialMode === "check_invite") {
      setLoadingCoops(false);
      return;
    }
    let active = true;
    setLoadingCoops(true);
    setLoadError("");
    db.hitechCoopPublicList()
      .then((res) => {
        if (!active) return;
        if (!res.ok) {
          setLoadError(res.message || "Could not load cooperatives.");
          setCoops([]);
        } else {
          const list = Array.isArray(res.cooperatives) ? res.cooperatives : [];
          setCoops(list);
          if (list.length > 0) {
            setSelectedCoopCode(list[0].code);
          }
        }
      })
      .finally(() => {
        if (active) setLoadingCoops(false);
      });
    return () => {
      active = false;
    };
  }, [initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmitError("");
    setListBanner(null);

    if (!selectedCoopCode.trim()) {
      setSubmitError("Please select your cooperative.");
      return;
    }
    if (!memberCode.trim()) {
      setSubmitError("Please enter your member ID in the cooperative.");
      return;
    }
    if (!memberName.trim()) {
      setSubmitError("Please enter your full name.");
      return;
    }
    if (!memberPhone.trim()) {
      setSubmitError("Please enter your phone number.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      setSubmitError("Quantity must be between 1 and 50.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await db.hitechCoopCreateRequest({
        p_coop_code: selectedCoopCode,
        p_member_code: memberCode,
        p_member_name: memberName,
        p_member_phone: memberPhone,
        p_product_ref: product.id,
        p_product_name: product.name,
        p_quoted_price: unitPriceNum,
        p_quantity: quantity,
      });

      if (!res.ok) {
        setSubmitError(res.message || "Could not create request.");
        return;
      }

      setCreatedRequestNo(res.request_no || "");
      setServerMessage(res.message || "");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRequestNo = () => {
    if (!createdRequestNo) return;
    navigator.clipboard.writeText(createdRequestNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError("");

    if (!inviteCoopName.trim()) {
      setInviteError("Please enter your cooperative name.");
      return;
    }
    if (!inviteOfficerName.trim()) {
      setInviteError("Please enter the cooperative officer's name.");
      return;
    }
    if (!inviteOfficerPhone.trim()) {
      setInviteError("Please enter the cooperative officer's phone number.");
      return;
    }
    if (!memberCode.trim()) {
      setInviteError("Please enter your member ID in the cooperative.");
      return;
    }
    if (!memberName.trim()) {
      setInviteError("Please enter your full name.");
      return;
    }
    if (!memberPhone.trim()) {
      setInviteError("Please enter your phone number.");
      return;
    }
    if (!product && !inviteItemNote.trim()) {
      setInviteError("Please describe the item you want to buy.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      setInviteError("Quantity must be between 1 and 50.");
      return;
    }
    if (!inviteConsent) {
      setInviteError(
        "Please tick the consent box before sending the invitation."
      );
      return;
    }

    setInviteSubmitting(true);
    try {
      const res = await db.hitechCoopInviteCreate({
        p_coop_name: inviteCoopName,
        p_officer_name: inviteOfficerName,
        p_officer_phone: inviteOfficerPhone,
        p_member_code: memberCode,
        p_member_name: memberName,
        p_member_phone: memberPhone,
        p_item_note: (() => {
          const baseNote =
            inviteItemNote.trim() ||
            (product
              ? `${product.name} (${db.formatNaira(product.displayPrice)}) x ${quantity}`
              : "");
          if (!cleanRefCode) return baseNote;
          return baseNote ? `${baseNote} | Referral code: ${cleanRefCode}` : `Referral code: ${cleanRefCode}`;
        })(),
        p_product_ref: product?.id || "",
        p_product_name: product?.name || "",
        p_quoted_price: unitPriceNum,
        p_quantity: quantity,
        p_consent: inviteConsent,
      });

      if (res.already_on_hitech) {
        setListBanner({
          ok: true,
          message:
            res.message ||
            "This cooperative is already on HiTech. Select it from the list below.",
        });
        await loadCooperatives();
        if (res.coop_code) {
          setSelectedCoopCode(res.coop_code);
        }
        setMode("request");
        return;
      }

      if (!res.ok) {
        setInviteError(res.message || "Could not create cooperative invite.");
        return;
      }

      const rawPath = (res.path || "").trim();
      const extractedCode =
        (res.code || res.invite_code || "").trim() ||
        rawPath.replace(/^\/?invite\//i, "").replace(/\/.*$/, "");
      const invitePath = rawPath
        ? rawPath.startsWith("/")
          ? rawPath
          : `/${rawPath}`
        : `/invite/${extractedCode}`;

      const siteOrigin =
        typeof window !== "undefined" ? window.location.origin : "";
      const fullLink = `${siteOrigin}${invitePath}`;
      const rawShareText =
        res.share_text ||
        `Hello, I asked my cooperative (${inviteCoopName.trim()}) to join HiTech Distributors so members can request items: {link}`;
      const baseShareMessage = rawShareText.replace(/\{link\}/gi, fullLink);
      const shareMessage = cleanRefCode && !baseShareMessage.includes(cleanRefCode)
        ? `${baseShareMessage}\nReferral code: ${cleanRefCode}`
        : baseShareMessage;

      if (extractedCode) {
        saveInviteCodeLocally(extractedCode);
        setCheckInviteCode(extractedCode);
      }
      if (memberPhone.trim()) {
        setCheckInvitePhone(memberPhone.trim());
      }

      setInviteSuccess({
        code: extractedCode,
        link: fullLink,
        shareMessage,
        serverMessage: res.message || "Invitation created.",
      });
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleCheckInviteStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckInviteError("");
    setCheckInviteResult(null);

    if (!checkInviteCode.trim() || !checkInvitePhone.trim()) {
      setCheckInviteError(
        "Please enter both the invite code and your phone number."
      );
      return;
    }

    setCheckInviteBusy(true);
    try {
      const res = await db.hitechCoopInviteStatus(
        checkInviteCode,
        checkInvitePhone
      );
      if (!res.ok) {
        setCheckInviteError(res.message || "Could not check invite status.");
        return;
      }
      saveInviteCodeLocally(checkInviteCode);
      setCheckInviteResult(res);
    } finally {
      setCheckInviteBusy(false);
    }
  };

  const modalTitle =
    mode === "invite"
      ? "Invite My Cooperative"
      : mode === "check_invite"
      ? "Check My Invite"
      : "Ask My Cooperative to Pay";

  return (
    <div className="fixed inset-0 z-[2600] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl w-full max-w-md text-white shadow-2xl overflow-hidden my-auto">
        <div className="p-4 bg-[#1a2a4a] border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-white shrink-0" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              {modalTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto">
          {/* Product Summary (when opened from a product) */}
          {product && mode !== "check_invite" && (
            <div
              className="p-3.5 rounded-xl border border-slate-300"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-black opacity-70">
                Selected Item
              </p>
              <p className="text-sm font-black text-black mt-0.5 leading-snug">
                {product.name}
              </p>
              <p className="text-sm font-mono font-bold text-black mt-1">
                Price:{" "}
                {product.displayPrice === "CALL"
                  ? "CALL (HiTech Distributors will confirm price)"
                  : db.formatNaira(product.displayPrice)}
              </p>
              {cleanRefCode && (
                <p className="text-xs font-mono font-bold text-[#071B3A] mt-1">
                  Referral code: {cleanRefCode}
                </p>
              )}
            </div>
          )}

          {/* MODE: CHECK MY INVITE */}
          {mode === "check_invite" ? (
            <div className="flex flex-col gap-3">
              {product && (
                <button
                  type="button"
                  onClick={() => {
                    setCheckInviteError("");
                    setMode("request");
                  }}
                  className="self-start text-xs font-bold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to cooperative request</span>
                </button>
              )}

              <form
                onSubmit={handleCheckInviteStatus}
                className="flex flex-col gap-3"
              >
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Invite Code
                  </label>
                  <input
                    type="text"
                    value={checkInviteCode}
                    onChange={(e) =>
                      setCheckInviteCode(e.target.value.toUpperCase())
                    }
                    placeholder="Enter invite code"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Your Phone Number
                  </label>
                  <input
                    type="tel"
                    value={checkInvitePhone}
                    onChange={(e) => setCheckInvitePhone(e.target.value)}
                    placeholder="e.g. 08012345678"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                {checkInviteError && (
                  <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{checkInviteError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={checkInviteBusy}
                  className="w-full py-3 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  {checkInviteBusy ? "Checking..." : "Check Invite Status"}
                </button>
              </form>

              {checkInviteResult && (
                <div
                  className="p-4 rounded-xl border-2 border-slate-300 flex flex-col gap-2 text-black"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-black">
                      {checkInviteResult.coop_name ||
                        checkInviteResult.code ||
                        checkInviteCode}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-[#1a2a4a] text-white text-[11px] font-black uppercase tracking-wider">
                      {formatInviteStatusLabel(
                        checkInviteResult.status,
                        checkInviteResult.label
                      )}
                    </span>
                  </div>
                  {checkInviteResult.coop_code && (
                    <p className="text-xs font-mono font-bold text-black">
                      Cooperative code: {checkInviteResult.coop_code}
                    </p>
                  )}
                  {checkInviteResult.message && (
                    <p className="text-xs text-black leading-relaxed">
                      {checkInviteResult.message}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : mode === "invite" ? (
            /* MODE: INVITE MY COOPERATIVE */
            inviteSuccess ? (
              <div className="flex flex-col gap-3">
                <div className="p-4 rounded-xl bg-emerald-950/80 border-2 border-emerald-500 flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold uppercase">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Invitation Ready</span>
                  </div>
                  <p className="text-xs text-white leading-relaxed">
                    {inviteSuccess.serverMessage}
                  </p>
                  {inviteSuccess.code && (
                    <div className="p-2.5 rounded-lg bg-slate-950 border border-emerald-700/70 text-center">
                      <span className="text-[10px] uppercase tracking-wider text-slate-300 block">
                        Invite Code (saved on this phone)
                      </span>
                      <span className="text-xl font-black font-mono text-white tracking-wider select-all">
                        {inviteSuccess.code}
                      </span>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-200 bg-slate-950/80 border border-slate-700 rounded-lg p-2.5 break-words">
                    {inviteSuccess.shareMessage}
                  </p>
                </div>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    inviteSuccess.shareMessage
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 rounded-xl bg-[#25D366] hover:bg-[#1da851] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Send on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteSuccess.link);
                    setCopiedInviteLink(true);
                    setTimeout(() => setCopiedInviteLink(false), 2000);
                  }}
                  className="w-full py-3 rounded-xl border border-slate-300 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                >
                  {copiedInviteLink ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedInviteLink ? "Link Copied!" : "Copy link"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCheckInviteResult(null);
                    setCheckInviteError("");
                    setMode("check_invite");
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#1a2a4a] hover:bg-slate-800 border border-slate-600 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  <span>Check my invite</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitInvite}
                className="flex flex-col gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setInviteError("");
                    setMode("request");
                  }}
                  className="self-start text-xs font-bold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to cooperative list</span>
                </button>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Tell us your cooperative and one officer to contact. Once your cooperative joins HiTech, your item request can be processed.
                </p>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Cooperative Name *
                  </label>
                  <input
                    type="text"
                    value={inviteCoopName}
                    onChange={(e) => setInviteCoopName(e.target.value)}
                    placeholder="Full name of your cooperative"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Cooperative Officer&apos;s Name *
                  </label>
                  <input
                    type="text"
                    value={inviteOfficerName}
                    onChange={(e) => setInviteOfficerName(e.target.value)}
                    placeholder="President, Secretary, or Treasurer"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Officer&apos;s Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={inviteOfficerPhone}
                    onChange={(e) => setInviteOfficerPhone(e.target.value)}
                    placeholder="e.g. 08012345678"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Your Member ID in the Cooperative *
                  </label>
                  <input
                    type="text"
                    value={memberCode}
                    onChange={(e) => setMemberCode(e.target.value)}
                    placeholder="Enter your cooperative member ID"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Your Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    placeholder="e.g. 08012345678"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Quantity (1 to 50) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={quantity}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQuantity(Number.isNaN(val) ? 1 : val);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                    Item Note {product ? "(Optional)" : "*"}
                  </label>
                  <input
                    type="text"
                    value={inviteItemNote}
                    onChange={(e) => setInviteItemNote(e.target.value)}
                    placeholder={
                      product
                        ? "Any extra note about specs or colour"
                        : "Describe the item you want to buy"
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required={!product}
                  />
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inviteConsent}
                    onChange={(e) => setInviteConsent(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-amber-400 shrink-0 cursor-pointer"
                  />
                  <span className="text-xs text-white leading-relaxed">
                    I agree HiTech may share my name and phone with my cooperative once it is verified.
                  </span>
                </label>

                {inviteError && (
                  <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{inviteError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!inviteConsent || inviteSubmitting}
                  className="w-full py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-45 disabled:cursor-not-allowed text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {inviteSubmitting ? "Sending..." : "Send Invitation"}
                  </span>
                </button>
              </form>
            )
          ) : createdRequestNo ? (
            /* MODE: REQUEST CREATED */
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-xl bg-emerald-950/80 border-2 border-emerald-500 text-center flex flex-col gap-2">
                <div className="flex items-center justify-center gap-1.5 text-emerald-300 text-xs font-bold uppercase">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Request Created</span>
                </div>
                {serverMessage && (
                  <p className="text-xs text-white">{serverMessage}</p>
                )}
                <p className="text-3xl font-black font-mono tracking-wider text-white py-2 select-all">
                  {createdRequestNo}
                </p>
                <p className="text-xs text-white font-semibold leading-relaxed">
                  Save this number. You need it and your phone number to check your request.
                </p>
                <button
                  type="button"
                  onClick={handleCopyRequestNo}
                  className="mt-1 py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const reqNo = createdRequestNo;
                  onClose();
                  onOpenMyRequest(reqNo);
                }}
                className="w-full py-3 rounded-xl bg-[#1a2a4a] hover:bg-slate-800 border border-slate-600 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Check my cooperative request</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                Done
              </button>
            </div>
          ) : loadingCoops ? (
            <div className="p-5 text-center text-xs text-white bg-slate-950 rounded-xl border border-slate-800">
              Loading cooperatives...
            </div>
          ) : loadError ? (
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={() => setMode("invite")}
                className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer border border-[#1a2a4a]"
                style={{ backgroundColor: "#facc15", color: "#0f172a" }}
              >
                My cooperative is not listed. Invite it.
              </button>
            </div>
          ) : coops.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-center flex flex-col gap-3">
              <p className="text-sm font-bold text-white">
                No verified cooperatives are on HiTech yet.
              </p>
              <button
                type="button"
                onClick={() => setMode("invite")}
                className="w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer border border-[#1a2a4a]"
                style={{ backgroundColor: "#facc15", color: "#0f172a" }}
              >
                My cooperative is not listed. Invite it.
              </button>
              <button
                type="button"
                onClick={() => {
                  setCheckInviteResult(null);
                  setCheckInviteError("");
                  setMode("check_invite");
                }}
                className="text-xs font-bold text-amber-300 hover:underline cursor-pointer"
              >
                Check my invite
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : (
            /* MODE: STANDARD REQUEST FORM */
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {listBanner && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
                    listBanner.ok
                      ? "bg-emerald-950/80 border-emerald-600 text-white"
                      : "bg-red-950/90 border-red-700 text-white"
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{listBanner.message}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Cooperative
                </label>
                <select
                  value={selectedCoopCode}
                  onChange={(e) => setSelectedCoopCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                >
                  {coops.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInviteError("");
                      setInviteSuccess(null);
                      setMode("invite");
                    }}
                    className="text-xs font-bold text-amber-300 hover:underline cursor-pointer text-left"
                  >
                    My cooperative is not listed. Invite it.
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCheckInviteResult(null);
                      setCheckInviteError("");
                      setMode("check_invite");
                    }}
                    className="text-xs font-bold text-slate-300 hover:text-white underline cursor-pointer"
                  >
                    Check my invite
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Member ID in the Cooperative
                </label>
                <input
                  type="text"
                  value={memberCode}
                  onChange={(e) => setMemberCode(e.target.value)}
                  placeholder="Enter your cooperative member ID"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={memberPhone}
                  onChange={(e) => setMemberPhone(e.target.value)}
                  placeholder="e.g. 08012345678"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Quantity (1 to 50)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setQuantity(Number.isNaN(val) ? 1 : val);
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider cursor-pointer transition-colors mt-1"
              >
                {submitting
                  ? "Submitting Request..."
                  : "Submit Cooperative Request"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
