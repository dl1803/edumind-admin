import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "@/hooks/useToast";
import { settingsService } from "@/services/settings.service";
import type { SystemSettings, UpdateSettingsResult } from "@/types/settings.types";
import SettingsPage from "@/app/(dashboard)/settings/page";
import { SettingsForm } from "../SettingsForm";

jest.mock("@/services/settings.service", () => ({
  ...jest.requireActual("@/services/settings.service"),
  settingsService: { getSettings: jest.fn(), updateSettings: jest.fn() },
}));

jest.mock("@/hooks/useToast", () => ({
  toast: { success: jest.fn(), info: jest.fn(), error: jest.fn() },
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
  jest.mocked(settingsService.getSettings).mockResolvedValueOnce({ ...settings, order_ttl_seconds: 180 });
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

it("ẩn cả cấu hình đã lưu trong cache khi GET trả 403", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["admin-settings"], settings);
  jest.mocked(settingsService.getSettings).mockRejectedValueOnce({ response: { status: 403 } });
  render(<QueryClientProvider client={client}><SettingsPage /></QueryClientProvider>);
  expect(await screen.findByRole("alert")).toHaveTextContent("Bạn không có quyền thực hiện");
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(screen.queryByDisplayValue("model-example-a")).not.toBeInTheDocument();
  expect(updateSettings).not.toHaveBeenCalled();
});

it("chỉ đánh dấu trường khác giá trị gốc và hoàn tác trên cả hai tab mà không gửi", async () => {
  const click = renderSettings();
  const primary = screen.getByLabelText("AI chính");
  const fallback = screen.getByLabelText("AI dự phòng");
  fireEvent.change(primary, { target: { value: "changed" } });
  fireEvent.change(fallback, { target: { value: "another" } });
  await waitFor(() => expect(screen.getAllByText("Đã thay đổi")).toHaveLength(2));
  fireEvent.change(primary, { target: { value: settings.llm_primary_model } });
  await waitFor(() => expect(screen.getAllByText("Đã thay đổi")).toHaveLength(1));
  await click(screen.getByRole("tab", { name: "Thanh toán" }));
  await click(screen.getByRole("button", { name: "Hoàn tác thay đổi" }));
  expect(screen.queryByText("Đã thay đổi")).not.toBeInTheDocument();
  expect(fallback).toHaveValue(settings.llm_fallback_model);
  expect(saveButton()).toBeDisabled();
  expect(updateSettings).not.toHaveBeenCalled();
});

it("đưa focus về lỗi máy chủ trên tab khác và giữ giá trị khi gửi một khóa", async () => {
  updateSettings.mockRejectedValueOnce({ response: { status: 400, data: { error: {
    code: "INVALID_SETTING_VALUE", details: { llm_primary_model: "Mô hình chưa khả dụng" },
  } } } });
  const click = renderSettings();
  const model = screen.getByLabelText("AI chính");
  Object.defineProperty(model, "scrollIntoView", { value: jest.fn() });
  fireEvent.change(model, { target: { value: "new-model" } });
  await click(screen.getByRole("tab", { name: "Thanh toán" }));
  await click(saveButton());
  await waitFor(() => expect(model).toHaveFocus());
  expect(screen.getByRole("alert")).toHaveTextContent("Mô hình chưa khả dụng");
  expect(model).toHaveValue("new-model");
  expect(updateSettings.mock.calls).toEqual([[{ llm_primary_model: "new-model" }]]);
});

it("chỉ có tab video khi thiếu các nhóm khác, đổi MB về byte và chặn lần bấm tiếp theo", async () => {
  jest.mocked(settingsService.getSettings).mockResolvedValueOnce({ upload_max_part_bytes: 12 * 1024 ** 2 });
  let finish!: (result: UpdateSettingsResult) => void;
  updateSettings.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsForm settings={{ upload_max_part_bytes: 8 * 1024 ** 2 }} />
    </QueryClientProvider>
  );
  expect(screen.getAllByRole("tab")).toHaveLength(1);
  expect(screen.getByRole("tab", { name: "Video và lưu trữ" })).toHaveAttribute("aria-selected", "true");
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "12" } });
  await waitFor(() => expect(saveButton()).toBeEnabled());
  fireEvent.click(saveButton());
  await waitFor(() => expect(saveButton()).toHaveAttribute("aria-busy", "true"));
  fireEvent.click(saveButton());
  expect(updateSettings.mock.calls).toEqual([[{ upload_max_part_bytes: 12 * 1024 ** 2 }]]);
  await act(async () => { finish({ updatedKeys: ["upload_max_part_bytes"], message: "OK" }); });
  await waitFor(() => expect(saveButton()).toHaveAttribute("aria-busy", "false"));
});

