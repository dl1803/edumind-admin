import { courseService } from "../course.service";
import { apiClient } from "../api-client";
import type { Chapter, Course, CoursePayload } from "@/types/course.types";
import type { CourseSaveSession } from "../course-outline.service";

jest.mock("../api-client", () => ({
  apiClient: { get: jest.fn(), put: jest.fn(), post: jest.fn(), delete: jest.fn() },
}));

const http = jest.mocked(apiClient);
const lesson = { id: "l1", title: "Bài đầu", order: 0 };
const a = { id: "a", title: "Nhập môn", order: 0, lessons: [lesson, { ...lesson, id: "l2", title: "Bài sau", order: 1 }] };
const b = { id: "b", title: "Nâng cao", order: 1, lessons: [] };
const draft: Course = {
  id: "c1", title: "Quản lý dữ liệu", description: "Học cách đọc dữ liệu", categoryId: "cat",
  instructorId: "i1", instructorName: "An", priceVnd: 0, status: "DRAFT", studentCount: 0,
  lessonCount: 2, createdAt: "", updatedAt: "", chapters: [a, b],
};
const form: CoursePayload = {
  title: draft.title, description: draft.description, priceVnd: 0, categoryId: "cat", instructorId: "i1", status: "DRAFT",
};
const read = (chapters: Chapter[], status = "draft") =>
  http.get.mockResolvedValueOnce({ data: { ...draft, chapters, status, total_lessons: chapters.flatMap(c => c.lessons).length } });
const save = (chapters: Chapter[], status: Course["status"] = "DRAFT") =>
  courseService.updateCourse("c1", { ...form, chapters, status }, session);
let session: CourseSaveSession;
const previous = process.env.NEXT_PUBLIC_USE_MOCK;
beforeEach(() => {
  jest.resetAllMocks();
  process.env.NEXT_PUBLIC_USE_MOCK = "false";
  session = { baseline: draft, ids: new Map() };
  http.put.mockResolvedValue({ data: draft });
});
afterAll(() => {
  if (previous === undefined) delete process.env.NEXT_PUBLIC_USE_MOCK;
  else process.env.NEXT_PUBLIC_USE_MOCK = previous;
});

it("chỉ gửi một reorder với vị trí mới của cả chương và bài", async () => {
  read([a, b]);
  read([{ ...b, order: 0 }, { ...a, order: 1, lessons: [{ ...a.lessons[1], order: 0 }, { ...lesson, order: 1 }] }]);
  await save([b, { ...a, lessons: [...a.lessons].reverse() }]);
  expect(http.put.mock.calls.map(([url]) => url)).toEqual(["/admin/courses/c1/reorder"]);
  expect(http.put.mock.calls).toEqual([["/admin/courses/c1/reorder", { chapters: [
    { id: "b", order: 0, lessons: [] },
    { id: "a", order: 1, lessons: [{ id: "l2", order: 0 }, { id: "l1", order: 1 }] },
  ] }]]);
  expect(http.get).toHaveBeenCalledTimes(2);
});

it("không báo thành công nếu đọc lại vẫn thấy thứ tự cũ", async () => {
  read([a,b]);
  read([a,b]);
  await expect(save([b,a])).rejects.toThrow();
});

it("không xóa chương mới do người khác thêm khi form đang mở", async () => {
  read([a,b,{ ...b, id: "new" }]);
  await expect(save([a])).rejects.toThrow();
  expect(http.delete).not.toHaveBeenCalled();
  expect(http.put.mock.calls.length).toBe(0);
});

it("dừng trước mọi thao tác ghi nếu không đọc được dữ liệu gốc", async () => {
  http.get.mockRejectedValueOnce(new Error("offline"));
  await expect(save([])).rejects.toThrow();
  expect(http.put.mock.calls.length).toBe(0);
  expect(http.delete).not.toHaveBeenCalled();
});

it("xóa cả bài cuối trong một chương của bản nháp", async () => {
  read([a,b]);
  read([{ ...a, lessons: [] }, b]);
  await save([{ ...a, lessons: [] }, b]);
  expect(http.delete.mock.calls).toEqual([["/admin/lessons/l1"], ["/admin/lessons/l2"]]);
});

