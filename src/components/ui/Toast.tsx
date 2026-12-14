"use client";

import * as React from "react";
import {
  CheckCircle,
  XCircle,
  Warning,
  Info,
  X,
} from "@phosphor-icons/react";
import { pauseToast, resumeToast, useToastStore, ToastItem, ToastType } from "@/hooks/useToast";
import { useAdminTokens } from "@/context/AdminStyleContext";
import { cn } from "@/lib/utils";

const toastIconMap: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle weight="fill" size={20} className="text-success-600 shrink-0" />,
  error: <XCircle weight="fill" size={20} className="text-error-600 shrink-0" />,
  warning: <Warning weight="fill" size={20} className="text-warning-600 shrink-0" />,
  info: <Info weight="fill" size={20} className="text-info-600 shrink-0" />,
};

const toastBorder: Record<ToastType, string> = {
  success: "border-l-success-600",
  error: "border-l-error-600",
  warning: "border-l-warning-600",
  info: "border-l-info-600",
};

export function ToastItemView({ toast }: { toast: ToastItem }) {
  const standard = useAdminTokens();
  const dismiss = useToastStore((state) => state.dismiss);
  React.useEffect(() => {
    if (standard) return () => resumeToast(toast.id);
  }, [standard, toast.id]);

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      onMouseEnter={standard ? () => pauseToast(toast.id) : undefined}
      onMouseLeave={standard ? () => resumeToast(toast.id) : undefined}
      className={cn(
        "pointer-events-auto bg-white rounded-xl shadow-md p-4 flex items-start gap-3 border border-neutral-100 animate-slide-in-right",
        "w-full transition-all",
        standard && "rounded-lg border-neutral-200 border-l-4 shadow-[0_4px_16px_rgba(0,0,0,0.1)] [animation-duration:300ms] motion-reduce:animate-none",
        standard && toastBorder[toast.type]
      )}
    >
      <div className={standard ? undefined : "pt-0.5"}>{toastIconMap[toast.type]}</div>
      <div className={standard ? "flex-1 text-xs leading-[18px] tracking-[0.01em] text-neutral-600 break-words" : "flex-1 text-sm text-neutral-800 break-words"}>{toast.message}</div>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => dismiss(toast.id)}
        className={cn("text-neutral-400 hover:text-neutral-700 transition-colors p-0.5 rounded-lg hover:bg-neutral-100", standard && "p-0")}
      >
        <X size={16} />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const standard = useAdminTokens();
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);
  React.useEffect(() => {
    if (standard) toasts.slice(0, -3).forEach(({ id }) => dismiss(id));
  }, [standard, toasts, dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className={cn(
        "fixed top-4 right-4 z-[60] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none",
        standard && "top-6 right-6 w-[360px] max-w-[calc(100vw-3rem)]"
      )}
    >
      {(standard ? toasts.slice(-3).reverse() : toasts).map((toast) => (
        <ToastItemView key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