it("giữ phần chưa lưu sau khi máy chủ chỉ cập nhật một khóa", async () => {
  const click = renderSettings();
  const field = screen.getByRole("textbox", { name: "AI dự phòng" });
  Object.defineProperty(field, "scrollIntoView", { value: jest.fn() });
  fireEvent.change(field, { target: { value: "model-next" } });
  fireEvent.change(screen.getByRole("textbox", { name: "AI chính" }), { target: { value: "model-new" } });
  const current = { ...settings, llm_primary_model: "model-new" };
  jest.mocked(settingsService.getSettings).mockResolvedValue(current);
  updateSettings.mockResolvedValueOnce({ updatedKeys: ["llm_primary_model"], message: "" })
    .mockResolvedValueOnce({ updatedKeys: [], message: "" });
  await waitFor(() => expect(saveButton()).toBeEnabled());
  await click(saveButton());
  await waitFor(() => expect(updateSettings.mock.calls[0]?.[0]).toEqual({
    llm_primary_model: "model-new", llm_fallback_model: "model-next",
  }));
  expect(await screen.findByText(/Chưa xác nhận được 1\/2/)).toBeInTheDocument();
  expect(field).toHaveValue("model-next");
  expect(saveButton()).toBeEnabled();
  await click(saveButton());
  expect(await screen.findByText(/Chưa xác nhận được 1\/1/)).toBeInTheDocument();
  expect(updateSettings.mock.calls[1][0]).toEqual({ llm_fallback_model: "model-next" });
  expect(toast.success).not.toHaveBeenCalled();
  expect(settingsService.getSettings).toHaveBeenCalledTimes(2);
});

it("giữ nháp và chặn gửi lại khi GET sau lưu lỗi, kiểm tra lại chỉ bằng GET", async () => {
  const client = new QueryClient();
  const get = jest.mocked(settingsService.getSettings);
  get.mockResolvedValueOnce(settings)
    .mockRejectedValueOnce({ response: { status: 500 } })
    .mockResolvedValueOnce({ ...settings, llm_primary_model: "model-next" });
  updateSettings.mockResolvedValueOnce({ updatedKeys: ["llm_primary_model"], message: "" });
  render(<QueryClientProvider client={client}><SettingsPage /></QueryClientProvider>);
  const field = await screen.findByRole("textbox", { name: "AI chính" });
  fireEvent.change(field, { target: { value: "model-next" } });
  await waitFor(() => expect(saveButton()).toBeEnabled());
  fireEvent.click(saveButton());
  const reload = await screen.findByRole("button", { name: "Tải lại cấu hình" });
  expect(field).toHaveValue("model-next");
  expect(saveButton()).toBeDisabled();
  fireEvent.click(reload);
  await waitFor(() => expect(screen.queryByText("Tải lại cấu hình")).toBeNull());
  expect(field).toHaveValue("model-next");
  expect(saveButton()).toBeDisabled();
  expect(get).toHaveBeenCalledTimes(3);
  expect(updateSettings).toHaveBeenCalledTimes(1);
  expect(toast.success).not.toHaveBeenCalled();
});