it("không xuất bản khi bước xóa bài thất bại", async () => {
  read([a,b]);
  http.delete.mockRejectedValueOnce(new Error("refused"));
  await expect(save([{ ...a, lessons: [lesson] },b], "PUBLISHED")).rejects.toThrow();
  expect(http.put.mock.calls.length).toBe(0);
});

it("không cho công khai nếu người dùng đã xóa hết chương", async () => {
  session.baseline = { ...draft, status: "PUBLISHED" };
  read([a,b], "published");
  await expect(save([], "PUBLISHED")).rejects.toThrow();
  expect(http.delete).not.toHaveBeenCalled();
  expect(http.put.mock.calls.length).toBe(0);
});

it("xác minh đề cương trước khi gửi trạng thái công khai", async () => {
  read([a,b]);
  read([a]);
  http.put.mockResolvedValue({ data: { ...draft, status: "published", chapters: [a] } });
  await save([a], "PUBLISHED");
  expect(http.get.mock.invocationCallOrder[1]).toBeLessThan(http.put.mock.invocationCallOrder.at(-1)!);
  expect(http.put.mock.calls.at(-1)?.[1]).toBeInstanceOf(FormData);
  expect((http.put.mock.calls.at(-1)?.[1] as FormData).get("status")).toBe("published");
});

it("thử lại sau khi tạo bài lỗi dùng đúng ID khóa, chương và bài trả về", async () => {
  session = { ids: new Map() };
  const payload: CoursePayload = { ...form, chapters: [{ ...a, id: "chap-new", lessons: [
    { ...lesson, title: "AI", id: "les-new", isPreview: true },
  ] }] };
  http.post.mockResolvedValueOnce({ data: { id: "c1", status: "draft" } })
    .mockResolvedValueOnce({ data: { id: "server-a" } })
    .mockRejectedValueOnce(new Error("Lỗi tạo bài"))
    .mockResolvedValueOnce({ data: { id: "server-l" } });
  const created = { ...a, id: "server-a", lessons: [] };
  read([]);
  read([created]);
  read([{ ...created, lessons: [{ ...lesson, id: "server-l", title: "AI" }] }]);
  await expect(courseService.createCourse(payload, session)).rejects.toThrow();
  await courseService.createCourse(payload, session);
  expect(http.post.mock.calls.map(([url]) => url)).toEqual([
    "/admin/courses", "/admin/courses/c1/chapters",
    "/admin/chapters/server-a/lessons", "/admin/chapters/server-a/lessons",
  ]);
  expect(Object.fromEntries(http.post.mock.calls[3][1] as FormData)).toEqual({
    title: "AI", order: "0", is_trial_allowed: "true",
  });
  expect(http.put.mock.calls.at(-1)).toEqual(["/admin/courses/c1/reorder", {
    chapters: [{ id: "server-a", order: 0, lessons: [{ id: "server-l", order: 0 }] }],
  }]);
});

it("không lặp POST nếu tạo khóa thành công nhưng thiếu ID", async () => {
  session = { ids: new Map() };
  http.post.mockResolvedValue({ data: { status: "draft" } });
  await expect(courseService.createCourse(form, session)).rejects.toThrow();
  await expect(courseService.createCourse(form, session)).rejects.toThrow();
  expect(http.post.mock.calls.length).toBe(1);
});

it("thử lại sắp xếp khi máy chủ đánh lại số sau lần xóa đã thành công", async () => {
  read([a,b]);
  http.put.mockRejectedValueOnce(new Error("reorder"));
  await expect(save([b])).rejects.toThrow();
  read([{ ...b, order: 0 }]);
  read([{ ...b, order: 0 }]);
  await save([b]);
  expect(http.delete.mock.calls).toEqual([["/admin/chapters/a"]]);
});

it("giữ nguyên số thứ tự cũ khi chỉ sửa tiêu đề, không ghi đè học thử", async () => {
  const old = { ...b, order: 1, lessons: [{ ...lesson, order: 1 }] };
  session.baseline = { ...draft, chapters: [old] };
  read([old]);
  read([{ ...old, title: "Đổi tên" }]);
  await save([{ ...old, title: "Đổi tên" }]);
  expect(http.put.mock.calls).toEqual([["/admin/chapters/b", { title: "Đổi tên" }]]);
});

