import React, { useState } from "react";
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle,
  Key,
  Percent,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import * as db from "../lib/supabase";
import AdminReAuthDialog from "./AdminReAuthDialog";

interface ManagerCooperativesSectionProps {
  session: db.HiTechSession;
  onBack: () => void;
}

type PendingCoopAction =
  | { type: "list" }
  | {
      type: "add";
      code: string;
      name: string;
      reg_number: string;
      contact_name: string;
      contact_phone: string;
      pin: string;
    }
  | {
      type: "set_status";
      coopCode: string;
      coopName: string;
      status: "verified" | "suspended";
    }
  | {
      type: "set_pin";
      coopCode: string;
      coopName: string;
      newPin: string;
    }
  | {
      type: "set_terms";
      coopCode: string;
      coopName: string;
      discountPct: number;
      serviceChargePct: number;
      platformFeePct: number;
    };

export default function ManagerCooperativesSection({
  session,
  onBack,
}: ManagerCooperativesSectionProps) {
  const roleLower = (session.role || "").toLowerCase();
  const isAuthorized = ["manager", "master"].includes(roleLower);
  const isMaster = roleLower === "master";

  const [coops, setCoops] = useState<db.AdminCoopRecord[]>([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Add cooperative form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [addCode, setAddCode] = useState("");
  const [addName, setAddName] = useState("");
  const [addRegNumber, setAddRegNumber] = useState("");
  const [addContactName, setAddContactName] = useState("");
  const [addContactPhone, setAddContactPhone] = useState("");
  const [addPin, setAddPin] = useState("");
  const [addPinConfirm, setAddPinConfirm] = useState("");

  // Reset cooperative PIN panel state
  const [pinTarget, setPinTarget] = useState<db.AdminCoopRecord | null>(null);
  const [newCoopPin, setNewCoopPin] = useState("");
  const [confirmCoopPin, setConfirmCoopPin] = useState("");

  // Set percentages panel state (Master only)
  const [termsTarget, setTermsTarget] = useState<db.AdminCoopRecord | null>(null);
  const [discountPctInput, setDiscountPctInput] = useState("");
  const [serviceChargePctInput, setServiceChargePctInput] = useState("");
  const [platformFeePctInput, setPlatformFeePctInput] = useState("");

  // Re-authentication prompt state
  const [pendingAction, setPendingAction] = useState<PendingCoopAction | null>(
    null
  );

  if (!isAuthorized) {
    return (
      <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-3 text-slate-100">
        <div className="flex justify-between items-center border-b border-slate-800 pb-2">
          <h4 className="font-bold text-[13px] text-white uppercase">
            Cooperatives
          </h4>
          <button
            type="button"
            onClick={onBack}
            className="text-[10px] font-bold text-[var(--yl)] uppercase hover:underline cursor-pointer"
          >
            ← Back
          </button>
        </div>
        <p className="text-xs text-red-300">
          Only Managers and Masters can manage cooperatives.
        </p>
      </div>
    );
  }

  const getReAuthTitle = (action: PendingCoopAction | null): string => {
    if (!action) return "Confirm Action";
    switch (action.type) {
      case "list":
        return "Load Cooperatives List";
      case "add":
        return `Add Cooperative (${action.name})`;
      case "set_status":
        return `${action.status === "verified" ? "Verify" : "Suspend"} ${action.coopName}`;
      case "set_pin":
        return `Reset PIN for ${action.coopName}`;
      case "set_terms":
        return `Save Percentages for ${action.coopName}`;
    }
  };

  const handleConfirmReAuth = async (adminCode: string, adminPin: string) => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;

    setStatusNotice(null);

    if (action.type === "list") {
      const res = await db.hitechAdminListCoops(adminCode, adminPin);
      if (res.ok) {
        setCoops(Array.isArray(res.cooperatives) ? res.cooperatives : []);
        setHasLoaded(true);
      }
      setStatusNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok ? "Cooperatives loaded." : "Unable to load cooperatives."),
      });
    } else if (action.type === "add") {
      const res = await db.hitechAdminAddCoop({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_code: action.code,
        p_name: action.name,
        p_reg_number: action.reg_number,
        p_contact_name: action.contact_name,
        p_contact_phone: action.contact_phone,
        p_pin: action.pin,
      });
      if (res.ok) {
        setShowAddForm(false);
        setAddCode("");
        setAddName("");
        setAddRegNumber("");
        setAddContactName("");
        setAddContactPhone("");
        if (hasLoaded) {
          setCoops((prev) => [
            {
              code: action.code,
              name: action.name,
              reg_number: action.reg_number,
              contact_name: action.contact_name,
              contact_phone: action.contact_phone,
              status: "pending",
              coop_discount_pct: 0,
              service_charge_pct: 0,
              platform_fee_pct: 0,
              requests: 0,
              released: 0,
            },
            ...prev.filter(
              (c) => c.code.toUpperCase() !== action.code.toUpperCase()
            ),
          ]);
        }
      }
      setStatusNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok ? "Cooperative added." : "Unable to add cooperative."),
      });
    } else if (action.type === "set_status") {
      const res = await db.hitechAdminSetCoopStatus({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_coop_code: action.coopCode,
        p_status: action.status,
      });
      if (res.ok) {
        setCoops((prev) =>
          prev.map((c) =>
            c.code.toUpperCase() === action.coopCode.toUpperCase()
              ? { ...c, status: action.status }
              : c
          )
        );
      }
      setStatusNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok ? "Cooperative status updated." : "Unable to update status."),
      });
    } else if (action.type === "set_pin") {
      const res = await db.hitechAdminSetCoopPin({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_coop_code: action.coopCode,
        p_new_pin: action.newPin,
      });
      if (res.ok) {
        setPinTarget(null);
      }
      setStatusNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok
            ? "Cooperative PIN updated."
            : "Unable to reset cooperative PIN."),
      });
    } else if (action.type === "set_terms") {
      const res = await db.hitechAdminSetCoopTerms({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_coop_code: action.coopCode,
        p_discount_pct: action.discountPct,
        p_service_charge_pct: action.serviceChargePct,
        p_platform_fee_pct: action.platformFeePct,
      });
      if (res.ok) {
        setCoops((prev) =>
          prev.map((c) =>
            c.code.toUpperCase() === action.coopCode.toUpperCase()
              ? {
                  ...c,
                  coop_discount_pct: action.discountPct,
                  service_charge_pct: action.serviceChargePct,
                  platform_fee_pct: action.platformFeePct,
                }
              : c
          )
        );
        setTermsTarget(null);
      }
      setStatusNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok
            ? "Percentages saved."
            : "Unable to save cooperative percentages."),
      });
    }
  };

  const handleStartAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusNotice(null);

    if (
      !addCode.trim() ||
      !addName.trim() ||
      !addRegNumber.trim() ||
      !addContactName.trim() ||
      !addContactPhone.trim() ||
      !addPin.trim() ||
      !addPinConfirm.trim()
    ) {
      setStatusNotice({
        ok: false,
        message:
          "Please fill in short code, cooperative name, registration number, contact name, contact phone, and enter the starting PIN twice.",
      });
      return;
    }

    if (addPin.trim() !== addPinConfirm.trim()) {
      setStatusNotice({ ok: false, message: "PIN entries do not match." });
      return;
    }

    const pinToSend = addPin.trim();
    setAddPin("");
    setAddPinConfirm("");

    setPendingAction({
      type: "add",
      code: addCode.trim().toUpperCase(),
      name: addName.trim(),
      reg_number: addRegNumber.trim(),
      contact_name: addContactName.trim(),
      contact_phone: addContactPhone.trim(),
      pin: pinToSend,
    });
  };

  const handleStartResetPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTarget) return;
    setStatusNotice(null);

    if (!newCoopPin.trim() || !confirmCoopPin.trim()) {
      setStatusNotice({
        ok: false,
        message: "Please enter the new PIN twice.",
      });
      return;
    }
    if (newCoopPin.trim() !== confirmCoopPin.trim()) {
      setStatusNotice({
        ok: false,
        message: "New PIN entries do not match.",
      });
      return;
    }

    const pinToSend = newCoopPin.trim();
    const target = pinTarget;
    setNewCoopPin("");
    setConfirmCoopPin("");

    setPendingAction({
      type: "set_pin",
      coopCode: target.code,
      coopName: target.name,
      newPin: pinToSend,
    });
  };

  const handleStartSetTerms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsTarget || !isMaster) return;
    setStatusNotice(null);

    const d = Number(discountPctInput);
    const s = Number(serviceChargePctInput);
    const p = Number(platformFeePctInput);

    if (
      !Number.isFinite(d) ||
      !Number.isFinite(s) ||
      !Number.isFinite(p) ||
      d < 0 ||
      s < 0 ||
      p < 0
    ) {
      setStatusNotice({
        ok: false,
        message: "Please enter valid non-negative numbers for all three percentages.",
      });
      return;
    }

    setPendingAction({
      type: "set_terms",
      coopCode: termsTarget.code,
      coopName: termsTarget.name,
      discountPct: d,
      serviceChargePct: s,
      platformFeePct: p,
    });
  };

  const statusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "verified") {
      return "bg-emerald-950/70 text-emerald-300 border-emerald-700";
    }
    if (s === "suspended") {
      return "bg-red-950/70 text-red-300 border-red-700";
    }
    return "bg-amber-950/70 text-amber-300 border-amber-700";
  };

  return (
    <div className="p-4 bg-[var(--dk2)] rounded-xl border border-[var(--border)] flex flex-col gap-4 text-slate-100">
      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
        <div>
          <h4 className="font-bold text-[13px] text-white uppercase flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400" />
            <span>Cooperatives</span>
          </h4>
          <p className="text-[10px] text-slate-400 font-mono mt-0.5">
            {isMaster
              ? "Master view: add, verify, suspend, reset PINs & set percentages"
              : "Manager view: add, verify, suspend & reset cooperative PINs"}
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-[10px] font-bold text-[var(--yl)] uppercase hover:underline cursor-pointer"
        >
          ← Back
        </button>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setPendingAction({ type: "list" })}
          className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{hasLoaded ? "Refresh Cooperatives" : "Load Cooperatives"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setAddPin("");
            setAddPinConfirm("");
          }}
          className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{showAddForm ? "Close Add Form" : "Add cooperative"}</span>
        </button>
      </div>

      {/* Verbatim Server Notice */}
      {statusNotice && (
        <div
          className={`p-3 rounded-xl text-xs font-mono flex items-start gap-2 border ${
            statusNotice.ok
              ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
              : "bg-red-950/90 border-red-700 text-red-200"
          }`}
        >
          {statusNotice.ok ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          )}
          <span>{statusNotice.message}</span>
        </div>
      )}

      {/* Add Cooperative Form */}
      {showAddForm && (
        <form
          onSubmit={handleStartAdd}
          className="p-4 bg-slate-900 border border-slate-700 rounded-xl flex flex-col gap-3"
        >
          <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Add Cooperative
          </h5>
          <p className="text-[11px] text-amber-300 bg-amber-950/60 border border-amber-800/70 rounded-lg px-3 py-2">
            New cooperatives start as &apos;pending&apos; and cannot be used until a manager presses Verify.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Short Code *
              </label>
              <input
                type="text"
                value={addCode}
                onChange={(e) => setAddCode(e.target.value.toUpperCase())}
                placeholder="e.g. SMBO"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono uppercase text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Cooperative Name *
              </label>
              <input
                type="text"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Full cooperative name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Registration Number *
              </label>
              <input
                type="text"
                value={addRegNumber}
                onChange={(e) => setAddRegNumber(e.target.value)}
                placeholder="Registration number"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Contact Officer Name *
              </label>
              <input
                type="text"
                value={addContactName}
                onChange={(e) => setAddContactName(e.target.value)}
                placeholder="Contact name"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                value={addContactPhone}
                onChange={(e) => setAddContactPhone(e.target.value)}
                placeholder="e.g. 08012345678"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div className="hidden sm:block" />

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Starting PIN *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={addPin}
                onChange={(e) => setAddPin(e.target.value)}
                placeholder="Enter starting PIN"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Confirm Starting PIN *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={addPinConfirm}
                onChange={(e) => setAddPinConfirm(e.target.value)}
                placeholder="Re-enter starting PIN"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Create Cooperative
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setAddPin("");
                setAddPinConfirm("");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Reset Cooperative PIN Panel */}
      {pinTarget && (
        <form
          onSubmit={handleStartResetPin}
          className="p-4 bg-slate-900 border border-amber-700/70 rounded-xl flex flex-col gap-3"
        >
          <div className="flex justify-between items-center">
            <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" />
              <span>
                Reset PIN for {pinTarget.name} ({pinTarget.code})
              </span>
            </h5>
            <button
              type="button"
              onClick={() => {
                setPinTarget(null);
                setNewCoopPin("");
                setConfirmCoopPin("");
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                New PIN *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={newCoopPin}
                onChange={(e) => setNewCoopPin(e.target.value)}
                placeholder="Enter new PIN"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Confirm New PIN *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmCoopPin}
                onChange={(e) => setConfirmCoopPin(e.target.value)}
                placeholder="Re-enter new PIN"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest focus:outline-none focus:ring-2 focus:ring-amber-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Reset PIN
            </button>
            <button
              type="button"
              onClick={() => {
                setPinTarget(null);
                setNewCoopPin("");
                setConfirmCoopPin("");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Set Percentages Panel (Masters only) */}
      {isMaster && termsTarget && (
        <form
          onSubmit={handleStartSetTerms}
          className="p-4 bg-slate-900 border border-blue-700/70 rounded-xl flex flex-col gap-3"
        >
          <div className="flex justify-between items-center">
            <h5 className="text-xs font-bold uppercase tracking-wider text-blue-300 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5" />
              <span>
                Set percentages for {termsTarget.name} ({termsTarget.code})
              </span>
            </h5>
            <button
              type="button"
              onClick={() => setTermsTarget(null)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <p className="text-[11px] text-blue-200 bg-blue-950/60 border border-blue-800/70 rounded-lg px-3 py-2">
            Percentages are recorded only. The app does not move money. They apply to new quotes.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Discount % *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={discountPctInput}
                onChange={(e) => setDiscountPctInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Service Charge % *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={serviceChargePctInput}
                onChange={(e) => setServiceChargePctInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Platform Fee % *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={platformFeePctInput}
                onChange={(e) => setPlatformFeePctInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Save Percentages
            </button>
            <button
              type="button"
              onClick={() => setTermsTarget(null)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Cooperatives List */}
      {!hasLoaded ? (
        <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-center">
          <p className="text-xs text-slate-300">
            Click <strong>Load Cooperatives</strong> and confirm your ID &amp; PIN to view partner cooperatives.
          </p>
        </div>
      ) : coops.length === 0 ? (
        <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-center">
          <p className="text-xs text-slate-400">No cooperatives found yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-1">
          {coops.map((coop) => {
            const coopStatus = (coop.status || "pending").toLowerCase();
            return (
              <div
                key={coop.code}
                className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-white">
                      {coop.name}
                    </span>
                    <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 border border-amber-900 px-1.5 py-0.5 rounded uppercase">
                      {coop.code}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${statusBadge(
                        coopStatus
                      )}`}
                    >
                      {coopStatus}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-300">
                    Requests: <strong>{coop.requests ?? 0}</strong> · Released:{" "}
                    <strong>{coop.released ?? 0}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-500">Reg No:</span>{" "}
                    <span className="font-mono">{coop.reg_number || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Contact:</span>{" "}
                    <span>{coop.contact_name || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Phone:</span>{" "}
                    <span className="font-mono">{coop.contact_phone || "—"}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-[10px] font-mono text-slate-300 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
                  <span>
                    Discount: <strong>{coop.coop_discount_pct ?? 0}%</strong>
                  </span>
                  <span>·</span>
                  <span>
                    Service Charge:{" "}
                    <strong>{coop.service_charge_pct ?? 0}%</strong>
                  </span>
                  <span>·</span>
                  <span>
                    Platform Fee: <strong>{coop.platform_fee_pct ?? 0}%</strong>
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-0.5">
                  {coopStatus !== "verified" && (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          type: "set_status",
                          coopCode: coop.code,
                          coopName: coop.name,
                          status: "verified",
                        })
                      }
                      className="px-2.5 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>Verify</span>
                    </button>
                  )}

                  {coopStatus !== "suspended" && (
                    <button
                      type="button"
                      onClick={() =>
                        setPendingAction({
                          type: "set_status",
                          coopCode: coop.code,
                          coopName: coop.name,
                          status: "suspended",
                        })
                      }
                      className="px-2.5 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <Ban className="w-3 h-3" />
                      <span>Suspend</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setPinTarget(coop);
                      setNewCoopPin("");
                      setConfirmCoopPin("");
                    }}
                    className="px-2.5 py-1.5 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                  >
                    <Key className="w-3 h-3" />
                    <span>Reset PIN</span>
                  </button>

                  {isMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        setTermsTarget(coop);
                        setDiscountPctInput(
                          String(coop.coop_discount_pct ?? 0)
                        );
                        setServiceChargePctInput(
                          String(coop.service_charge_pct ?? 0)
                        );
                        setPlatformFeePctInput(
                          String(coop.platform_fee_pct ?? 0)
                        );
                      }}
                      className="px-2.5 py-1.5 bg-blue-950/80 hover:bg-blue-900 text-blue-300 border border-blue-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                    >
                      <Percent className="w-3 h-3" />
                      <span>Set percentages</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminReAuthDialog
        isOpen={pendingAction !== null}
        title={getReAuthTitle(pendingAction)}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleConfirmReAuth}
      />
    </div>
  );
}
