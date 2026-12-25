"use client";

import { Info, WarningCircle, X, type Icon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAdminTokens } from "@/context/AdminStyleContext";
import { cn } from "@/lib/utils";

interface ConfirmationHeadingProps {
  title: string;
  description: string;
  icon: Icon;
  tone: "warning" | "danger" | "primary";
  pending: boolean;
  onClose: () => void;
}

export function ConfirmationHeading({ title, description, icon: Icon, tone, pending, onClose }: ConfirmationHeadingProps) {
  return (
    <div className="flex items-start gap-3">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl",
        tone === "warning" ? "bg-warning-100 text-warning-700" :
        tone === "danger" ? "bg-error-100 text-error-700" : "bg-primary-100 text-primary-700")}>
        <Icon weight="duotone" size={24} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 space-y-1 [overflow-wrap:anywhere]" aria-live="polite">
        <h2 className="text-xl font-semibold leading-7 text-neutral-950">{title}</h2>
        <p className="text-sm leading-[22px] text-neutral-600">{description}</p>
      </div>
      <button type="button" aria-label="Đóng" disabled={pending} onClick={onClose}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100">
        <X size={18} />
      </button>
    </div>
  );
}

interface ConfirmDialogProps {
  subject?: string;
  detail?: string;
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  size?: "sm" | "md" | "lg";
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  subject,
  detail,
  confirmLabel,
  cancelLabel = "Quay lại",
  destructive = false,
  loading = false,
  size = "md",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const standard = useAdminTokens();
  const buttonClass = standard
    ? "h-11 px-6 rounded-lg text-sm leading-[22px] whitespace-nowrap"
    : "min-h-10 px-4 text-sm font-semibold rounded-lg";
  const handleClose = () => {
    if (!loading) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      hideHeader
      size={size}
      closeOnOverlayClick={!loading}
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant={standard ? "ghost" : "outlined"}
            size="sm"
            onClick={handleClose}
            disabled={loading}
            className={cn(buttonClass, standard && "px-3 hover:text-primary-600")}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "destructive" : "primary"}
            size="sm"
            onClick={onConfirm}
            loading={loading}
            aria-label={standard ? confirmLabel : undefined}
            className={cn(
              buttonClass,
              standard && !destructive && "grad-nebula grad-nebula-hover shadow-nebula hover:brightness-100 active:brightness-100",
              standard && "active:scale-[0.98] disabled:opacity-100 [&>svg]:m-0 [&>svg]:size-5"
            )}
          >
            {standard && loading ? null : confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 pb-5">
        <ConfirmationHeading title={title} description={description} icon={destructive ? WarningCircle : Info}
          tone={destructive ? "danger" : "primary"} pending={loading} onClose={handleClose} />
        {subject && (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm leading-[22px] [overflow-wrap:anywhere]">
            <p className="font-semibold text-neutral-900">{subject}</p>
            {detail && <p className="text-neutral-600">{detail}</p>}
          </div>
        )}
      </div>
    </Modal>
  );
}

