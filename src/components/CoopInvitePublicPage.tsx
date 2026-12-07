import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Phone,
  Upload,
} from "lucide-react";
import * as db from "../lib/supabase";

interface CoopInvitePublicPageProps {
  inviteCode: string;
  onExitToStore: () => void;
}

export default function CoopInvitePublicPage({
  inviteCode,
  onExitToStore,
}: CoopInvitePublicPageProps) {
  const [loading, setLoading] = useState(true);
  const [publicData, setPublicData] = useState<db.CoopInvitePublicResult | null>(
    null
  );

  const [showApplyForm, setShowApplyForm] = useState(false);
  const [regNumber, setRegNumber] = useState("");
  const [president, setPresident] = useState("");
  const [secretary, setSecretary] = useState("");
  const [phone, setPhone] = useState("");
  const [members, setMembers] = useState("");
  const [certificateFile, setCertificateFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccessMessage, setApplySuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    db.hitechCoopInvitePublic(inviteCode)
      .then((res) => {
        if (active) setPublicData(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [inviteCode]);

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyError("");

    if (!regNumber.trim()) {
      setApplyError("Please enter your cooperative's registration number.");
      return;
    }
    if (!president.trim()) {
      setApplyError("Please enter the president's name.");
      return;
    }
    if (!phone.trim()) {
      setApplyError("Please enter a contact phone number.");
      return;
    }
    const membersNum = parseInt(members, 10);
    if (!Number.isFinite(membersNum) || membersNum < 1) {
      setApplyError("Please enter the approximate number of members.");
      return;
    }
    if (!certificateFile) {
      setApplyError(
        "Please upload a photo of your cooperative registration certificate."
      );
      return;
    }

    setSubmitting(true);
    try {
      const uploadRes = await db.uploadCoopCertificate(certificateFile);
      if (!uploadRes.ok || !uploadRes.path) {
        setApplyError(
          uploadRes.message || "Could not upload registration certificate."
        );
        return;
      }

      const applyRes = await db.hitechCoopInviteApply({
        p_code: inviteCode,
        p_reg_number: regNumber,
        p_president: president,
        p_secretary: secretary,
        p_phone: phone,
        p_members: membersNum,
        p_certificate_path: uploadRes.path,
      });

      if (!applyRes.ok) {
        setApplyError(
          applyRes.message || "Could not submit your cooperative application."
        );
        return;
      }

      setApplySuccessMessage(
        applyRes.message || "Application received. HiTech will review and contact you."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-slate-950 text-white flex flex-col items-center px-4 py-6 font-sans">
      <div className="w-full max-w-lg flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExitToStore}
            className="px-3 py-2 rounded-lg bg-[#1a2a4a] hover:bg-slate-800 border border-slate-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Visit HiTech Store</span>
          </button>
          <span className="text-[11px] font-mono text-slate-300 uppercase">
            Invite: {inviteCode}
          </span>
        </div>

        {loading ? (
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-700 text-center text-sm text-white">
            Loading cooperative invitation...
          </div>
        ) : !publicData || !publicData.ok ? (
          <div className="p-6 rounded-2xl bg-slate-900 border-2 border-red-700 flex flex-col gap-3 text-center">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto" />
            <p className="text-sm font-bold text-white">
              {publicData?.message || "This invitation link is not available."}
            </p>
            <button
              type="button"
              onClick={onExitToStore}
              className="mt-2 py-2.5 px-4 rounded-xl bg-[#1a2a4a] hover:bg-slate-800 text-white text-xs font-bold uppercase cursor-pointer"
            >
              Go to HiTech Distributors
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-900 border-2 border-slate-700 overflow-hidden shadow-2xl">
            <div className="p-5 bg-[#1a2a4a] border-b border-slate-700 flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-400 text-black shrink-0">
                <Building2 className="w-6 h-6 text-black" />
              </div>
              <div>
                <h1 className="text-base font-black uppercase tracking-wider text-white">
                  Partner with HiTech Distributors
                </h1>
                <p className="text-xs text-slate-200 mt-0.5">
                  HiTech Distributors, Airport Road, Warri. Laptops, solar and digital equipment.
                </p>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-4">
              {/* Demand summary (no member names or phone numbers) */}
              <div
                className="p-4 rounded-xl border-2 border-slate-300 text-black"
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              >
                <p className="text-sm font-black text-black leading-snug">
                  {publicData.demand_count ?? 0} members of{" "}
                  {publicData.coop_name || "your cooperative"} have asked to buy through the cooperative.
                </p>
              </div>

              {/* 3-step explanation */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col gap-2 text-xs text-white leading-relaxed">
                <p className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                  How It Works
                </p>
                <p>
                  1. You approve the request. 2. You pay HiTech directly. 3. You collect the item in the cooperative&apos;s name.
                </p>
                <p className="text-slate-200">
                  Joining costs your cooperative nothing. Verified cooperatives may qualify for special terms.
                </p>
                <div className="pt-2 border-t border-slate-800 flex items-center gap-2 font-mono font-bold text-emerald-300">
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>HiTech phone: 09166241953.</span>
                </div>
              </div>

              {applySuccessMessage ? (
                <div className="p-4 rounded-xl bg-emerald-950/90 border-2 border-emerald-500 flex items-start gap-2.5 text-white">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-black uppercase tracking-wider text-emerald-300 mb-1">
                      Application Submitted
                    </p>
                    <p>{applySuccessMessage}</p>
                  </div>
                </div>
              ) : !showApplyForm ? (
                <button
                  type="button"
                  onClick={() => setShowApplyForm(true)}
                  className="w-full py-3.5 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white font-black text-sm uppercase tracking-wider cursor-pointer shadow-lg transition-colors"
                >
                  We are interested
                </button>
              ) : (
                <form
                  onSubmit={handleSubmitApplication}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-700 flex flex-col gap-3"
                >
                  <h2 className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Cooperative Registration Details
                  </h2>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      Registration Number *
                    </label>
                    <input
                      type="text"
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="Cooperative registration number"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      President&apos;s Name *
                    </label>
                    <input
                      type="text"
                      value={president}
                      onChange={(e) => setPresident(e.target.value)}
                      placeholder="Full name of President"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      Secretary&apos;s Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={secretary}
                      onChange={(e) => setSecretary(e.target.value)}
                      placeholder="Full name of Secretary"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      Contact Phone *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. 08012345678"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      Approximate Number of Members *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={members}
                      onChange={(e) => setMembers(e.target.value)}
                      placeholder="e.g. 120"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-mono outline-none"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-white mb-1">
                      Photo of Registration Certificate *
                    </label>
                    <label
                      className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-400 px-3 py-3 text-xs font-bold cursor-pointer hover:bg-slate-100 transition-colors"
                      style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {certificateFile
                          ? certificateFile.name
                          : "Choose certificate photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setCertificateFile(file);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {applyError && (
                    <div className="p-3 rounded-xl bg-red-950/90 border border-red-700 text-white text-xs flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <span>{applyError}</span>
                    </div>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-3 rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider cursor-pointer"
                    >
                      {submitting ? "Submitting..." : "Submit Application"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowApplyForm(false);
                        setApplyError("");
                      }}
                      className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
