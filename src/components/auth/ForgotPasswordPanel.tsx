"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import { DEMO_STAFF_CREDENTIALS } from "@/data/authDemo.data";
import { Button } from "@/components/ui";

interface ForgotPasswordPanelProps {
  initialEmail?: string;
  onBackToLogin: () => void;
}

export function ForgotPasswordPanel({
  initialEmail = "",
  onBackToLogin,
}: ForgotPasswordPanelProps) {
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    email: string;
    staffName: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessInfo(null);

    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      setErrorMsg("Enter a valid staff email address (e.g., clara@brewandbite.cafe).");
      return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 450));

    const match = DEMO_STAFF_CREDENTIALS.find(
      (s) => s.email.toLowerCase() === clean
    );
    if (!match) {
      setLoading(false);
      setErrorMsg(
        `Sample demo error: "${clean}" is not registered in the Brew & Bite staff directory. Try clara@brewandbite.cafe or nora@brewandbite.cafe.`
      );
      return;
    }

    setLoading(false);
    setSuccessInfo({ email: match.email, staffName: match.name });
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Studio Sign In
      </button>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7C1835]">
          Demo Account Recovery
        </p>
        <h2 className="mt-1 font-display text-2xl font-bold text-[#362019]">
          Reset Staff Password
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#6E5248]">
          Frontend-only simulation: enter a demo staff email to preview reset validation and confirmation states. No real email is sent.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {DEMO_STAFF_CREDENTIALS.slice(0, 4).map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setEmail(s.email);
              setErrorMsg(null);
            }}
            className="rounded-full border border-[#362019]/15 bg-[#F7EFE7] px-3 py-1 text-[11px] font-semibold text-[#362019] hover:border-[#7C1835] cursor-pointer"
          >
            {s.email}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setEmail("unknown@example.com");
            setErrorMsg(null);
          }}
          className="rounded-full border border-rose-700/20 bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 cursor-pointer"
        >
          Test Unknown Email Error
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="forgot-staff-email"
            className="block text-xs font-semibold uppercase tracking-wider text-[#6E5248]"
          >
            Work Email Address
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
            <input
              id="forgot-staff-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nora@brewandbite.cafe"
              className="w-full rounded-2xl border border-[#362019]/15 bg-white py-2.5 pl-10 pr-4 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-700/20 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successInfo && (
          <div className="rounded-2xl border border-emerald-700/20 bg-emerald-50 p-4 text-xs text-emerald-950 space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              Simulated Reset Link Prepared for {successInfo.staffName}
            </div>
            <p className="text-emerald-900/90">
              In production, a time-limited reset token would be sent to{" "}
              <strong>{successInfo.email}</strong>. Because this is a frontend-only demo, no email was transmitted and you can sign back in with sample credentials.
            </p>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparing Demo Reset...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Send Reset Instructions (Demo)
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
