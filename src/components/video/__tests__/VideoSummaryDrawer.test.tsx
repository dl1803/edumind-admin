import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VideoSummaryDrawer } from "../VideoSummaryDrawer";
import { videoService } from "@/services/video.service";
import { renderSummaryMarkdown } from "@/lib/summaryMarkdown";

jest.mock("@/services/video.service", () => ({
  videoService: {
    summarizeLesson: jest.fn(),
  },
}));

const mockedSummarize = videoService.summarizeLesson as jest.Mock;

describe("VideoSummaryDrawer & renderSummaryMarkdown", () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal = jest.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = jest.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    });
  });

  beforeEach(() => {
    mockedSummarize.mockReset();
  });

  it("renderSummaryMarkdown render bullet, bold, inline code an toàn XSS", () => {
    render(
      <div>
        {renderSummaryMarkdown(
          "- **Ví dụ 1:** dùng `IS NULL`\n- <script>alert(1)</script>"
        )}
      </div>
    );

    expect(screen.getByText("Ví dụ 1:").tagName).toBe("STRONG");
    expect(screen.getByText("IS NULL").tagName).toBe("CODE");
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
  });

  it("hiển thị tóm tắt cache và hỗ trợ bấm Tạo lại với forceRegenerate=true", async () => {
    mockedSummarize
      .mockResolvedValueOnce({
        summary: "- Dùng **WHERE** với `IS NULL`",
        keyTimestamps: [{ label: "Giới thiệu NULL", startTime: 0, endTime: 52 }],
        isCached: true,
        generatedAt: "2026-12-14T16:57:00Z",
        summariesRemaining: 10,
        dailyLimit: 10,
      })
      .mockResolvedValueOnce({
        summary: "Bản tóm tắt mới",
        keyTimestamps: [],
        isCached: false,
        generatedAt: "2026-12-24T05:00:00Z",
        summariesRemaining: 9,
        dailyLimit: 10,
      });

    render(
      <VideoSummaryDrawer
        isOpen
        isMock={false}
        video={{
          videoId: "vid-1",
          lessonId: "les-1",
          videoTitle: "Khái niệm cốt lõi",
          lessonTitle: "Khái niệm cốt lõi",
          courseTitle: "FastAPI Thực Chiến",
        }}
        onClose={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Từ bộ nhớ đệm")).toBeInTheDocument();
    });
    expect(screen.getByText("WHERE").tagName).toBe("STRONG");
    expect(screen.getByText("IS NULL").tagName).toBe("CODE");
    expect(screen.getByText("00:00 – 00:52")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Tạo lại" }));

    await waitFor(() => {
      expect(screen.getByText("Bản tóm tắt mới")).toBeInTheDocument();
    });
    expect(mockedSummarize).toHaveBeenNthCalledWith(
      2,
      "les-1",
      { scope: "full", forceRegenerate: true },
      expect.any(AbortSignal)
    );
  });

  it("hiển thị lỗi và nút Thử lại khi API tóm tắt thất bại", async () => {
    mockedSummarize
      .mockRejectedValueOnce(new Error("Video bài giảng chưa xử lý xong"))
      .mockResolvedValueOnce({
        summary: "Đã tải lại thành công",
        keyTimestamps: [],
        isCached: false,
        generatedAt: "",
        summariesRemaining: 9,
        dailyLimit: 10,
      });

    render(
      <VideoSummaryDrawer
        isOpen
        isMock={false}
        video={{
          videoId: "vid-2",
          lessonId: "les-2",
          videoTitle: "Video lỗi",
          lessonTitle: "Video lỗi",
          courseTitle: undefined,
        }}
        onClose={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Video bài giảng chưa xử lý xong");
    });

    await userEvent.click(screen.getByRole("button", { name: "Thử lại" }));

    await waitFor(() => {
      expect(screen.getByText("Đã tải lại thành công")).toBeInTheDocument();
    });
  });
});
