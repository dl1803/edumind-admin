import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "@/hooks/useToast";
import { settingsService } from "@/services/settings.service";
import type { SystemSettings, UpdateSettingsResult } from "@/types/settings.types";
import { SettingsForm } from "../SettingsForm";

jest.mock("@/services/settings.service", () => ({
  ...jest.requireActual("@/services/settings.service"),
  settingsService: { updateSettings: jest.fn() },
}));

jest.mock("@/hooks/useToast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const settings: SystemSettings = {
  order_ttl_seconds: 120,
  llm_primary_model: "model-example-a",
  llm_fallback_model: "model-example-b",
};
const updateSettings = jest.mocked(settingsService.updateSettings);

function renderSettings() {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <SettingsForm settings={settings} />
    </QueryClientProvider>
  );
  return (element: HTMLElement) => act(async () => { fireEvent.click(element); });
}

function saveButton() {
  return screen.getByRole("button", { name: "Lưu thay đổi" });
}

function unloadAttempt() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

it("chỉ gửi giá trị thực sự đổi theo đơn vị API, chặn lưu trùng khi đang gửi và bỏ trạng thái nháp sau khi lưu", async () => {
  let resolveSave!: (result: UpdateSettingsResult) => void;
  updateSettings.mockImplementation(() => new Promise((resolve) => { resolveSave = resolve; }));
  const click = renderSettings();
  expect(saveButton()).toBeDisabled();
  expect(unloadAttempt()).toBe(false);

  const fallback = screen.getByRole("textbox", { name: "AI dự phòng" });
  fireEvent.change(fallback, { target: { value: " model-example-b " } });
  await click(screen.getByRole("tab", { name: "Thanh toán" }));
  const ttl = screen.getByRole("spinbutton", { name: "Thời gian chờ thanh toán" });
  expect(ttl).toHaveValue(2);
  fireEvent.change(ttl, { target: { value: "3" } });
  expect(unloadAttempt()).toBe(true);

  await click(saveButton());
  await waitFor(() => expect(saveButton()).toBeDisabled());
  expect(ttl).toHaveAttribute("readonly");
  const save = saveButton();
  await click(save);
  const form = save.closest("form");
  if (!form) throw new Error("Nút lưu phải nằm trong form cài đặt.");
  await act(async () => { fireEvent.submit(form); });
  expect(updateSettings.mock.calls).toEqual([[{ order_ttl_seconds: 180 }]]);

  await act(async () => {
    resolveSave({ updatedKeys: ["order_ttl_seconds"], message: "saved" });
  });
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã lưu cài đặt hệ thống."));
  expect(ttl).toHaveValue(3);
  expect(saveButton()).toBeDisabled();
  expect(ttl).not.toHaveAttribute("readonly");
  expect(unloadAttempt()).toBe(false);
});

it("mở tab chứa trường lỗi, đưa focus về trường đó và không gửi cài đặt sai", async () => {
  const click = renderSettings();
  const model = screen.getByRole("textbox", { name: "AI chính" });
  const scrollIntoView = jest.fn();
  Object.defineProperty(model, "scrollIntoView", { value: scrollIntoView });
  fireEvent.change(model, { target: { value: "" } });
  await click(screen.getByRole("tab", { name: "Thanh toán" }));
  await click(saveButton());

  await waitFor(() => expect(model).toHaveFocus());
  expect(screen.getByRole("tab", { name: "Trợ giảng AI" })).toHaveAttribute("aria-selected", "true");
  expect(model).toHaveAttribute("aria-invalid", "true");
  expect(scrollIntoView).toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent("Không được để trống");
  expect(updateSettings).not.toHaveBeenCalled();
});

it("báo thiếu quyền 403 và giữ giá trị nháp để người dùng có thể hoàn tác", async () => {
  updateSettings.mockRejectedValueOnce({
    response: { status: 403, data: { error: { code: "FORBIDDEN" } } },
  });
  const click = renderSettings();
  const model = screen.getByRole("textbox", { name: "AI chính" });
  await act(async () => {
    fireEvent.change(model, { target: { value: "model-example-c" } });
  });
  await click(saveButton());

  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Bạn không có quyền thực hiện"));
  expect(model).toHaveValue("model-example-c");
  expect(saveButton()).toBeEnabled();
  expect(unloadAttempt()).toBe(true);
  expect(updateSettings.mock.calls).toEqual([[{ llm_primary_model: "model-example-c" }]]);
  expect(toast.success).not.toHaveBeenCalled();

  await click(screen.getByRole("button", { name: "Hoàn tác thay đổi" }));
  expect(model).toHaveValue("model-example-a");
  expect(saveButton()).toBeDisabled();
  expect(unloadAttempt()).toBe(false);
});
