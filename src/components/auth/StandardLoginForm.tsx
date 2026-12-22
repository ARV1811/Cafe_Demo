"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import {
  DEMO_STAFF_CREDENTIALS,
  DemoEmployeeCredential,
} from "@/data/authDemo.data";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

interface StandardLoginFormProps {
  onSuccess: (employee: DemoEmployeeCredential) => void;
  onForgotPassword: (prefillEmail?: string) => void;
}

export function StandardLoginForm({
  onSuccess,
  onForgotPassword,
}: StandardLoginFormProps) {
  const [identifier, setIdentifier] = useState("clara@brewandbite.cafe");
  const [password, setPassword] = useState("owner123");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handlePrefill = (cred: DemoEmployeeCredential) => {
    setIdentifier(cred.email);
    setPassword(cred.demoPassword);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password.trim()) {
      setErrorMsg("Enter both a sample email/username and password.");
      return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 420));

    const match = DEMO_STAFF_CREDENTIALS.find(
      (s) =>
        s.email.toLowerCase() === cleanId ||
        s.username.toLowerCase() === cleanId
    );

    if (!match) {
      setLoading(false);
      setErrorMsg(
        "No matching demo staff account found. Pick one of the sample accounts below or try clara@brewandbite.cafe."
      );
      return;
    }

    if (match.demoPassword !== password) {
      setLoading(false);
      setErrorMsg(
        `Incorrect sample password for ${match.name}. Hint: try "${match.demoPassword}".`
      );
      return;
    }

    setSuccessMsg(
      `Welcome back, ${match.name} (${match.role.toUpperCase()}). Redirecting to Studio...`
    );
    setLoading(false);
    setTimeout(() => onSuccess(match), 280);
  };

  // Unique one per role for clean 1-click autofill chips
  const roleSamples = ["owner", "manager", "chef", "waiter", "cashier"]
    .map((r) => DEMO_STAFF_CREDENTIALS.find((s) => s.role === r))
    .filter(Boolean) as DemoEmployeeCredential[];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-[#362019]/10 bg-[#F7EFE7]/75 p-3">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7C1835]">
          <Sparkles className="h-3.5 w-3.5" />
          One-Click Sample Credentials
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {roleSamples.map((cred) => {
            const active =
              identifier.trim().toLowerCase() === cred.email.toLowerCase();
            return (
              <button
                key={cred.id}
                type="button"
                onClick={() => handlePrefill(cred)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-[#7C1835] bg-[#7C1835] text-[#FFFBF7]"
                    : "border-[#362019]/15 bg-white text-[#362019] hover:border-[#7C1835]/40"
                )}
              >
                {cred.role.charAt(0).toUpperCase() + cred.role.slice(1)} (
                {cred.username})
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label
          htmlFor="demo-login-email"
          className="block text-xs font-semibold uppercase tracking-wider text-[#6E5248]"
        >
          Staff Email or Username
        </label>
        <div className="relative mt-1.5">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
          <input
            id="demo-login-email"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="clara@brewandbite.cafe or clara"
            autoComplete="username"
            className="w-full rounded-2xl border border-[#362019]/15 bg-white py-2.5 pl-10 pr-4 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label
            htmlFor="demo-login-password"
            className="block text-xs font-semibold uppercase tracking-wider text-[#6E5248]"
          >
            Demo Password
          </label>
          <button
            type="button"
            onClick={() => onForgotPassword(identifier)}
            className="text-xs font-semibold text-[#7C1835] hover:underline cursor-pointer"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative mt-1.5">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E5248]" />
          <input
            id="demo-login-password"
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter sample password"
            autoComplete="current-password"
            className="w-full rounded-2xl border border-[#362019]/15 bg-white py-2.5 pl-10 pr-11 text-sm text-[#362019] focus:border-[#7C1835] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-700/20 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-emerald-700/20 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          <span>{successMsg}</span>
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
            Signing into Studio...
          </>
        ) : (
          <>
            Sign In (Demo Mode)
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
