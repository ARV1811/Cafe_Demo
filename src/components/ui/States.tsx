import React from "react";
import { AlertCircle, RefreshCw, UtensilsCrossed } from "lucide-react";
import { Button } from "./Button";

export function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#362019]/8 bg-[#FFFBF7] p-4 shadow-card animate-pulse">
      <div className="h-52 w-full rounded-2xl bg-[#FFF0E5]" />
      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-5 w-2/3 rounded-full bg-[#FFF0E5]" />
          <div className="h-5 w-14 rounded-full bg-[#FFF0E5]" />
        </div>
        <div className="h-3.5 w-full rounded-full bg-[#FFF0E5]" />
        <div className="h-3.5 w-4/5 rounded-full bg-[#FFF0E5]" />
        <div className="pt-2 flex items-center justify-between">
          <div className="h-6 w-16 rounded-full bg-[#FFF0E5]" />
          <div className="h-9 w-28 rounded-full bg-[#FFF0E5]" />
        </div>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-[#362019]/10 bg-[#FFF0E5]/60 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#FFFBF7] text-[#7C1835] shadow-card">
        {icon ?? <UtensilsCrossed className="h-6 w-6" />}
      </div>
      <h3 className="font-display text-2xl font-semibold text-[#362019]">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-[#6E5248]">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="primary" size="md" className="mt-6">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-[#7C1835]/20 bg-[#FFF0E5] px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#7C1835]/10 text-[#7C1835]">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="font-display text-xl font-semibold text-[#362019]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-[#6E5248]">{message}</p>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm" className="mt-5">
          <RefreshCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
      )}
    </div>
  );
}
