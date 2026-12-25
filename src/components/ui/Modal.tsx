"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useAdminTokens } from "@/context/AdminStyleContext";

export function DialogSurface(props: React.HTMLAttributes<HTMLDivElement>) {
  const surface = React.useRef<HTMLDivElement>(null);
  // Capture before mounting children so an autoFocus input can't replace the opener.
  const [opener] = React.useState(() => document.activeElement);

  React.useEffect(() => {
    const panel = surface.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);

  function keepFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab" || event.defaultPrevented) return;
    const panel = event.currentTarget;
    const controls = Array.from(panel.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]'
    )).filter(el => el.tabIndex >= 0 && !el.matches(":disabled") &&
      el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden");
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || event.target === panel || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  return <div {...props} ref={surface} role="dialog" aria-modal="true" tabIndex={-1} onKeyDown={keepFocus} />;
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  closeOnOverlayClick?: boolean;
  hideHeader?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
  closeOnOverlayClick = true,
  hideHeader = false,
}: ModalProps) {
  const standard = useAdminTokens();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const sizeClasses = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
  };

  return createPortal(
    <DialogSurface
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => {
        if (closeOnOverlayClick && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={cn("fixed inset-0 bg-black/50 animate-fade-in", standard && "[animation-duration:200ms] motion-reduce:animate-none")}
        onClick={() => {
          if (closeOnOverlayClick) onClose();
        }}
      />
      <div
        className={cn(
          "relative z-10 w-full rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] overflow-y-auto animate-fade-in",
          sizeClasses[size],
          standard && "max-w-[400px] shadow-[0_8px_32px_rgba(0,0,0,0.2)] animate-[admin-dialog_200ms_ease-out] motion-reduce:animate-none"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {!hideHeader && (
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
            {title && <h3 className={cn("text-lg font-semibold text-neutral-950", standard && "text-xl")}>{title}</h3>}
            <button
              type="button"
              aria-label="Đóng"
              onClick={onClose}
              className="rounded-lg p-1 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className={cn(!hideHeader && "py-4", "text-neutral-700")}>{children}</div>
        {footer && <div className="pt-3 border-t border-neutral-100 flex justify-end gap-3">{footer}</div>}
      </div>
    </DialogSurface>,
    document.body
  );
}
