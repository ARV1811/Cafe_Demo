"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Delete,
  KeyRound,
  Loader2,
} from "lucide-react";
import {
  DEMO_STAFF_CREDENTIALS,
  DemoEmployeeCredential,
} from "@/data/authDemo.data";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

interface QuickStaffPinLoginProps {
  onSuccess: (employee: DemoEmployeeCredential) => void;
}

export function QuickStaffPinLogin({ onSuccess }: QuickStaffPinLoginProps) {
  const [selectedId, setSelectedId] = useState<string>(
    DEMO_STAFF_CREDENTIALS.find((s) => s.role === "waiter")?.id ??
      DEMO_STAFF_CREDENTIALS[0]?.id ??
      ""
  );
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedEmployee =
    DEMO_STAFF_CREDENTIALS.find((s) => s.id === selectedId) ??
    DEMO_STAFF_CREDENTIALS[0];

  const submitPin = useCallback(
    async (candidatePin: string) => {
      if (!selectedEmployee || loading) return;
      if (candidatePin.length < 4) {
        setErrorMsg("Enter all 4 digits of the staff demo PIN.");
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      await new Promise((r) => setTimeout(r, 320));

      if (candidatePin !== selectedEmployee.demoPin) {
        setLoading(false);
        setPin("");
        setErrorMsg(
          `Invalid PIN for ${selectedEmployee.name}. Demo PIN hint: ${selectedEmployee.demoPin}`
        );
        return;
      }

      setSuccessMsg(
        `Verified ${selectedEmployee.name} (${selectedEmployee.role.toUpperCase()}). Opening workspace...`
      );
      setLoading(false);
      setTimeout(() => onSuccess(selectedEmployee), 220);
    },
    [selectedEmployee, loading, onSuccess]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (loading) return;
      setErrorMsg(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => submitPin(next), 120);
        }
        return next;
      });
    },
    [loading, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (loading) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }, [loading]);

  // Support physical keyboard digits cleanly on desktop/laptop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Enter" && pin.length === 4) {
        submitPin(pin);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDigit, handleBackspace, pin, submitPin]);

  return (
    <div className="space-y-4">
      {/* Employee Selector Strip */}
      <div>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            1. Select Staff Member
          </p>
          {selectedEmployee && (
            <button
              type="button"
              onClick={() => {
                setPin(selectedEmployee.demoPin);
                setErrorMsg(null);
                setTimeout(() => submitPin(selectedEmployee.demoPin), 100);
              }}
              className="text-[11px] font-semibold text-[#7C1835] hover:underline cursor-pointer"
            >
              Auto-enter Demo PIN ({selectedEmployee.demoPin})
            </button>
          )}
        </div>

        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_STAFF_CREDENTIALS.map((emp) => {
            const active = emp.id === selectedEmployee?.id;
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => {
                  setSelectedId(emp.id);
                  setPin("");
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-2xl border p-2.5 text-left transition-all cursor-pointer",
                  active
                    ? "border-[#7C1835] bg-[#FFF0E5] ring-2 ring-[#7C1835]/20"
                    : "border-[#362019]/12 bg-white hover:border-[#7C1835]/40"
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      active
                        ? "bg-[#7C1835] text-[#F6D398]"
                        : "bg-[#FCEBDD] text-[#7C1835]"
                    )}
                  >
                    {emp.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#362019]">
                      {emp.name}
                    </p>
                    <p className="truncate text-[10px] uppercase tracking-wider text-[#6E5248]">
                      {emp.role} • {emp.shift.split("•")[0].trim()}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[#F7EFE7] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#7C1835]">
                  {emp.demoPin}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Digit Touch PIN Pad */}
      <div className="rounded-3xl border border-[#362019]/12 bg-[#F7EFE7]/75 p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6E5248]">
            <KeyRound className="h-3.5 w-3.5 text-[#7C1835]" />
            2. Enter 4-Digit Staff PIN
          </span>
          {selectedEmployee && (
            <span className="text-[11px] font-semibold text-[#362019]">
              {selectedEmployee.name}
            </span>
          )}
        </div>

        {/* Visual 4-dot PIN display */}
        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((slot) => {
            const filled = slot < pin.length;
            return (
              <div
                key={slot}
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-2xl border-2 font-display text-xl font-bold transition-all",
                  filled
                    ? "border-[#7C1835] bg-[#7C1835] text-[#F6D398]"
                    : "border-[#362019]/15 bg-white text-[#6E5248]"
                )}
              >
                {filled ? "•" : ""}
              </div>
            );
          })}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-700/20 bg-rose-50 px-3 py-2 text-xs text-rose-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2 rounded-2xl border border-emerald-700/20 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Touch Keypad */}
        <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={loading}
              onClick={() => handleDigit(digit)}
              className="h-11 rounded-2xl border border-[#362019]/12 bg-white font-display text-lg font-bold text-[#362019] shadow-2xs transition-colors hover:border-[#7C1835]/40 hover:bg-[#FFF0E5] active:scale-95 cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setPin("");
              setErrorMsg(null);
            }}
            className="h-11 rounded-2xl border border-[#362019]/12 bg-white text-xs font-semibold text-[#6E5248] hover:bg-[#FFF0E5] cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDigit("0")}
            className="h-11 rounded-2xl border border-[#362019]/12 bg-white font-display text-lg font-bold text-[#362019] shadow-2xs transition-colors hover:border-[#7C1835]/40 hover:bg-[#FFF0E5] active:scale-95 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleBackspace}
            aria-label="Backspace PIN digit"
            className="flex h-11 items-center justify-center rounded-2xl border border-[#362019]/12 bg-white text-[#362019] hover:bg-[#FFF0E5] cursor-pointer"
          >
            <Delete className="h-4 w-4" />
          </button>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={loading || pin.length < 4}
          onClick={() => submitPin(pin)}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking PIN...
            </>
          ) : (
            "Unlock Staff Terminal"
          )}
        </Button>
      </div>
    </div>
  );
}
