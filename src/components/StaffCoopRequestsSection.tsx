import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Lock, RefreshCw, Search, X } from "lucide-react";
import * as db from "../lib/supabase";

interface StaffCoopRequestsSectionProps {
  session: db.HiTechSession;
  onBack: () => void;
}

type ShopTab =
  | "to_check"
  | "waiting_coop"
  | "approved"
  | "to_confirm_payment"
  | "ready_to_release"
  | "done";

const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes

export default function StaffCoopRequestsSection({
  session,
  onBack,
}: StaffCoopRequestsSectionProps) {
  const isManagerOrMaster = ["manager", "master"].includes(
    (session.role || "").toLowerCase()
  );

  // Kept in React state ONLY while section is open — cleared on leave, logout, or 10m inactivity
  const [sectionPin, setSectionPin] = useState<string>("");
  const [pinInput, setPinInput] = useState<string>("");
  const [pinError, setPinError] = useState<string>("");
  const [pinChecking, setPinChecking] = useState<boolean>(false);

  const [requests, setRequests] = useState<db.ShopCoopRequestRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string>("");
  const [activeTab, setActiveTab] = useState<ShopTab>("to_check");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  // Review ("Confirm price and stock" / "Cannot supply") modal
  const [reviewTarget, setReviewTarget] = useState<{
    req: db.ShopCoopRequestRecord;
    action: "quote" | "decline";
  } | null>(null);
  const [reviewUnitPrice, setReviewUnitPrice] = useState<string>("");
  const [reviewNote, setReviewNote] = useState<string>("");
  const [reviewBusy, setReviewBusy] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string>("");

  // Confirm Payment Received modal (Manager & Master only — ALWAYS re-asks PIN)
  const [confirmPayTarget, setConfirmPayTarget] =
    useState<db.ShopCoopRequestRecord | null>(null);
  const [bankRefInput, setBankRefInput] = useState<string>("");
  const [amountReceivedInput, setAmountReceivedInput] = useState<string>("");
  const [payNoteInput, setPayNoteInput] = useState<string>("");
  const [payPinInput, setPayPinInput] = useState<string>("");
  const [payBusy, setPayBusy] = useState<boolean>(false);
  const [payError, setPayError] = useState<string>("");

  // Release Item modal (ALWAYS re-asks PIN)
  const [releaseTarget, setReleaseTarget] =
    useState<db.ShopCoopRequestRecord | null>(null);
  const [approvalCodeInput, setApprovalCodeInput] = useState<string>("");
  const [releasedToInput, setReleasedToInput] = useState<string>("");
  const [releasePinInput, setReleasePinInput] = useState<string>("");
  const [releaseBusy, setReleaseBusy] = useState<boolean>(false);
  const [releaseError, setReleaseError] = useState<string>("");

  const inactivityRef = useRef<number | null>(null);

  const clearCredentials = useCallback((notice?: string) => {
    setSectionPin("");
    setRequests([]);
    setReviewTarget(null);
    setConfirmPayTarget(null);
    setPayPinInput("");
    setReleaseTarget(null);
    setReleasePinInput("");
    if (notice) setPinError(notice);
  }, []);

  const resetInactivity = useCallback(() => {
    if (inactivityRef.current) {
      window.clearTimeout(inactivityRef.current);
      inactivityRef.current = null;
    }
    if (!sectionPin) return;
    inactivityRef.current = window.setTimeout(() => {
      clearCredentials("Locked after 10 minutes without activity. Enter your PIN to continue.");
    }, INACTIVITY_TIMEOUT_MS);
  }, [sectionPin, clearCredentials]);

  // Clear credentials on unmount or session logout
  useEffect(() => {
    return () => {
      if (inactivityRef.current) window.clearTimeout(inactivityRef.current);
    };
  }, []);

  useEffect(() => {
    if (!sectionPin) return;
    resetInactivity();
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    const onAct = () => resetInactivity();
    events.forEach((ev) => window.addEventListener(ev, onAct, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onAct));
      if (inactivityRef.current) {
        window.clearTimeout(inactivityRef.current);
        inactivityRef.current = null;
      }
    };
  }, [sectionPin, resetInactivity]);

  const fetchList = useCallback(
    async (pinToUse: string) => {
      setLoading(true);
      setLoadError("");
      try {
        const res = await db.hitechShopListCoopRequests(session.code, pinToUse, null);
        if (!res.ok) {
          setLoadError(res.message || "Could not load cooperative requests.");
          return false;
        }
        setRequests(Array.isArray(res.requests) ? res.requests : []);
        return true;
      } finally {
        setLoading(false);
      }
    },
    [session.code]
  );

  const handleUnlockSection = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");
    const enteredPin = pinInput.trim();
    setPinInput("");
    if (!enteredPin) {
      setPinError("Please enter your PIN.");
      return;
    }

    setPinChecking(true);
    try {
      const res = await db.hitechShopListCoopRequests(session.code, enteredPin, null);
      if (!res.ok) {
        setPinError(res.message || "Authentication failed.");
        return;
      }
      setSectionPin(enteredPin);
      setRequests(Array.isArray(res.requests) ? res.requests : []);
    } finally {
      setPinChecking(false);
    }
  };

  const handleLeaveSection = () => {
    clearCredentials();
    onBack();
  };

  const searchedRequests = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    if (!q) return requests;
    return requests.filter((r) => (r.request_no || "").toUpperCase().includes(q));
  }, [requests, searchQuery]);

  const grouped = useMemo(() => {
    const to_check: db.ShopCoopRequestRecord[] = [];
    const waiting_coop: db.ShopCoopRequestRecord[] = [];
    const approved: db.ShopCoopRequestRecord[] = [];
    const to_confirm_payment: db.ShopCoopRequestRecord[] = [];
    const ready_to_release: db.ShopCoopRequestRecord[] = [];
    const done: db.ShopCoopRequestRecord[] = [];

    searchedRequests.forEach((r) => {
      const st = (r.status || "").trim().toLowerCase();
      if (st === "requested") to_check.push(r);
      else if (st === "quoted") waiting_coop.push(r);
      else if (st === "approved") approved.push(r);
      else if (st === "paid_claimed") to_confirm_payment.push(r);
      else if (st === "payment_confirmed") ready_to_release.push(r);
      else done.push(r);
    });

    return {
      to_check,
      waiting_coop,
      approved,
      to_confirm_payment,
      ready_to_release,
      done,
    };
  }, [searchedRequests]);

  const tabs: { id: ShopTab; label: string; count: number }[] = [
    { id: "to_check", label: "To check", count: grouped.to_check.length },
    { id: "waiting_coop", label: "Waiting for cooperative", count: grouped.waiting_coop.length },
    { id: "approved", label: "Approved", count: grouped.approved.length },
    { id: "to_confirm_payment", label: "To confirm payment", count: grouped.to_confirm_payment.length },
    { id: "ready_to_release", label: "Ready to release", count: grouped.ready_to_release.length },
    { id: "done", label: "Done", count: grouped.done.length },
  ];

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewError("");

    const unitPriceNum = db.parseNairaNumeric(reviewUnitPrice);
    if (reviewTarget.action === "quote" && unitPriceNum <= 0) {
      setReviewError("Please enter a valid unit price.");
      return;
    }
    if (reviewTarget.action === "decline" && !reviewNote.trim()) {
      setReviewError("Please provide a reason why HiTech cannot supply this item.");
      return;
    }

    resetInactivity();
    setReviewBusy(true);
    try {
      const res = await db.hitechShopReview({
        p_code: session.code,
        p_pin: sectionPin,
        p_request_no: reviewTarget.req.request_no,
        p_action: reviewTarget.action,
        p_unit_price: reviewTarget.action === "quote" ? unitPriceNum : 0,
        p_note: reviewNote,
      });

      if (!res.ok) {
        setReviewError(res.message || "Could not submit review.");
        return;
      }

      const successText =
        reviewTarget.action === "quote" && res.amount_due !== undefined && res.amount_due !== null
          ? `${res.message || "Quote sent."} Amount due: ${db.formatNaira(res.amount_due)}`
          : res.message || "Request updated.";
      setActionNotice({ ok: true, message: successText });
      setReviewTarget(null);
      setReviewUnitPrice("");
      setReviewNote("");
      await fetchList(sectionPin);
    } finally {
      setReviewBusy(false);
    }
  };

  const handleSubmitConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmPayTarget) return;
    setPayError("");

    const enteredPin = payPinInput.trim();
    setPayPinInput("");

    if (!bankRefInput.trim()) {
      setPayError("Please enter the bank reference checked.");
      return;
    }
    const expectedDue = db.parseNairaNumeric(confirmPayTarget.amount_due);
    const receivedNum = db.parseNairaNumeric(amountReceivedInput);
    if (!receivedNum || Math.abs(receivedNum - expectedDue) > 0.01) {
      setPayError(`Amount received must match the amount due (${db.formatNaira(expectedDue)}).`);
      return;
    }
    if (!enteredPin) {
      setPayError("Please re-enter your PIN to confirm payment.");
      return;
    }

    resetInactivity();
    setPayBusy(true);
    try {
      const res = await db.hitechShopConfirmPayment({
        p_code: session.code,
        p_pin: enteredPin,
        p_request_no: confirmPayTarget.request_no,
        p_bank_ref: bankRefInput,
        p_amount_received: receivedNum,
        p_note: payNoteInput,
      });

      if (!res.ok) {
        setPayError(res.message || "Could not confirm payment.");
        return;
      }

      setActionNotice({ ok: true, message: res.message || "Payment confirmed." });
      setConfirmPayTarget(null);
      setBankRefInput("");
      setAmountReceivedInput("");
      setPayNoteInput("");
      await fetchList(sectionPin);
    } finally {
      setPayBusy(false);
    }
  };

  const handleSubmitRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseTarget) return;
    setReleaseError("");

    const enteredPin = releasePinInput.trim();
    setReleasePinInput("");

    if (!approvalCodeInput.trim()) {
      setReleaseError("Please type the approval code shown by the member.");
      return;
    }
    if (!releasedToInput.trim()) {
      setReleaseError("Please enter the name of the person collecting.");
      return;
    }
    if (!enteredPin) {
      setReleaseError("Please re-enter your PIN to release this item.");
      return;
    }

    resetInactivity();
    setReleaseBusy(true);
    try {
      const res = await db.hitechShopRelease({
        p_code: session.code,
        p_pin: enteredPin,
        p_request_no: releaseTarget.request_no,
        p_approval_code: approvalCodeInput,
        p_released_to: releasedToInput,
      });

      if (!res.ok) {
        setReleaseError(res.message || "Could not release item.");
        return;
      }

      setActionNotice({ ok: true, message: res.message || "Item released." });
      setReleaseTarget(null);
      setApprovalCodeInput("");
      setReleasedToInput("");
      await fetchList(sectionPin);
    } finally {
      setReleaseBusy(false);
    }
  };

  const visibleList = grouped[activeTab];

  return (
    <div className="p-4 bg-slate-900 rounded-xl border-2 border-slate-700 text-white flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-slate-700 pb-3">
        <div>
          <h4 className="font-black text-sm text-white uppercase tracking-wide">
            Cooperative Requests
          </h4>
          <p className="text-[11px] text-slate-300 font-mono">
            {session.name} ({session.code}) • {session.role}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLeaveSection}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>

      {!sectionPin ? (
        <form onSubmit={handleUnlockSection} className="flex flex-col gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Lock className="w-4 h-4 text-red-400" />
            <span>Enter your PIN to open Cooperative requests</span>
          </div>
          <p className="text-[11px] font-mono text-slate-300">
            Staff ID: <strong className="text-white">{session.code}</strong>
          </p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value);
              setPinError("");
            }}
            placeholder="Enter your PIN"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest text-center outline-none"
            style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            required
          />
          {pinError && (
            <div className="p-2.5 rounded-lg bg-red-950/90 border border-red-700 text-white text-xs">
              {pinError}
            </div>
          )}
          <button
            type="submit"
            disabled={pinChecking}
            className="w-full py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase cursor-pointer"
          >
            {pinChecking ? "Checking..." : "Open Cooperative Requests"}
          </button>
        </form>
      ) : (
        <>
          {/* Search + Refresh */}
          <div className="flex gap-2 items-center">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  resetInactivity();
                  setSearchQuery(e.target.value);
                }}
                placeholder="Search request number..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-mono uppercase outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                resetInactivity();
                fetchList(sectionPin);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          </div>

          {actionNotice && (
            <div
              className={`p-3 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                actionNotice.ok
                  ? "bg-emerald-950/90 border-emerald-700 text-white"
                  : "bg-red-950/90 border-red-700 text-white"
              }`}
            >
              <span>{actionNotice.message}</span>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                className="text-white font-bold px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {loadError && (
            <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{loadError}</span>
            </div>
          )}

          {/* 6 Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    resetInactivity();
                    setActiveTab(tab.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 border cursor-pointer ${
                    isActive
                      ? "bg-[#dc2626] border-white text-white"
                      : "bg-slate-950 border-slate-700 text-slate-200 hover:bg-slate-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className="px-1.5 py-0.5 rounded-full text-[9px] font-black"
                    style={{
                      backgroundColor: isActive ? "#ffffff" : "#1e293b",
                      color: isActive ? "#0f172a" : "#ffffff",
                    }}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Request List (approval_code is NEVER displayed anywhere here) */}
          {loading ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-white">
              Loading requests...
            </div>
          ) : visibleList.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-300">
              No requests in this tab.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visibleList.map((req) => {
                const st = (req.status || "").trim().toLowerCase();
                return (
                  <div
                    key={req.request_no}
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    className="p-3.5 rounded-xl border-2 border-slate-300 flex flex-col gap-2 text-xs text-black"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5">
                      <span className="font-mono font-black text-black">{req.request_no}</span>
                      <span className="px-2 py-0.5 rounded bg-[#1a2a4a] text-white text-[10px] font-bold uppercase">
                        {req.status}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 text-black">
                      <div>
                        <strong>Item:</strong> {req.product_name || "—"} × {req.quantity ?? 1}
                      </div>
                      <div>
                        <strong>Price Customer Saw:</strong> {db.formatNaira(req.quoted_unit_price)}
                      </div>
                      {req.confirmed_unit_price !== null && req.confirmed_unit_price !== undefined && (
                        <div>
                          <strong>Confirmed Unit Price:</strong>{" "}
                          {db.formatNaira(req.confirmed_unit_price)}
                        </div>
                      )}
                      {req.amount_due !== null && req.amount_due !== undefined && (
                        <div>
                          <strong>Amount Due:</strong> {db.formatNaira(req.amount_due)}
                        </div>
                      )}
                      <div>
                        <strong>Cooperative:</strong> {req.cooperative || "—"}
                      </div>
                      <div>
                        <strong>Member:</strong> {req.member_name || "—"} ({req.member_code || "—"}) •{" "}
                        {req.member_phone || "—"}
                      </div>
                      {isManagerOrMaster &&
                        req.platform_fee !== null &&
                        req.platform_fee !== undefined && (
                          <div>
                            <strong>Platform fee:</strong> {db.formatNaira(req.platform_fee)}
                          </div>
                        )}
                      {req.payment_ref && (
                        <div>
                          <strong>Payment Ref:</strong> <span className="font-mono">{req.payment_ref}</span>
                        </div>
                      )}
                      {req.bank_ref && (
                        <div>
                          <strong>Bank Ref:</strong> <span className="font-mono">{req.bank_ref}</span>
                        </div>
                      )}
                      {req.released_to && (
                        <div>
                          <strong>Released to:</strong> {req.released_to}
                        </div>
                      )}
                      {req.decline_reason && (
                        <div className="text-red-600 font-semibold">
                          <strong>Reason / Note:</strong> {req.decline_reason}
                        </div>
                      )}
                    </div>

                    {/* Requested -> Confirm price and stock / Cannot supply */}
                    {st === "requested" && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => {
                            resetInactivity();
                            setReviewError("");
                            const initPrice = db.parseNairaNumeric(req.quoted_unit_price);
                            setReviewUnitPrice(initPrice ? String(initPrice) : "");
                            setReviewNote("");
                            setReviewTarget({ req, action: "quote" });
                          }}
                          className="py-2 px-2.5 rounded-lg bg-[#1a2a4a] hover:bg-slate-800 text-white font-black text-[11px] uppercase cursor-pointer"
                        >
                          Confirm price and stock
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            resetInactivity();
                            setReviewError("");
                            setReviewUnitPrice("");
                            setReviewNote("");
                            setReviewTarget({ req, action: "decline" });
                          }}
                          className="py-2 px-2.5 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-[11px] uppercase cursor-pointer"
                        >
                          Cannot supply
                        </button>
                      </div>
                    )}

                    {/* Paid claimed -> Managers/Masters confirm payment; Staff see note */}
                    {st === "paid_claimed" && (
                      <div className="pt-2 border-t border-slate-200">
                        {isManagerOrMaster ? (
                          <button
                            type="button"
                            onClick={() => {
                              resetInactivity();
                              setPayError("");
                              setBankRefInput(req.payment_ref || "");
                              const dueNum = db.parseNairaNumeric(req.amount_due);
                              setAmountReceivedInput(dueNum ? String(dueNum) : "");
                              setPayNoteInput("");
                              setPayPinInput("");
                              setConfirmPayTarget(req);
                            }}
                            className="w-full py-2.5 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs uppercase cursor-pointer"
                          >
                            Confirm payment received
                          </button>
                        ) : (
                          <p className="text-xs font-bold text-red-600">
                            A manager must confirm this payment
                          </p>
                        )}
                      </div>
                    )}

                    {/* Payment confirmed -> Release item */}
                    {st === "payment_confirmed" && (
                      <div className="pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => {
                            resetInactivity();
                            setReleaseError("");
                            setApprovalCodeInput("");
                            setReleasedToInput("");
                            setReleasePinInput("");
                            setReleaseTarget(req);
                          }}
                          className="w-full py-2.5 px-3 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-xs uppercase cursor-pointer"
                        >
                          Release item
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Confirm Price & Stock / Cannot Supply Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">
                {reviewTarget.action === "quote"
                  ? "Confirm Price and Stock"
                  : "Cannot Supply"}{" "}
                ({reviewTarget.req.request_no})
              </h4>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="flex flex-col gap-3">
              {reviewTarget.action === "quote" && (
                <div>
                  <label className="block text-[11px] font-bold uppercase text-white mb-1">
                    Confirmed Unit Price (₦) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={reviewUnitPrice}
                    onChange={(e) => setReviewUnitPrice(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                    style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  {reviewTarget.action === "decline" ? "Reason *" : "Note (Optional)"}
                </label>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={
                    reviewTarget.action === "decline"
                      ? "Why cannot HiTech supply this item?"
                      : "Optional stock/quote note"
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required={reviewTarget.action === "decline"}
                />
              </div>

              {reviewError && <p className="text-xs text-red-400 font-semibold">{reviewError}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={reviewBusy}
                  className={`flex-1 py-2.5 rounded-xl text-white font-black text-xs uppercase cursor-pointer ${
                    reviewTarget.action === "quote"
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-[#dc2626] hover:bg-[#b91c1c]"
                  }`}
                >
                  {reviewBusy
                    ? "Saving..."
                    : reviewTarget.action === "quote"
                    ? "Send Quote"
                    : "Mark Cannot Supply"}
                </button>
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Payment Received Modal (re-asks PIN) */}
      {confirmPayTarget && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">
                Confirm Payment Received ({confirmPayTarget.request_no})
              </h4>
              <button
                type="button"
                onClick={() => {
                  setConfirmPayTarget(null);
                  setPayPinInput("");
                }}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitConfirmPayment} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Bank Reference Checked *
                </label>
                <input
                  type="text"
                  value={bankRefInput}
                  onChange={(e) => setBankRefInput(e.target.value)}
                  placeholder="Enter bank transfer reference"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Amount Received (Due: {db.formatNaira(confirmPayTarget.amount_due)}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={amountReceivedInput}
                  onChange={(e) => setAmountReceivedInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={payNoteInput}
                  onChange={(e) => setPayNoteInput(e.target.value)}
                  placeholder="Optional note"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-amber-300 mb-1">
                  Re-enter Your PIN ({session.code}) *
                </label>
                <input
                  type="password"
                  value={payPinInput}
                  onChange={(e) => setPayPinInput(e.target.value)}
                  placeholder="Enter your PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              {payError && <p className="text-xs text-red-400 font-semibold">{payError}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={payBusy}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase cursor-pointer"
                >
                  {payBusy ? "Confirming..." : "Confirm Payment"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmPayTarget(null);
                    setPayPinInput("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Release Item Modal (re-asks PIN) */}
      {releaseTarget && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">
                Release Item ({releaseTarget.request_no})
              </h4>
              <button
                type="button"
                onClick={() => {
                  setReleaseTarget(null);
                  setReleasePinInput("");
                }}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRelease} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Approval Code Shown by Member *
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={approvalCodeInput}
                  onChange={(e) => setApprovalCodeInput(e.target.value.toUpperCase())}
                  placeholder="Type approval code"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Name of Person Collecting *
                </label>
                <input
                  type="text"
                  value={releasedToInput}
                  onChange={(e) => setReleasedToInput(e.target.value)}
                  placeholder="Full name of collector"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-amber-300 mb-1">
                  Re-enter Your PIN ({session.code}) *
                </label>
                <input
                  type="password"
                  value={releasePinInput}
                  onChange={(e) => setReleasePinInput(e.target.value)}
                  placeholder="Enter your PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              {releaseError && (
                <p className="text-xs text-red-400 font-semibold">{releaseError}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={releaseBusy}
                  className="flex-1 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-xs uppercase cursor-pointer"
                >
                  {releaseBusy ? "Releasing..." : "Confirm Release"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReleaseTarget(null);
                    setReleasePinInput("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
