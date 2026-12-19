import { apiClient } from "../api-client";
import { parseSettingsApiError, pickSettings, settingsService } from "../settings.service";

it("chấp nhận phản hồi không có thông báo tùy chọn", async () => {
  const request = jest.spyOn(apiClient, "put").mockResolvedValueOnce({ data: { data: { updated_keys: ["order_ttl_seconds"] } } });
  try {
    await expect(settingsService.updateSettings({ order_ttl_seconds: 1200 })).resolves.toMatchObject({
      updatedKeys: ["order_ttl_seconds"],
    });
  } finally {
    request.mockRestore();
  }
});

describe("Lọc cài đặt hệ thống", () => {
  it("giữ đủ 17 mục hợp lệ và loại mục ngoài danh sách", () => {
    const settings = {
      embedding_active_version: "v1",
      embedding_dim: 1536,
      retrieval_top_k: 5,
      retrieval_similarity_threshold: 0.72,
      retrieval_time_window_seconds: 120,
      retrieval_time_weight: 0.05,
      ai_qa_daily_limit: 50,
      ai_summary_daily_limit: 10,
      chunk_size_tokens: 500,
      chunk_overlap_tokens: 90,
      chunk_config_version: "c1",
      upload_max_part_bytes: 209715200,
      upload_max_total_bytes: 5368709120,
      order_ttl_seconds: 900,
      storage_public_base_url: "https://cdn.example.com",
      llm_primary_model: "gemini-3.5-flash-lite",
      llm_fallback_model: "gemini-3.5-flash",
    };
    expect(pickSettings({ ...settings, unknown_setting: 1 })).toStrictEqual(settings);
  });

  it("loại giá trị null và đối tượng ngay cả khi tên mục hợp lệ", () => {
    expect(pickSettings({
      ai_qa_daily_limit: null,
      retrieval_top_k: { value: 5 },
      order_ttl_seconds: 900,
    })).toStrictEqual({ order_ttl_seconds: 900 });
  });
});

describe("Đọc lỗi cài đặt hệ thống", () => {
  it("lấy trạng thái HTTP và ưu tiên thông báo, mã lỗi, chi tiết từ phản hồi máy chủ", () => {
    const error = {
      code: "INVALID_SETTING_VALUE",
      message: "Giá trị cấu hình không hợp lệ",
      details: { ai_qa_daily_limit: "Giới hạn phải lớn hơn 0" },
    };
    const result = parseSettingsApiError({
      message: "Yêu cầu thất bại",
      response: { status: 400, data: { error } },
    });
    expect(result).toEqual({ status: 400, ...error });
  });
});
