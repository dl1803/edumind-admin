import { render, screen } from "@testing-library/react";
import { PipelineErrorDetails } from "../PipelineErrorDetails";
import type { VideoPipeline } from "@/types/video.types";

function makePipeline(overrides: Partial<VideoPipeline> = {}): VideoPipeline {
  return {
    videoId: "vid-1",
    lessonId: "les-1",
    lessonTitle: "Pipe Lesson",
    overallStatus: "failed",
    errorMessage: "Bước index thất bại: ValueError: Transcript not found",
    startedAt: "2027-01-02T05:24:36Z",
    completedAt: null,
    steps: [
      { step: "upload", status: "completed", progress: 100, errorMessage: null, startedAt: null, completedAt: null },
      { step: "transcode", status: "completed", progress: 100, errorMessage: null, startedAt: null, completedAt: null },
      {
        step: "transcribe",
        status: "failed",
        progress: 0,
        errorMessage: "StorageConnectionError: Unable to download S3 object (404)",
        startedAt: "2027-01-02T05:27:21Z",
        completedAt: null,
      },
      {
        step: "index",
        status: "failed",
        progress: 0,
        errorMessage: "ValueError: Transcript not found",
        startedAt: "2027-01-02T05:27:24Z",
        completedAt: null,
      },
    ],
    ...overrides,
  };
}

describe("PipelineErrorDetails", () => {
  it("shows the root failed step message instead of the cascading pipeline errorMessage", () => {
    render(<PipelineErrorDetails pipeline={makePipeline()} />);

    expect(screen.getByText("Bước 3: Tạo phụ đề")).toBeInTheDocument();
    expect(
      screen.getByText("StorageConnectionError: Unable to download S3 object (404)")
    ).toBeInTheDocument();
    expect(screen.queryByText(/Transcript not found/)).not.toBeInTheDocument();
  });

  it("falls back to pipeline.errorMessage when the failed step has no message", () => {
    const pipeline = makePipeline({
      steps: [
        {
          step: "transcribe",
          status: "failed",
          progress: 0,
          errorMessage: null,
          startedAt: "2027-01-02T05:27:21Z",
          completedAt: null,
        },
      ],
      errorMessage: "Lỗi tổng từ backend",
    });
    render(<PipelineErrorDetails pipeline={pipeline} />);

    expect(screen.getByText("Lỗi tổng từ backend")).toBeInTheDocument();
  });
});
