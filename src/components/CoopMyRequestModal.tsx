import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Search, X, XCircle } from "lucide-react";
import * as db from "../lib/supabase";

interface CoopMyRequestModalProps {
  initialRequestNo?: string;
  onClose: () => void;
}

function getStatusPlainText(record: db.CoopRequestStatusResult): string {
  const s = (record.status || "").trim().toLowerCase();
  const reason = record.decline_reason ? ` — ${record.decline_reason}` : "";
  const payBy = record.pay_by || "the deadline";

  switch (s) {
    case "requested":
      return "Waiting for HiTech to confirm the price and stock";
    case "quoted":
      return "HiTech has confirmed the price. Waiting for your cooperative to decide";
    case "approved":
      return `Approved. Your cooperative has until ${payBy} to pay HiTech`;
    case "paid_claimed":
      return "Your cooperative says it has paid. HiTech is checking";
    case "payment_confirmed":
      return "Payment confirmed. Come to collect your item with your approval code";
    case "released":
      return "Item collected";
    case "declined_shop":
      return `HiTech cannot supply this item${reason}`;
    case "declined_coop":
      return `Your cooperative declined this request${reason}`;
    case "expired":
      return "This request has expired";
    case "cancelled":
      return "Cancelled";
    default:
      return record.status || "Unknown status";
  }
}

export default function CoopMyRequestModal({
  initialRequestNo = "",
  onClose,
}: CoopMyRequestModalProps) {
  const [requestNo, setRequestNo] = useState(initialRequestNo);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [record, setRecord] = useState<db.CoopRequestStatusResult | null>(null);

  const checkStatus = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setNotice("");

    if (!requestNo.trim() || !phone.trim()) {
      setError("Please enter both your request number and phone number.");
      return;
    }

    setLoading(true);
    try {
      const res = await db.hitechCoopRequestStatus(requestNo, phone);
      if (!res.ok) {
        setRecord(null);
        setError(res.message || "Could not find request.");
        return;
      }
      setRecord(res);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!record) return;
    setError("");
    setNotice("");
    setCancelling(true);
    try {
      const res = await db.hitechCoopCancelRequest(
        record.request_no || requestNo,
        phone
      );
      if (!res.ok) {
        setError(res.message || "Could not cancel request.");
        return;
      }
      setNotice(res.message || "Cancelled");
      const refreshed = await db.hitechCoopRequestStatus(
        record.request_no || requestNo,
        phone
      );
      if (refreshed.ok) {
        setRecord(refreshed);
      }
    } finally {
      setCancelling(false);
    }
  };

  const statusLower = (record?.status || "").trim().toLowerCase();
  const canCancel = statusLower === "requested" || statusLower === "quoted";

  return (
    <div className="fixed inset-0 z-[2600] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl w-full max-w-md text-white shadow-2xl overflow-hidden my-auto">
        <div className="p-4 bg-[#1a2a4a] border-b border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Search className="w-5 h-5 text-white shrink-0" />
            <h3 className="text-sm font-black uppercase tracking-wider text-white">
              My Request — Cooperative Status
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
          <form onSubmit={checkStatus} className="flex flex-col gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                Request Number
              </label>
              <input
                type="text"
                value={requestNo}
                onChange={(e) => setRequestNo(e.target.value)}
                placeholder="Enter your request number"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono uppercase outline-none"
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter the phone number used on the request"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#1a2a4a] hover:bg-slate-800 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
            >
              {loading ? "Checking..." : "Check Status"}
            </button>
          </form>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-700 text-white text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          {record && (
            <div
              className="p-4 rounded-xl border-2 border-slate-300 flex flex-col gap-3"
              style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-xs font-mono font-black text-black">
                  {record.request_no || requestNo}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#1a2a4a] text-white text-[10px] font-bold uppercase">
                  {record.status}
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-100 border border-slate-300">
                <p className="text-xs font-black text-black leading-snug">
                  {getStatusPlainText(record)}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 text-xs text-black">
                <div>
                  <strong>Cooperative:</strong> {record.cooperative || "—"}
                </div>
                <div>
                  <strong>Item:</strong> {record.product_name || "—"}
                </div>
                <div>
                  <strong>Quantity:</strong> {record.quantity ?? "—"}
                </div>
                <div>
                  <strong>Amount:</strong> {db.formatNaira(record.amount)}
                  {record.amount_confirmed === false && (
                    <span className="block text-[11px] font-bold text-red-600 mt-0.5">
                      Price not yet confirmed by HiTech
                    </span>
                  )}
                </div>
                {record.quote_valid_until && (
                  <div>
                    <strong>Quote valid until:</strong> {record.quote_valid_until}
                  </div>
                )}
                {record.pay_by && (
                  <div>
                    <strong>Pay by:</strong> {record.pay_by}
                  </div>
                )}
              </div>

              {record.approval_code && (
                <div className="p-3.5 rounded-xl bg-[#1a2a4a] text-white text-center flex flex-col gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Approval Code
                  </span>
                  <span className="text-3xl font-black font-mono tracking-widest text-white select-all">
                    {record.approval_code}
                  </span>
                </div>
              )}

              {canCancel && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancelRequest}
                  className="w-full py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>{cancelling ? "Cancelling..." : "Cancel Request"}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
