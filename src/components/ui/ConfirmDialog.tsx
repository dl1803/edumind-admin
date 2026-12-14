"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAdminTokens } from "@/context/AdminStyleContext";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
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
  confirmLabel,
  cancelLabel = "Quay lại",
  destructive = false,
  loading = false,
  size = "sm",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const standard = useAdminTokens();
  const buttonClass = standard
    ? "h-11 px-6 rounded-lg text-sm leading-[22px] whitespace-nowrap"
    : "h-9 px-4 text-xs font-semibold whitespace-nowrap rounded-xl";
  const handleClose = () => {
    if (!loading) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      size={size}
      closeOnOverlayClick={!loading}
      footer={
        <>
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
        </>
      }
    >
      <p className={cn("text-sm leading-relaxed text-neutral-700", standard && "leading-[22px]")}>{description}</p>
    </Modal>
  );
}

