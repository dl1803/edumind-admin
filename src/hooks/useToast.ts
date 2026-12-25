import { create } from "zustand";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (type: ToastType, message: string) => string;
  dismiss: (id: string) => void;
}

type ToastTimer = {
  handle: ReturnType<typeof setTimeout> | null;
  startedAt: number;
  remaining: number;
};

const toastTimers = new Map<string, ToastTimer>();

function clearToastTimer(id: string) {
  const timer = toastTimers.get(id);
  if (timer?.handle != null) clearTimeout(timer.handle);
  toastTimers.delete(id);
}

export function pauseToast(id: string) {
  const timer = toastTimers.get(id);
  if (timer?.handle == null) return;
  clearTimeout(timer.handle);
  timer.handle = null;
  timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
}

export function resumeToast(id: string) {
  const timer = toastTimers.get(id);
  if (!timer || timer.handle != null) return;
  timer.startedAt = Date.now();
  timer.handle = setTimeout(() => useToastStore.getState().dismiss(id), timer.remaining);
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (type, message) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => {
      const updated = [...state.toasts, { id, type, message }];
      if (updated.length > 5) {
        const removed = updated.shift();
        if (removed) clearToastTimer(removed.id);
      }
      return { toasts: updated };
    });

    toastTimers.set(id, { handle: null, startedAt: 0, remaining: 5000 });
    resumeToast(id);

    return id;
  },
  dismiss: (id) => {
    clearToastTimer(id);
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));

export const toast = {
  success: (message: string) => useToastStore.getState().push("success", message),
  error: (message: string) => useToastStore.getState().push("error", message),
  warning: (message: string) => useToastStore.getState().push("warning", message),
  info: (message: string) => useToastStore.getState().push("info", message),
};

export function useToast() {
  return {
    toast,
    showToast: ({ type, message }: { type: ToastType; message: string }) => toast[type](message),
  };
}
