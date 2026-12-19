import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { TopBarProvider, useTopBar } from "@/context/TopBarContext";
import { toast } from "@/hooks/useToast";
import { TranscriptConflictError } from "@/lib/transcript";
import { transcriptService } from "@/services/transcript.service";
import type { Transcript } from "@/types/transcript.types";
import VideoTranscriptPage from "../page";

jest.mock("next/navigation", () => {
  const params = new URLSearchParams("videoId=video-example");
  return { useSearchParams: () => params };
});

jest.mock("@/services/transcript.service", () => ({
  isTranscriptMockEnabled: () => false,
  transcriptService: {
    getTranscript: jest.fn(),
    getVersions: jest.fn(),
    saveTranscript: jest.fn(),
    restoreVersion: jest.fn(),
  },
}));

jest.mock("@/hooks/useToast", () => ({
  toast: { success: jest.fn(), error: jest.fn() },
}));

const transcript: Transcript = {
  videoId: "video-example",
  transcriptId: "transcript-example",
  version: 2,
  previewUrl: "",
  videoTitle: "Video mẫu",
  lessonTitle: "Bài giảng mẫu",
  courseTitle: "Khóa học mẫu",
  segments: [{ id: "segment-1", startMs: 1000, endMs: 4000, text: "Lời thoại gốc", edited: false }],
};

const getTranscript = jest.mocked(transcriptService.getTranscript);
const getVersions = jest.mocked(transcriptService.getVersions);
const saveTranscript = jest.mocked(transcriptService.saveTranscript);

function TopBarOutlet() {
  const { breadcrumb, actions } = useTopBar();
  return <header>{breadcrumb}{actions}</header>;
}

function saveButton() {
  return screen.getByRole("button", { name: "Lưu thay đổi phụ đề" });
}

function unloadAttempt() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

async function renderEditor() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <TopBarProvider>
        <TopBarOutlet />
        <VideoTranscriptPage />
      </TopBarProvider>
    </QueryClientProvider>
  );
  const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
  const edit = await screen.findByRole("button", { name: "Chỉnh sửa phụ đề" });
  await waitFor(() => expect(edit).toBeEnabled());
  await click(edit);
  return click;
}

beforeEach(() => {
  jest.resetAllMocks();
  getTranscript.mockResolvedValue(transcript);
  getVersions.mockResolvedValue([{
    version: 1, createdAt: "2026-01-01T00:00:00Z", createdBy: "Người dùng mẫu",
  }]);
});

it("chặn đổi phiên bản khi có nháp và bỏ cảnh báo rời trang sau khi hủy", async () => {
  const click = await renderEditor();
  expect(saveButton()).toBeDisabled();
  await click(screen.getByRole("button", { name: "Lời thoại gốc" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nội dung lời thoại" }), {
    target: { value: "Nháp đang soạn" },
  });

  expect(screen.getByRole("button", { name: /Phiên bản 1/ })).toBeDisabled();
  expect(screen.queryByRole("link", { name: "Xem tiến trình" })).not.toBeInTheDocument();
  expect(unloadAttempt()).toBe(true);

  await click(screen.getByRole("button", { name: "Hủy thay đổi" }));
  expect(screen.getByText("Lời thoại gốc")).toBeInTheDocument();
  expect(screen.queryByText("Nháp đang soạn")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Phiên bản 1/ })).toBeEnabled();
  expect(screen.getByRole("link", { name: "Xem tiến trình" })).toHaveAttribute(
    "href", "/videos/pipeline?videoId=video-example"
  );
  expect(unloadAttempt()).toBe(false);
  expect(saveTranscript).not.toHaveBeenCalled();
});

it("chặn mốc sai và lưu trực tiếp khi chỉ đổi thời gian hợp lệ", async () => {
  saveTranscript.mockImplementation(async (_videoId, segments) => {
    getTranscript.mockResolvedValue({ ...transcript, version: 3, segments });
    return { version: 3, segments, reindexingTriggered: false };
  });
  const click = await renderEditor();
  const end = screen.getByRole("textbox", { name: "Thời điểm kết thúc" });
  fireEvent.change(end, { target: { value: "00:00.500" } });
  fireEvent.keyDown(end, { key: "Enter" });
  expect(end).toHaveAttribute("aria-invalid", "true");
  await click(saveButton());
  expect(saveTranscript).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith("Còn 1 đoạn chưa hợp lệ. Vui lòng sửa trước khi lưu.");

  fireEvent.change(end, { target: { value: "00:05.000" } });
  fireEvent.keyDown(end, { key: "Enter" });
  expect(end).toHaveAttribute("aria-invalid", "false");
  await click(saveButton());
  await screen.findByRole("button", { name: "Chỉnh sửa phụ đề" });

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(saveTranscript.mock.calls).toEqual([[
    "video-example",
    [{ ...transcript.segments[0], endMs: 5000, edited: true }],
    2,
    "transcript-example",
  ]]);
  expect(unloadAttempt()).toBe(false);
});

