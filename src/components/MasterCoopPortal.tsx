import React, { useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle,
  CreditCard,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import * as db from "../lib/supabase";
import AdminReAuthDialog from "./AdminReAuthDialog";

interface MasterCoopProps {
  session: db.HiTechSession;
}

type AppPendingAction =
  | { type: "list" }
  | {
      type: "verify";
      applicationId: string;
      coopName: string;
      coopCode: string;
      pin: string;
      checkNote: string;
    }
  | {
      type: "reject";
      applicationId: string;
      coopName: string;
      reason: string;
    };

export function MasterCoopApplicationsSection({ session }: MasterCoopProps) {
  const isMaster = (session.role || "").toLowerCase() === "master";

  const [applications, setApplications] = useState<
    db.AdminCoopApplicationRecord[]
  >([]);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  // Verify success details
  const [verifySummary, setVerifySummary] = useState<{
    coopCode: string;
    requestsCreated: number;
    message: string;
  } | null>(null);

  // Verify panel state
  const [verifyTarget, setVerifyTarget] =
    useState<db.AdminCoopApplicationRecord | null>(null);
  const [verifyCoopCode, setVerifyCoopCode] = useState("");
  const [verifyPin, setVerifyPin] = useState("");
  const [verifyPinConfirm, setVerifyPinConfirm] = useState("");
  const [verifyCheckNote, setVerifyCheckNote] = useState("");
  const [verifyFormError, setVerifyFormError] = useState("");

  // Reject panel state
  const [rejectTarget, setRejectTarget] =
    useState<db.AdminCoopApplicationRecord | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFormError, setRejectFormError] = useState("");

  const [pendingAction, setPendingAction] = useState<AppPendingAction | null>(
    null
  );

  if (!isMaster) {
    return null;
  }

  const getAppId = (app: db.AdminCoopApplicationRecord) =>
    String(app.application_id || app.id || "");

  const getReAuthTitle = (action: AppPendingAction | null): string => {
    if (!action) return "Confirm Master Identity";
    switch (action.type) {
      case "list":
        return "Load Cooperative Applications";
      case "verify":
        return `Verify ${action.coopName}`;
      case "reject":
        return `Reject ${action.coopName}`;
    }
  };

  const handleConfirmReAuth = async (adminCode: string, adminPin: string) => {
    const action = pendingAction;
    setPendingAction(null);
    if (!action) return;

    setNotice(null);

    if (action.type === "list") {
      const res = await db.hitechAdminListCoopApplications(
        adminCode,
        adminPin
      );
      if (res.ok) {
        setApplications(
          Array.isArray(res.applications) ? res.applications : []
        );
        setHasLoaded(true);
      }
      setNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok
            ? "Cooperative applications loaded."
            : "Could not load cooperative applications."),
      });
    } else if (action.type === "verify") {
      const res = await db.hitechAdminVerifyCoopApplication({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_application_id: action.applicationId,
        p_coop_code: action.coopCode,
        p_pin: action.pin,
        p_check_note: action.checkNote,
      });
      if (res.ok) {
        setVerifyTarget(null);
        setVerifyCoopCode("");
        setVerifyCheckNote("");
        setApplications((prev) =>
          prev.filter((a) => getAppId(a) !== action.applicationId)
        );
        setVerifySummary({
          coopCode: res.coop_code || res.code || action.coopCode || "—",
          requestsCreated: Number(res.requests_created ?? 0),
          message: res.message || "Cooperative verified.",
        });
      } else {
        setNotice({
          ok: false,
          message: res.message || "Could not verify application.",
        });
      }
    } else if (action.type === "reject") {
      const res = await db.hitechAdminRejectCoopApplication({
        p_admin_code: adminCode,
        p_admin_pin: adminPin,
        p_application_id: action.applicationId,
        p_reason: action.reason,
      });
      if (res.ok) {
        setRejectTarget(null);
        setRejectReason("");
        setApplications((prev) =>
          prev.filter((a) => getAppId(a) !== action.applicationId)
        );
      }
      setNotice({
        ok: Boolean(res.ok),
        message:
          res.message ||
          (res.ok ? "Application rejected." : "Could not reject application."),
      });
    }
  };

  const handleStartVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyTarget) return;
    setVerifyFormError("");

    const pinTrim = verifyPin.trim();
    const pinConfirmTrim = verifyPinConfirm.trim();

    if (!/^\d{6,}$/.test(pinTrim)) {
      setVerifyFormError("Starting PIN must be 6 or more digits.");
      return;
    }
    if (pinTrim !== pinConfirmTrim) {
      setVerifyFormError("PIN entries do not match.");
      return;
    }
    if (!verifyCheckNote.trim()) {
      setVerifyFormError('Please enter what you checked ("what did you check?").');
      return;
    }

    const appId = getAppId(verifyTarget);
    const coopName = verifyTarget.coop_name || "Cooperative";
    const coopCodeToSend = verifyCoopCode.trim().toUpperCase();
    const checkNoteToSend = verifyCheckNote.trim();

    // Clear PIN from component state immediately
    setVerifyPin("");
    setVerifyPinConfirm("");

    setPendingAction({
      type: "verify",
      applicationId: appId,
      coopName,
      coopCode: coopCodeToSend,
      pin: pinTrim,
      checkNote: checkNoteToSend,
    });
  };

  const handleStartReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setRejectFormError("");

    if (!rejectReason.trim()) {
      setRejectFormError("Please enter a reason for rejection.");
      return;
    }

    setPendingAction({
      type: "reject",
      applicationId: getAppId(rejectTarget),
      coopName: rejectTarget.coop_name || "Cooperative",
      reason: rejectReason.trim(),
    });
  };

  return (
    <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 flex flex-col gap-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div>
          <h4 className="font-bold text-xs text-white uppercase flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-400" />
            <span>Cooperative applications</span>
          </h4>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Master only. Review certificate path in Supabase dashboard before verifying.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPendingAction({ type: "list" })}
          className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{hasLoaded ? "Refresh Applications" : "Load Applications"}</span>
        </button>
      </div>

      {verifySummary && (
        <div className="p-4 rounded-xl bg-emerald-950/90 border-2 border-emerald-500 flex flex-col gap-1.5 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black uppercase text-emerald-300 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4" />
              <span>Cooperative Verified</span>
            </span>
            <button
              type="button"
              onClick={() => setVerifySummary(null)}
              className="text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>
          <p className="text-xs">{verifySummary.message}</p>
          <p className="text-sm font-mono font-black text-white">
            Cooperative code: {verifySummary.coopCode}
          </p>
          <p className="text-xs font-mono text-emerald-200">
            requests created: {verifySummary.requestsCreated}
          </p>
          <p className="text-xs font-bold text-amber-300 pt-1">
            Give the cooperative its code and PIN privately.
          </p>
        </div>
      )}

      {notice && (
        <div
          className={`p-3 rounded-xl text-xs font-mono flex items-start gap-2 border ${
            notice.ok
              ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
              : "bg-red-950/90 border-red-700 text-red-200"
          }`}
        >
          {notice.ok ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      {/* Verify Form */}
      {verifyTarget && (
        <form
          onSubmit={handleStartVerify}
          className="p-4 bg-slate-950 border border-emerald-700/80 rounded-xl flex flex-col gap-3"
        >
          <div className="flex justify-between items-center">
            <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Verify: {verifyTarget.coop_name}
            </h5>
            <button
              type="button"
              onClick={() => {
                setVerifyTarget(null);
                setVerifyPin("");
                setVerifyPinConfirm("");
                setVerifyFormError("");
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Cooperative Code (Optional — leave blank for automatic)
              </label>
              <input
                type="text"
                value={verifyCoopCode}
                onChange={(e) =>
                  setVerifyCoopCode(e.target.value.toUpperCase())
                }
                placeholder="Blank = automatic"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono uppercase text-xs outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Starting PIN (6+ digits) *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={verifyPin}
                onChange={(e) => setVerifyPin(e.target.value)}
                placeholder="6 or more digits"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                Confirm Starting PIN *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                value={verifyPinConfirm}
                onChange={(e) => setVerifyPinConfirm(e.target.value)}
                placeholder="Re-enter starting PIN"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
                What did you check? *
              </label>
              <textarea
                rows={2}
                value={verifyCheckNote}
                onChange={(e) => setVerifyCheckNote(e.target.value)}
                placeholder="e.g. Checked registration certificate in bucket and spoke with president on phone"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black text-xs outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                required
              />
            </div>
          </div>

          {verifyFormError && (
            <p className="text-xs text-red-400 font-mono">{verifyFormError}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase cursor-pointer"
            >
              Verify Cooperative
            </button>
            <button
              type="button"
              onClick={() => {
                setVerifyTarget(null);
                setVerifyPin("");
                setVerifyPinConfirm("");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold uppercase cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Reject Form */}
      {rejectTarget && (
        <form
          onSubmit={handleStartReject}
          className="p-4 bg-slate-950 border border-red-700/80 rounded-xl flex flex-col gap-3"
        >
          <div className="flex justify-between items-center">
            <h5 className="text-xs font-bold uppercase tracking-wider text-red-400">
              Reject: {rejectTarget.coop_name}
            </h5>
            <button
              type="button"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
                setRejectFormError("");
              }}
              className="text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
              Reason for Rejection *
            </label>
            <textarea
              rows={2}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why this application is rejected"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-black text-xs outline-none"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              required
            />
          </div>

          {rejectFormError && (
            <p className="text-xs text-red-400 font-mono">{rejectFormError}</p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold uppercase cursor-pointer"
            >
              Reject Application
            </button>
            <button
              type="button"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold uppercase cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Applications List */}
      {!hasLoaded ? (
        <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-center">
          <p className="text-xs text-slate-300">
            Click <strong>Load Applications</strong> and confirm your Master ID &amp; PIN to review cooperative applications.
          </p>
        </div>
      ) : applications.length === 0 ? (
        <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-center">
          <p className="text-xs text-slate-400">
            No pending cooperative applications found.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 max-h-[520px] overflow-y-auto pr-1">
          {applications.map((app) => {
            const appId = getAppId(app);
            const invitesWaiting =
              app.invites_waiting ?? app.demand_count ?? 0;
            return (
              <div
                key={appId || app.reg_number || app.coop_name}
                className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-xs text-white">
                    {app.coop_name || "Unnamed Cooperative"}
                  </span>
                  <span className="text-[10px] font-mono text-amber-300 bg-amber-950/60 border border-amber-900 px-2 py-0.5 rounded">
                    Invites waiting: {invitesWaiting}
                  </span>
                </div>

                {app.similar_existing && (
                  <div className="p-2.5 rounded-lg bg-amber-950/80 border border-amber-600 text-amber-200 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Warning: A similar cooperative already exists on HiTech.
                      {app.similar_note ? ` (${app.similar_note})` : ""}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-300">
                  <div>
                    <span className="text-slate-500">Reg No:</span>{" "}
                    <span className="font-mono">{app.reg_number || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Members:</span>{" "}
                    <span className="font-mono">{app.members ?? "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">President:</span>{" "}
                    <span>{app.president || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Secretary:</span>{" "}
                    <span>{app.secretary || "—"}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Phone:</span>{" "}
                    <span className="font-mono">{app.phone || "—"}</span>
                  </div>
                </div>

                <div className="p-2 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 break-all">
                  <span className="text-slate-500">Certificate path: </span>
                  {app.certificate_path || "—"}
                </div>

                <div className="flex flex-wrap gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRejectTarget(null);
                      setVerifyTarget(app);
                      setVerifyCoopCode("");
                      setVerifyPin("");
                      setVerifyPinConfirm("");
                      setVerifyCheckNote("");
                      setVerifyFormError("");
                    }}
                    className="px-3 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verify</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setVerifyTarget(null);
                      setRejectTarget(app);
                      setRejectReason("");
                      setRejectFormError("");
                    }}
                    className="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-800 rounded-lg text-[10px] font-bold uppercase flex items-center gap-1 cursor-pointer"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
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

export function MasterPaySettingsSection({ session }: MasterCoopProps) {
  const isMaster = (session.role || "").toLowerCase() === "master";

  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null
  );
  const [pendingSave, setPendingSave] = useState<{
    bankName: string;
    accountName: string;
    accountNumber: string;
  } | null>(null);

  if (!isMaster) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setNotice(null);

    if (!bankName.trim()) {
      setFormError("Please enter the bank name.");
      return;
    }
    if (!accountName.trim()) {
      setFormError("Please enter the account name.");
      return;
    }
    const acctDigits = accountNumber.replace(/\s+/g, "");
    if (!/^\d{10}$/.test(acctDigits)) {
      setFormError("Account number must be a 10-digit NUBAN number.");
      return;
    }

    setPendingSave({
      bankName: bankName.trim(),
      accountName: accountName.trim(),
      accountNumber: acctDigits,
    });
  };

  return (
    <div className="p-4 bg-slate-900 rounded-xl border border-slate-800 flex flex-col gap-4 text-slate-100">
      <div className="border-b border-slate-800 pb-2">
        <h4 className="font-bold text-xs text-white uppercase flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-emerald-400" />
          <span>HiTech payment details</span>
        </h4>
        <p className="text-[10px] text-slate-400 mt-0.5">
          Shown to verified cooperatives only after they approve a request.
        </p>
      </div>

      {notice && (
        <div
          className={`p-3 rounded-xl text-xs font-mono flex items-start gap-2 border ${
            notice.ok
              ? "bg-emerald-950/90 border-emerald-700 text-emerald-200"
              : "bg-red-950/90 border-red-700 text-red-200"
          }`}
        >
          {notice.ok ? (
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          <span>{notice.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
            Bank Name *
          </label>
          <input
            type="text"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="e.g. Zenith Bank"
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-black text-xs outline-none"
            style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            required
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
            Account Name *
          </label>
          <input
            type="text"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="e.g. HiTech Distributors Ltd"
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-black text-xs outline-none"
            style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            required
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase text-slate-300 mb-1">
            10-Digit Account Number *
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            value={accountNumber}
            onChange={(e) =>
              setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="10 digits"
            className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-black font-mono text-xs tracking-widest outline-none"
            style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            required
          />
        </div>

        {formError && (
          <p className="text-xs text-red-400 font-mono">{formError}</p>
        )}

        <button
          type="submit"
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer"
        >
          Save HiTech Payment Details
        </button>
      </form>

      <AdminReAuthDialog
        isOpen={pendingSave !== null}
        title="Save HiTech Payment Details"
        onCancel={() => setPendingSave(null)}
        onConfirm={async (adminCode, adminPin) => {
          const payload = pendingSave;
          setPendingSave(null);
          if (!payload) return;
          const res = await db.hitechAdminSetPaySettings({
            p_admin_code: adminCode,
            p_admin_pin: adminPin,
            p_bank_name: payload.bankName,
            p_account_name: payload.accountName,
            p_account_number: payload.accountNumber,
          });
          setNotice({
            ok: Boolean(res.ok),
            message:
              res.message ||
              (res.ok
                ? "HiTech payment details saved."
                : "Could not save HiTech payment details."),
          });
        }}
      />
    </div>
  );
}