it("từ chối xuất bản khi video chưa hoàn tất", async () => {
  await expect(save([{ ...a, lessons: [{ ...lesson, pipelineStatus: "PROCESSING" }] }], "PUBLISHED")).rejects.toThrow(/Video/);
  expect(http.put).not.toHaveBeenCalled();
});

it("không mất ngữ cảnh khi máy chủ từ chối lưu thứ tự", async () => {
  read([a,b]);
  http.put.mockRejectedValueOnce(new Error("offline"));
  await expect(save([b,a])).rejects.toThrow(/thứ tự/);
});

it("không gửi yêu cầu nếu ảnh quá giới hạn", async () => {
  const thumbnailFile = new File([new Uint8Array(5242881)], "big.png", { type: "image/png" });
  await expect(courseService.createCourse({ ...form, thumbnailFile })).rejects.toThrow(/5 MB/);
  expect(http.post).not.toHaveBeenCalled();
});

it("không thay đổi luồng cập nhật trạng thái ở danh sách khóa học", async () => {
  http.put.mockResolvedValueOnce({ data: { ...draft, status: "hidden" } });
  await courseService.updateCourse("c1", { status: "ARCHIVED" });
  expect(http.get).not.toHaveBeenCalled();
  expect(Object.fromEntries(http.put.mock.calls[0][1] as FormData)).toEqual({ status: "hidden" });
});

it("không gửi trạng thái công khai nếu video mới nhất đang xử lý", async () => {
  read([{ ...a, lessons: [{ ...lesson, pipeline_status: "processing" } as typeof lesson, a.lessons[1]] }, b]);
  await expect(save([a,b], "PUBLISHED")).rejects.toThrow(/Video/);
  expect(http.put.mock.calls.length).toBe(0);
});

it("không ghi khi số bài trả về khác cấu trúc chi tiết", async () => {
  http.get.mockResolvedValueOnce({ data: { ...draft, total_lessons: 3 } });
  await expect(save([])).rejects.toThrow();
  expect(http.delete.mock.calls.length).toBe(0);
});

it("không thừa nhận cập nhật khi API trả về cấu trúc mới của người khác", async () => {
  read([a,b]);
  http.put.mockResolvedValueOnce({ data: { ...draft, title: "Đã sửa tên", chapters: [a,b,{ ...b, id: "other" }] } });
  await expect(courseService.updateCourse("c1", { ...form, title: "Đã sửa tên", chapters: [a] }, session)).rejects.toThrow();
  expect(http.delete.mock.calls.length).toBe(0);
});

it("không tiếp tục xuất bản nếu GET sau reorder trả về giảng viên khác", async () => {
  read([a,b]);
  http.get.mockResolvedValueOnce({ data: { ...draft, instructorId: "other", chapters: [a] } });
  await expect(save([a], "PUBLISHED")).rejects.toThrow();
  expect(http.put.mock.calls.map(([url]) => url)).toEqual(["/admin/courses/c1/reorder"]);
});

it("giữ nguyên giá đồng và không suy diễn số liệu vắng mặt", async () => {
  http.get.mockResolvedValueOnce({ data: { data: [
    { id: "c1", price: 119999 },
    { id: "c2", price: 120001, enrolled_count: 0, lesson_count: 0, chapters: [] },
  ] } });
  const { items } = await courseService.getCourses();
  expect(items[0]).toMatchObject({ priceVnd: 119999, chapterCount: undefined, lessonCount: undefined, studentCount: undefined });
  expect(items[1]).toMatchObject({ priceVnd: 120001, chapterCount: 0, lessonCount: 0, studentCount: 0 });
});

it("chỉ xác nhận xóa khi máy chủ trả đúng mã", async () => {
  http.delete.mockResolvedValueOnce({ data: { course_id: "other" } }).mockResolvedValueOnce({ data: { course_id: "c1" } });
  await expect(courseService.deleteCourse("c1")).rejects.toThrow(/xác minh/);
  await expect(courseService.deleteCourse("c1")).resolves.toEqual({ success: true });
});
