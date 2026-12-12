import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Key,
  LogOut,
  RefreshCw,
  X,
} from "lucide-react";
import * as db from "../lib/supabase";
import LockoutCountdownBanner, { useLockoutRemainingSeconds } from "./LockoutCountdownBanner";

interface CooperativeDeskProps {
  onClose: () => void;
}

type DeskTab = "waiting_hitech" | "waiting_me" | "approved" | "paid" | "finished";

const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export default function CooperativeDesk({ onClose }: CooperativeDeskProps) {
  // React state ONLY — never stored in localStorage or sessionStorage
  const [coopSession, setCoopSession] = useState<db.CoopDeskSession | null>(null);
  const [coopPinInMemory, setCoopPinInMemory] = useState<string>("");

  // Login form state
  const [loginCode, setLoginCode] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isLocked, setIsLocked] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const lockRemaining = useLockoutRemainingSeconds(lockedUntil, () => {
    setLockedUntil(null);
    setIsLocked(false);
  });

  // Requests state
  const [requests, setRequests] = useState<db.CoopDeskRequestRecord[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState("");
  const [activeTab, setActiveTab] = useState<DeskTab>("waiting_hitech");
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; message: string } | null>(null);

  // Approve / Decline dialog
  const [decideTarget, setDecideTarget] = useState<{
    req: db.CoopDeskRequestRecord;
    decision: "approve" | "decline";
  } | null>(null);
  const [decideOfficerName, setDecideOfficerName] = useState("");
  const [decideNote, setDecideNote] = useState("");
  const [decideBusy, setDecideBusy] = useState(false);
  const [decideError, setDecideError] = useState("");

  // Approval confirmation banner (shown immediately after Approve)
  const [approvedResult, setApprovedResult] = useState<{
    request_no: string;
    approval_code: string;
    pay_by: string;
    message?: string;
  } | null>(null);

  // "I have paid HiTech" dialog
  const [paidTarget, setPaidTarget] = useState<db.CoopDeskRequestRecord | null>(null);
  const [paidOfficerName, setPaidOfficerName] = useState("");
  const [paidRef, setPaidRef] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [paidBusy, setPaidBusy] = useState(false);
  const [paidError, setPaidError] = useState("");

  // Change PIN modal
  const [showChangePin, setShowChangePin] = useState(false);
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [changePinBusy, setChangePinBusy] = useState(false);
  const [changePinError, setChangePinError] = useState("");

  // HiTech payment details for approved requests ONLY (React state only)
  const [payDetailsMap, setPayDetailsMap] = useState<
    Record<string, { loading: boolean; res?: db.CoopPayDetailsResult }>
  >({});

  const inactivityTimerRef = useRef<number | null>(null);

  const clearAuthState = useCallback((reasonMessage?: string) => {
    setCoopSession(null);
    setCoopPinInMemory("");
    setRequests([]);
    setPayDetailsMap({});
    setApprovedResult(null);
    setDecideTarget(null);
    setPaidTarget(null);
    setShowChangePin(false);
    setOldPin("");
    setNewPin("");
    setConfirmNewPin("");
    if (reasonMessage) {
      setLoginError(reasonMessage);
    }
  }, []);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current) {
      window.clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
    if (!coopSession) return;
    inactivityTimerRef.current = window.setTimeout(() => {
      clearAuthState("Signed out after 15 minutes of inactivity.");
    }, INACTIVITY_TIMEOUT_MS);
  }, [coopSession, clearAuthState]);

  useEffect(() => {
    if (!coopSession) {
      if (inactivityTimerRef.current) {
        window.clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      return;
    }
    resetInactivityTimer();
    const events = ["pointerdown", "keydown", "scroll", "touchstart"];
    const onActivity = () => resetInactivityTimer();
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, onActivity));
      if (inactivityTimerRef.current) {
        window.clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
    };
  }, [coopSession, resetInactivityTimer]);

  const fetchRequests = useCallback(
    async (code: string, pin: string) => {
      setLoadingRequests(true);
      setRequestsError("");
      setPayDetailsMap({});
      try {
        const res = await db.hitechCoopListRequests(code, pin);
        if (!res.ok) {
          setRequestsError(res.message || "Could not load cooperative requests.");
          return;
        }
        setRequests(Array.isArray(res.requests) ? res.requests : []);
      } finally {
        setLoadingRequests(false);
      }
    },
    []
  );

  // Load HiTech payment details ONLY for approved requests (never before approval)
  useEffect(() => {
    if (!coopSession || !coopPinInMemory) return;
    const approvedReqs = requests.filter(
      (r) => (r.status || "").trim().toLowerCase() === "approved"
    );
    approvedReqs.forEach((req) => {
      if (payDetailsMap[req.request_no]) return;
      setPayDetailsMap((prev) => ({
        ...prev,
        [req.request_no]: { loading: true },
      }));
      db.hitechCoopPayDetails({
        p_coop_code: coopSession.code,
        p_pin: coopPinInMemory,
        p_request_no: req.request_no,
      }).then((res) => {
        setPayDetailsMap((prev) => ({
          ...prev,
          [req.request_no]: { loading: false, res },
        }));
      });
    });
  }, [requests, coopSession, coopPinInMemory, payDetailsMap]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    const code = loginCode.trim().toUpperCase();
    const pin = loginPin.trim();
    setLoginPin("");

    if (!code || !pin) {
      setLoginError("Please enter your cooperative code and PIN.");
      return;
    }

    setLoginLoading(true);
    try {
      const res = await db.hitechCoopLogin(code, pin);
      if (!res.ok) {
        setLoginError(db.formatConnectionErrorMessage(res.message, "Invalid cooperative code or PIN."));
        setIsLocked(Boolean(res.locked));
        setLockedUntil(res.locked ? res.locked_until || null : null);
        return;
      }

      const sessionObj: db.CoopDeskSession = {
        id: res.id || "",
        code: res.code || code,
        name: res.name || code,
      };
      setCoopSession(sessionObj);
      setCoopPinInMemory(pin);
      setLoginCode("");
      setLoginError("");
      setIsLocked(false);
      setLockedUntil(null);
      await fetchRequests(sessionObj.code, pin);
    } catch (err: any) {
      setLoginError(db.formatConnectionErrorMessage(err?.message, "Cannot reach the server. Check your connection."));
      setIsLocked(false);
      setLockedUntil(null);
    } finally {
      setLoginLoading(false);
    }
  };

  const grouped = useMemo(() => {
    const waiting_hitech: db.CoopDeskRequestRecord[] = [];
    const waiting_me: db.CoopDeskRequestRecord[] = [];
    const approved: db.CoopDeskRequestRecord[] = [];
    const paid: db.CoopDeskRequestRecord[] = [];
    const finished: db.CoopDeskRequestRecord[] = [];

    requests.forEach((r) => {
      const st = (r.status || "").trim().toLowerCase();
      if (st === "requested") waiting_hitech.push(r);
      else if (st === "quoted") waiting_me.push(r);
      else if (st === "approved") approved.push(r);
      else if (st === "paid_claimed" || st === "payment_confirmed") paid.push(r);
      else finished.push(r);
    });

    return { waiting_hitech, waiting_me, approved, paid, finished };
  }, [requests]);

  const handleDecideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decideTarget || !coopSession) return;
    setDecideError("");

    if (!decideOfficerName.trim()) {
      setDecideError("Officer name is required.");
      return;
    }
    if (decideTarget.decision === "decline" && !decideNote.trim()) {
      setDecideError("A note/reason is required to decline.");
      return;
    }

    resetInactivityTimer();
    setDecideBusy(true);
    try {
      const res = await db.hitechCoopDecide({
        p_coop_code: coopSession.code,
        p_pin: coopPinInMemory,
        p_request_no: decideTarget.req.request_no,
        p_decision: decideTarget.decision,
        p_officer_name: decideOfficerName,
        p_note: decideNote,
      });

      if (!res.ok) {
        setDecideError(res.message || "Could not submit decision.");
        return;
      }

      const wasApprove = decideTarget.decision === "approve";
      const reqNo = decideTarget.req.request_no;
      setDecideTarget(null);
      setDecideOfficerName("");
      setDecideNote("");

      if (wasApprove) {
        setApprovedResult({
          request_no: reqNo,
          approval_code: res.approval_code || "",
          pay_by: res.pay_by || "",
          message: res.message,
        });
      } else {
        setActionNotice({ ok: true, message: res.message || "Request declined." });
      }

      await fetchRequests(coopSession.code, coopPinInMemory);
    } finally {
      setDecideBusy(false);
    }
  };

  const handleMarkPaidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidTarget || !coopSession) return;
    setPaidError("");

    if (!paidOfficerName.trim()) {
      setPaidError("Officer name is required.");
      return;
    }
    if (!paidRef.trim()) {
      setPaidError("Bank transfer reference is required.");
      return;
    }

    const expectedAmount = db.parseNairaNumeric(paidTarget.amount);
    const enteredAmount = db.parseNairaNumeric(paidAmount);
    if (!enteredAmount || Math.abs(enteredAmount - expectedAmount) > 0.01) {
      setPaidError(
        `Amount must match the exact amount due (${db.formatNaira(expectedAmount)}).`
      );
      return;
    }

    resetInactivityTimer();
    setPaidBusy(true);
    try {
      const res = await db.hitechCoopMarkPaid({
        p_coop_code: coopSession.code,
        p_pin: coopPinInMemory,
        p_request_no: paidTarget.request_no,
        p_officer_name: paidOfficerName,
        p_payment_ref: paidRef,
        p_amount: enteredAmount,
      });

      if (!res.ok) {
        setPaidError(res.message || "Could not record payment.");
        return;
      }

      setPaidTarget(null);
      setPaidOfficerName("");
      setPaidRef("");
      setPaidAmount("");
      setActionNotice({ ok: true, message: res.message || "Payment claim recorded." });
      await fetchRequests(coopSession.code, coopPinInMemory);
    } finally {
      setPaidBusy(false);
    }
  };

  const handleChangePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coopSession) return;
    setChangePinError("");

    if (!oldPin.trim() || !newPin.trim() || !confirmNewPin.trim()) {
      setChangePinError("Please fill all PIN fields.");
      return;
    }
    if (newPin.trim() !== confirmNewPin.trim()) {
      setChangePinError("New PIN entries do not match.");
      return;
    }

    const oldVal = oldPin.trim();
    const newVal = newPin.trim();
    setOldPin("");
    setNewPin("");
    setConfirmNewPin("");

    resetInactivityTimer();
    setChangePinBusy(true);
    try {
      const res = await db.hitechCoopChangePin(coopSession.code, oldVal, newVal);
      if (!res.ok) {
        setChangePinError(res.message || "Could not change PIN.");
        return;
      }
      setCoopPinInMemory(newVal);
      setShowChangePin(false);
      setActionNotice({ ok: true, message: res.message || "PIN updated." });
    } finally {
      setChangePinBusy(false);
    }
  };

  const tabDefinitions: { id: DeskTab; label: string; count: number }[] = [
    { id: "waiting_hitech", label: "Waiting for HiTech", count: grouped.waiting_hitech.length },
    { id: "waiting_me", label: "Waiting for me", count: grouped.waiting_me.length },
    { id: "approved", label: "Approved, to pay", count: grouped.approved.length },
    { id: "paid", label: "Paid", count: grouped.paid.length },
    { id: "finished", label: "Finished", count: grouped.finished.length },
  ];

  const activeList = grouped[activeTab];

  return (
    <div className="fixed inset-0 z-[2500] w-full h-[100dvh] max-h-[100dvh] overflow-y-auto bg-slate-950 text-white flex flex-col font-sans">
      <div className="w-full max-w-lg mx-auto flex flex-col min-h-full bg-slate-900 border-x border-slate-800 shadow-2xl">
        {/* Header */}
        <header className="sticky top-0 z-20 bg-[#1a2a4a] border-b-2 border-slate-700 px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Building2 className="w-5 h-5 text-white shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-black uppercase tracking-wider text-white truncate">
                Cooperative Desk
              </h2>
              {coopSession && (
                <p className="text-[11px] font-mono text-slate-200 truncate">
                  {coopSession.name} ({coopSession.code})
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearAuthState();
              onClose();
            }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
            aria-label="Close Cooperative Desk"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-4 flex-1 flex flex-col gap-4 pb-10">
          {!coopSession ? (
            /* Login Screen */
            <form
              onSubmit={handleLogin}
              className="p-5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col gap-4 mt-4"
            >
              <div>
                <h3 className="text-base font-black uppercase text-white">
                  Cooperative Officer Sign In
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  Enter your cooperative code and PIN to review member requests.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  Cooperative Code
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={loginCode}
                  onChange={(e) => {
                    setLoginCode(e.target.value.toUpperCase());
                    setLoginError("");
                  }}
                  placeholder="e.g. SMBO"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm font-mono uppercase outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                  PIN
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={loginPin}
                  onChange={(e) => {
                    setLoginPin(e.target.value);
                    setLoginError("");
                  }}
                  placeholder="Enter cooperative PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-3 text-base font-mono tracking-widest text-center outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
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
              ) : (
                loginError && (
                  <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )
              )}

              <button
                type="submit"
                disabled={loginLoading || lockRemaining > 0}
                className="w-full py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
              >
                {loginLoading ? "Verifying..." : lockRemaining > 0 ? "Locked" : "Open Cooperative Desk →"}
              </button>
            </form>
          ) : (
            /* Logged-in Cooperative Workspace */
            <>
              {/* Top Controls */}
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetInactivityTimer();
                    fetchRequests(coopSession.code, coopPinInMemory);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? "animate-spin" : ""}`} />
                  <span>Refresh</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetInactivityTimer();
                      setChangePinError("");
                      setShowChangePin(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Key className="w-3.5 h-3.5" />
                    <span>Change my PIN</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => clearAuthState()}
                    className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/60 text-red-300 border border-red-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log out</span>
                  </button>
                </div>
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

              {/* Post-Approve Big Approval Code Banner */}
              {approvedResult && (
                <div className="p-4 rounded-2xl bg-emerald-950 border-2 border-emerald-500 text-white flex flex-col gap-2 text-center shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Approved ({approvedResult.request_no})
                    </span>
                    <button
                      type="button"
                      onClick={() => setApprovedResult(null)}
                      className="text-xs text-slate-300 hover:text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  {approvedResult.message && (
                    <p className="text-xs text-slate-200">{approvedResult.message}</p>
                  )}
                  <div className="py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Approval Code
                    </p>
                    <p className="text-3xl font-black font-mono tracking-widest text-white select-all mt-1">
                      {approvedResult.approval_code}
                    </p>
                  </div>
                  <p className="text-xs font-bold text-white">
                    Give this code to your member. They need it to collect the item.
                  </p>
                  {approvedResult.pay_by && (
                    <p className="text-xs font-mono text-emerald-200">
                      Pay-by date: <strong>{approvedResult.pay_by}</strong>
                    </p>
                  )}
                </div>
              )}

              {/* Tabs — Waiting for HiTech shown first */}
              <div className="flex flex-wrap gap-1.5">
                {tabDefinitions.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        resetInactivityTimer();
                        setActiveTab(tab.id);
                      }}
                      className={`px-3 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wide flex items-center gap-1.5 border cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#dc2626] border-white text-white"
                          : "bg-slate-950 border-slate-700 text-slate-200 hover:bg-slate-800"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px] font-black"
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

              {requestsError && (
                <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{requestsError}</span>
                </div>
              )}

              {/* Requests List */}
              {loadingRequests ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-white">
                  Loading cooperative requests...
                </div>
              ) : activeList.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-300">
                  No requests in this tab.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {activeList.map((req) => {
                    const st = (req.status || "").trim().toLowerCase();
                    return (
                      <div
                        key={req.request_no}
                        style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                        className="p-4 rounded-xl border-2 border-slate-300 flex flex-col gap-2.5 shadow-sm text-black"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                          <span className="text-xs font-mono font-black text-black">
                            {req.request_no}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#1a2a4a] text-white text-[10px] font-bold uppercase">
                            {req.status}
                          </span>
                        </div>

                        <div className="text-xs flex flex-col gap-1 text-black">
                          <div>
                            <strong>Member:</strong> {req.member_name || "—"} (ID: {req.member_code || "—"})
                          </div>
                          <div>
                            <strong>Phone:</strong> {req.member_phone || "—"}
                          </div>
                          <div>
                            <strong>Item:</strong> {req.product_name || "—"} × {req.quantity ?? 1}
                          </div>
                          <div>
                            <strong>Amount:</strong> {db.formatNaira(req.amount)}
                            {req.amount_confirmed === false && (
                              <span className="ml-1 text-[11px] font-bold text-red-600">
                                (Price not yet confirmed by HiTech)
                              </span>
                            )}
                          </div>
                          {req.quote_valid_until && (
                            <div>
                              <strong>Quote valid until:</strong> {req.quote_valid_until}
                            </div>
                          )}
                          {req.pay_by && (
                            <div>
                              <strong>Pay by:</strong> {req.pay_by}
                            </div>
                          )}
                          {req.decline_reason && (
                            <div className="text-red-600 font-semibold">
                              <strong>Note / Reason:</strong> {req.decline_reason}
                            </div>
                          )}
                          {req.approval_code && (
                            <div className="mt-1 p-2.5 rounded-lg bg-[#1a2a4a] text-white text-center">
                              <span className="text-[10px] uppercase tracking-wider block text-slate-300">
                                Approval Code
                              </span>
                              <span className="text-xl font-black font-mono tracking-widest select-all">
                                {req.approval_code}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Actions for quoted requests */}
                        {st === "quoted" && (
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                            <button
                              type="button"
                              onClick={() => {
                                resetInactivityTimer();
                                setDecideError("");
                                setDecideOfficerName("");
                                setDecideNote("");
                                setDecideTarget({ req, decision: "approve" });
                              }}
                              className="py-2.5 px-3 rounded-lg bg-[#1a2a4a] hover:bg-slate-800 text-white font-black text-xs uppercase cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                resetInactivityTimer();
                                setDecideError("");
                                setDecideOfficerName("");
                                setDecideNote("");
                                setDecideTarget({ req, decision: "decline" });
                              }}
                              className="py-2.5 px-3 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-xs uppercase cursor-pointer"
                            >
                              Decline
                            </button>
                          </div>
                        )}

                        {/* Bank transfer box + I have paid HiTech button on approved requests */}
                        {st === "approved" && (() => {
                          const payEntry = payDetailsMap[req.request_no];
                          const details = payEntry?.res;
                          const hasBankDetails = Boolean(
                            details?.ok &&
                              (details.bank_name ||
                                details.account_name ||
                                details.account_number)
                          );
                          const transferRef =
                            details?.reference ||
                            details?.payment_ref ||
                            req.request_no;
                          const amountToPay =
                            details?.amount !== undefined &&
                            details?.amount !== null
                              ? details.amount
                              : req.amount;

                          return (
                            <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
                              <div className="p-3 rounded-lg bg-slate-100 border border-slate-300 text-black text-xs flex flex-col gap-1">
                                <p className="font-black text-black">
                                  Pay HiTech by bank transfer to:
                                </p>
                                {payEntry?.loading ? (
                                  <p className="text-black mt-0.5">
                                    Loading payment details...
                                  </p>
                                ) : hasBankDetails && details ? (
                                  <div className="flex flex-col gap-1 mt-1 text-black">
                                    <div>
                                      <strong>Bank:</strong>{" "}
                                      <span>{details.bank_name || "—"}</span>
                                    </div>
                                    <div>
                                      <strong>Account name:</strong>{" "}
                                      <span>{details.account_name || "—"}</span>
                                    </div>
                                    <div>
                                      <strong>Account number:</strong>{" "}
                                      <span className="font-mono font-black select-all">
                                        {details.account_number || "—"}
                                      </span>
                                    </div>
                                    <div>
                                      <strong>Amount:</strong>{" "}
                                      <span className="font-mono font-black">
                                        {db.formatNaira(amountToPay)}
                                      </span>
                                    </div>
                                    <div className="mt-1 p-2 rounded bg-[#1a2a4a] text-white font-mono text-[11px] font-bold">
                                      Write this reference on the transfer:{" "}
                                      <span className="select-all text-amber-300">
                                        {transferRef}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-black mt-0.5">
                                    {details?.message ||
                                      "HiTech will give you its payment details. They will appear here soon."}
                                  </p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  resetInactivityTimer();
                                  setPaidError("");
                                  setPaidOfficerName("");
                                  setPaidRef("");
                                  const amt = db.parseNairaNumeric(amountToPay);
                                  setPaidAmount(amt ? String(amt) : "");
                                  setPaidTarget(req);
                                }}
                                className="w-full py-2.5 px-3 rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-xs uppercase cursor-pointer"
                              >
                                I have paid HiTech
                              </button>

                              <p className="text-[11px] text-slate-700 leading-snug pt-0.5">
                                Repayment between the member and the cooperative is their own arrangement. HiTech is not a party to it.
                              </p>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Approve / Decline Dialog */}
      {decideTarget && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">
                {decideTarget.decision === "approve" ? "Approve Request" : "Decline Request"} (
                {decideTarget.req.request_no})
              </h4>
              <button
                type="button"
                onClick={() => setDecideTarget(null)}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDecideSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Officer Name *
                </label>
                <input
                  type="text"
                  value={decideOfficerName}
                  onChange={(e) => setDecideOfficerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  {decideTarget.decision === "decline" ? "Reason / Note *" : "Note (Optional)"}
                </label>
                <textarea
                  rows={2}
                  value={decideNote}
                  onChange={(e) => setDecideNote(e.target.value)}
                  placeholder={
                    decideTarget.decision === "decline"
                      ? "Why is this request declined?"
                      : "Optional note"
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required={decideTarget.decision === "decline"}
                />
              </div>

              {decideError && (
                <p className="text-xs text-red-400 font-semibold">{decideError}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={decideBusy}
                  className={`flex-1 py-2.5 rounded-xl text-white font-black text-xs uppercase cursor-pointer ${
                    decideTarget.decision === "approve"
                      ? "bg-emerald-600 hover:bg-emerald-500"
                      : "bg-[#dc2626] hover:bg-[#b91c1c]"
                  }`}
                >
                  {decideBusy
                    ? "Submitting..."
                    : decideTarget.decision === "approve"
                    ? "Confirm Approve"
                    : "Confirm Decline"}
                </button>
                <button
                  type="button"
                  onClick={() => setDecideTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* I Have Paid HiTech Dialog */}
      {paidTarget && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">
                I Have Paid HiTech ({paidTarget.request_no})
              </h4>
              <button
                type="button"
                onClick={() => setPaidTarget(null)}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleMarkPaidSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Officer Name *
                </label>
                <input
                  type="text"
                  value={paidOfficerName}
                  onChange={(e) => setPaidOfficerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Bank Transfer Reference *
                </label>
                <input
                  type="text"
                  value={paidRef}
                  onChange={(e) => setPaidRef(e.target.value)}
                  placeholder="Enter transfer reference"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Amount Due ({db.formatNaira(paidTarget.amount)}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              {paidError && <p className="text-xs text-red-400 font-semibold">{paidError}</p>}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={paidBusy}
                  className="flex-1 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-xs uppercase cursor-pointer"
                >
                  {paidBusy ? "Saving..." : "Submit Payment Notice"}
                </button>
                <button
                  type="button"
                  onClick={() => setPaidTarget(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change PIN Modal */}
      {showChangePin && (
        <div className="fixed inset-0 z-[2700] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-black uppercase">Change Cooperative PIN</h4>
              <button
                type="button"
                onClick={() => setShowChangePin(false)}
                className="p-1 rounded bg-slate-800 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePinSubmit} className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Old PIN
                </label>
                <input
                  type="password"
                  value={oldPin}
                  onChange={(e) => setOldPin(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  New PIN
                </label>
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-white mb-1">
                  Confirm New PIN
                </label>
                <input
                  type="password"
                  value={confirmNewPin}
                  onChange={(e) => setConfirmNewPin(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono tracking-widest outline-none"
                  style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                  required
                />
              </div>

              {changePinError && (
                <p className="text-xs text-red-400 font-semibold">{changePinError}</p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={changePinBusy}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-black text-xs uppercase cursor-pointer"
                >
                  {changePinBusy ? "Updating..." : "Update PIN"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowChangePin(false)}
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
