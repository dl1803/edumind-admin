import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { FolderPlus, X, Plus } from "@phosphor-icons/react";
import { DialogSurface } from "@/components/ui/Modal";

interface AddChapterModalProps {
  open: boolean;
  nextOrder?: number;
  onClose: () => void;
  onSubmit: (chapter: { title: string; description?: string; order: number }) => void;
}

export function AddChapterModal({
  open,
  nextOrder = 1,
  onClose,
  onSubmit,
}: AddChapterModalProps) {
  const [mounted, setMounted] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      setError(null);
    }
  }, [open]);

  useEffect(() => {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Vui lòng nhập tên chương học");
      return;
    }
    onSubmit({
      title: trimmedTitle,
      description: description.trim() || undefined,
      order: nextOrder,
    });
    onClose();
  };

  const formattedOrder = String(nextOrder).padStart(2, "0");

  return createPortal(
    <div className="fixed inset-0 m-0 p-4 z-50 flex items-center justify-center">
      {/* Backdrop Overlay */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        data-testid="modal-backdrop"
      />

      {/* Centered Modal */}
      <DialogSurface
        aria-labelledby="add-chapter-heading"
        className="relative z-10 max-h-full w-full max-w-[480px] overflow-y-auto rounded-2xl bg-white shadow-[0_12px_32px_rgba(0,0,0,0.16)] motion-safe:animate-fade-in"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-2 border-b border-neutral-200 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="hidden size-10 shrink-0 place-items-center rounded-lg bg-primary-50 text-primary-700 sm:grid">
              <FolderPlus size={20} aria-hidden="true" />
            </div>
            <div>
              <h3 id="add-chapter-heading" className="text-lg font-semibold leading-[26px] text-neutral-900">Thêm chương học mới</h3>
              <p className="mt-1 text-xs leading-[18px] text-neutral-600">
                Thiết lập cấu trúc chương cho khóa học hiện tại
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 focus-visible:outline-primary-700"
            title="Đóng modal"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="space-y-5 p-4 text-sm leading-[22px] sm:p-6">
          {/* Field 1: Tên chương học */}
          <div>
            <label htmlFor="chapter-title" className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Tên chương học <span className="text-error-600">*</span>
            </label>
            <div className="flex">
              <span className="inline-flex h-10 shrink-0 items-center rounded-l-lg border border-r-0 border-neutral-300 bg-neutral-50 px-2 text-neutral-700 sm:px-3">
                Chương {formattedOrder}
              </span>
              <input
                id="chapter-title"
                aria-invalid={!!error}
                aria-describedby={error ? "chapter-title-error" : undefined}
                type="text"
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ví dụ: Lập trình Hướng đối tượng (OOP) trong Python..."
                className="h-10 min-w-0 flex-1 rounded-r-lg border border-neutral-300 px-3 text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-600"
              />
            </div>
            {error && <p role="alert" id="chapter-title-error" className="mt-1 text-xs leading-[18px] text-error-700">{error}</p>}
          </div>

          {/* Field 2: Mô tả tóm tắt chương */}
          <div>
            <label htmlFor="chapter-description" className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Mô tả tóm tắt chương <span className="font-normal text-neutral-600">(Tùy chọn)</span>
            </label>
            <textarea
              id="chapter-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập tóm tắt nội dung chính và kết quả đầu ra sau khi học viên hoàn thành chương học này..."
              className="w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>

          {/* Modal Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200 pt-4 leading-5">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-neutral-300 px-4 font-medium text-neutral-700 hover:bg-neutral-50 focus-visible:outline-primary-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 font-medium text-white hover:bg-primary-800 focus-visible:outline-primary-700 active:bg-primary-900"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Thêm chương</span>
            </button>
          </div>
        </form>
      </DialogSurface>
    </div>,
    document.body
  );
}