it("chỉ gửi lời thoại sau xác nhận đồng bộ và cho phép giữ nháp hoặc tải lại khi xung đột", async () => {
  saveTranscript.mockRejectedValue(new TranscriptConflictError());
  const click = await renderEditor();
  await click(screen.getByRole("button", { name: "Lời thoại gốc" }));
  const text = screen.getByRole("textbox", { name: "Nội dung lời thoại" });
  fireEvent.change(text, { target: { value: "Lời thoại đang sửa" } });
  fireEvent.blur(text);

  async function confirmSave() {
    await click(saveButton());
    const dialog = screen.getByRole("dialog", { name: "Lưu thay đổi phụ đề" });
    await click(within(dialog).getByRole("button", { name: "Lưu & Đồng bộ" }));
    return screen.findByRole("dialog", { name: "Phụ đề có phiên bản mới" });
  }

  await click(saveButton());
  const reindex = screen.getByRole("dialog", { name: "Lưu thay đổi phụ đề" });
  expect(saveTranscript).not.toHaveBeenCalled();
  await click(within(reindex).getByRole("button", { name: "Hủy bỏ" }));
  expect(saveTranscript).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Lời thoại đang sửa" })).toBeInTheDocument();

  let conflict = await confirmSave();
  expect(saveTranscript.mock.calls).toEqual([[
    "video-example",
    [{ ...transcript.segments[0], text: "Lời thoại đang sửa", edited: true }],
    2,
    "transcript-example",
  ]]);
  await click(within(conflict).getByRole("button", { name: "Giữ bản nháp" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(screen.getByRole("button", { name: "Lời thoại đang sửa" })).toBeInTheDocument();
  expect(unloadAttempt()).toBe(true);

  conflict = await confirmSave();
  getTranscript.mockResolvedValueOnce({
    ...transcript,
    version: 3,
    segments: [{ ...transcript.segments[0], text: "Lời thoại bản mới" }],
  });
  await click(within(conflict).getByRole("button", { name: "Tải lại" }));
  await screen.findByText("Lời thoại bản mới");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(screen.queryByText("Lời thoại đang sửa")).not.toBeInTheDocument();
  expect(getTranscript.mock.calls).toEqual([["video-example"], ["video-example"]]);
  expect(getVersions.mock.calls).toEqual([["video-example"], ["video-example"]]);
  expect(unloadAttempt()).toBe(false);
  expect(toast.error).not.toHaveBeenCalled();
});

it("giữ lời thoại khi thiếu bản xem trước và chỉ khôi phục bản cũ sau xác nhận", async () => {
  const oldSegment = { ...transcript.segments[0], text: "Nội dung phiên bản trước" };
  getTranscript.mockImplementation(async (_, version) =>
    version === 1 ? { ...transcript, version: 1, segments: [oldSegment] } : transcript
  );
  const restore = jest.mocked(transcriptService.restoreVersion);
  restore.mockResolvedValue({ version: 3, segments: [oldSegment], reindexingTriggered: true });
  const click = await renderEditor();
  expect(screen.getByText(/Chưa có bản xem trước/)).toBeVisible();
  await click(screen.getByRole("button", { name: "Hủy thay đổi" }));
  await click(screen.getByRole("button", { name: /Phiên bản 1/ }));
  expect(await screen.findByText(oldSegment.text)).toBeVisible();
  expect(screen.getByRole("button", { name: "Chỉnh sửa phụ đề" })).toBeDisabled();
  expect(screen.queryByLabelText("Thời điểm bắt đầu")).not.toBeInTheDocument();
  await click(screen.getByRole("button", { name: "Khôi phục phiên bản này" }));
  const confirm = screen.getByRole("dialog", { name: "Khôi phục phiên bản" });
  expect(restore).not.toHaveBeenCalled();
  await click(within(confirm).getByRole("button", { name: "Khôi phục" }));
  await waitFor(() => expect(restore.mock.calls).toEqual([["video-example", 1]]));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(saveTranscript).not.toHaveBeenCalled();
});

it("khóa hai thao tác lưu và hủy khi đang gửi mốc thời gian", async () => {
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  saveTranscript.mockImplementation(async (_, segments) => {
    await pending;
    return { version: 3, segments, reindexingTriggered: false };
  });
  const click = await renderEditor();
  const end = screen.getByLabelText("Thời điểm kết thúc");
  fireEvent.change(end, { target: { value: "00:05.000" } });
  fireEvent.keyDown(end, { key: "Enter" });
  await click(saveButton());
  expect(await screen.findByRole("button", { name: "Đang lưu..." })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Hủy thay đổi" })).toBeDisabled();
  await act(async () => finish());
  await screen.findByRole("button", { name: "Chỉnh sửa phụ đề" });
  expect(saveTranscript).toHaveBeenCalledTimes(1);
});
