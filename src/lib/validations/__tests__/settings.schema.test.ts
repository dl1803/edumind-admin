import { buildSettingsSchema } from "../settings.schema";

describe("Kiểm tra cài đặt hệ thống", () => {
  const limitSchema = buildSettingsSchema(["ai_qa_daily_limit"]);

  it("chấp nhận giới hạn 50 câu hỏi mỗi ngày", () => {
    expect(limitSchema.safeParse({ ai_qa_daily_limit: 50 }).success).toBe(true);
  });

  it.each([0, 1.5, NaN])("từ chối giới hạn câu hỏi không hợp lệ là %p", (value) => {
    expect(limitSchema.safeParse({ ai_qa_daily_limit: value }).success).toBe(false);
  });

  it("chấp nhận mức liên quan 0,72 và từ chối mức 1,2", () => {
    const schema = buildSettingsSchema(["retrieval_similarity_threshold"]);
    expect(schema.safeParse({ retrieval_similarity_threshold: 0.72 }).success).toBe(true);
    expect(schema.safeParse({ retrieval_similarity_threshold: 1.2 }).success).toBe(false);
  });

  it("chỉ chấp nhận địa chỉ lưu trữ có định dạng hợp lệ", () => {
    const schema = buildSettingsSchema(["storage_public_base_url"]);
    expect(schema.safeParse({ storage_public_base_url: "abc" }).success).toBe(false);
    expect(schema.safeParse({ storage_public_base_url: "https://cdn.example.com" }).success).toBe(true);
  });

  it("chỉ kiểm tra và trả lại các mục được chọn khi tạo bộ quy tắc", () => {
    expect(Object.keys(limitSchema.shape)).toEqual(["ai_qa_daily_limit"]);
    expect(limitSchema.parse({ ai_qa_daily_limit: 50, order_ttl_seconds: 0 })).toStrictEqual({
      ai_qa_daily_limit: 50,
    });
  });
});
