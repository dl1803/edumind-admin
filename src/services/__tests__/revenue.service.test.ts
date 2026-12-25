import { mapRevenueChart, mapRevenueSummary, mapTransaction, parseTransactionList } from "../revenue.service";

describe("Tổng hợp doanh thu", () => {
  it("phân biệt doanh thu toàn kỳ, doanh thu tháng và số giao dịch theo kết quả", () => {
    expect(mapRevenueSummary({
      total_revenue: 2500000,
      monthly_revenue: 800000,
      successful_transactions: 12,
      failed_transactions: 3,
    })).toEqual({
      totalRevenue: 2500000,
      monthlyRevenue: 800000,
      successfulTransactions: 12,
      failedTransactions: 3,
    });
  });

  it("phân biệt số 0 với trường bị thiếu", () => {
    const zeros = { total_revenue: 0, monthly_revenue: 0, successful_transactions: 0 };
    expect(() => mapRevenueSummary(zeros)).toThrow(/thiếu/);
    expect(() => mapRevenueChart([{ date: "2026-12-15" }])).toThrow(/thiếu/);
    expect(() => mapTransaction({ status: "PAID" })).toThrow(/thiếu/);
    expect(mapRevenueSummary({ ...zeros, failed_transactions: 0 })).toEqual({
      totalRevenue: 0, monthlyRevenue: 0, successfulTransactions: 0, failedTransactions: 0,
    });
  });
});

describe("Biểu đồ doanh thu", () => {
  it("đọc mảng điểm doanh thu trực tiếp", () => {
    expect(mapRevenueChart([{ date: "2026-12-15", value: 450000 }])).toEqual([
      { date: "15/12", revenue: 450000 },
    ]);
  });

  it("giữ mảng rỗng trong trường data", () => {
    expect(mapRevenueChart({ data: [] })).toEqual([]);
  });

  it.each(["sai định dạng", null])("báo lỗi khi phản hồi là %p", (body) => {
    expect(() => mapRevenueChart(body)).toThrow(/biểu đồ doanh thu/);
  });
});

describe("Trạng thái giao dịch", () => {
  it("chuẩn hóa PAID thành paid", () => {
    expect(mapTransaction({ amount: 0, status: "PAID" }).status).toBe("paid");
  });

  it("trả về null cho trạng thái chưa nhận diện", () => {
    expect(mapTransaction({ amount: 0, status: "UNKNOWN" }).status).toBeNull();
  });
});

describe("Phân trang danh sách giao dịch", () => {
  it("lấy tổng số giao dịch theo độ dài mảng khi không có thông tin phân trang", () => {
    const list = parseTransactionList([{ amount: 0, order_code: "EM01" }, { amount: 0, order_code: "EM02" }], 1, 10);
    expect(list.total).toBe(2);
    expect(list.items.map((item) => item.orderCode)).toEqual(["EM01", "EM02"]);
  });

  it("ưu tiên phân trang từ máy chủ và tính cả trang cuối chưa đủ 10 giao dịch", () => {
    const list = parseTransactionList({ data: [{ amount: 0, status: "PAID" }], total: 25, page: 2, page_size: 10 }, 1, 20);
    expect(list).toMatchObject({ total: 25, page: 2, pageSize: 10, totalPages: 3, items: [{ status: "paid" }] });
  });

  it("báo lỗi khi data không phải mảng giao dịch", () => {
    expect(() => parseTransactionList({ data: {} }, 1, 10)).toThrow(/danh sách giao dịch/);
  });
});
