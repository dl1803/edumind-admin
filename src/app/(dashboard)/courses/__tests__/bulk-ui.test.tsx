import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { toast } from "@/hooks/useToast";
import { courseService } from "@/services/course.service";
import type { Course } from "@/types/course.types";
import CoursesPage from "../page";

const mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => {
  const router = { replace: jest.fn() };
  return {
    useRouter: () => router,
    usePathname: () => "/courses",
    useSearchParams: () => mockSearchParams,
  };
});

jest.mock("@/services/course.service", () => ({
  courseService: {
    getCourses: jest.fn(),
    getCourseById: jest.fn(),
    getCategories: jest.fn(),
    deleteCourse: jest.fn(),
    updateCourse: jest.fn(),
  },
}));

jest.mock("@/hooks/useToast", () => ({
  toast: { success: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

const entry: Course = {
  id: "course-a",
  title: "Khóa mẫu A",
  description: "",
  categoryId: "example",
  instructorId: "example",
  instructorName: "Giảng viên mẫu",
  priceVnd: 100000,
  status: "DRAFT",
  studentCount: 0,
  lessonCount: 1,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

const courses: Course[] = [
  entry,
  { ...entry, id: "course-b", title: "Khóa mẫu B", status: "PUBLISHED", studentCount: 2 },
  { ...entry, id: "course-c", title: "Khóa mẫu C", thumbnailUrl: "/covers/course-c.jpg", lessonCount: 12 },
];

const getCourses = jest.mocked(courseService.getCourses);
const updateCourse = jest.mocked(courseService.updateCourse);
const deleteCourse = jest.mocked(courseService.deleteCourse);

function checkbox(name: string) {
  return screen.getByRole("checkbox", { name });
}

function showPublishedCourses() {
  getCourses.mockResolvedValue({
    items: courses.map(course => ({ ...course, status: "PUBLISHED" as const })),
    total: courses.length, page: 1, pageSize: 10, totalPages: 1,
  });
}

async function renderCourses() {
  const submit = jest.fn((event: React.FormEvent) => event.preventDefault());
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <form onSubmit={submit}>
        <CoursesPage />
      </form>
    </QueryClientProvider>
  );
  await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" });
  const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
  return { click, submit };
}

beforeEach(() => {
  jest.resetAllMocks();
  mockSearchParams.delete("pageSize");
  getCourses.mockImplementation(async (params) => {
    const items = courses.filter((course) => !params?.status || course.status === params.status);
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 10;
    const offset = (page - 1) * pageSize;
    return {
      items: items.slice(offset, offset + pageSize),
      total: items.length,
      page,
      pageSize,
      totalPages: Math.ceil(items.length / pageSize),
    };
  });
  jest.mocked(courseService.getCategories).mockResolvedValue([]);
  updateCourse.mockResolvedValue(entry);
  deleteCourse.mockResolvedValue({ success: true });
  jest.mocked(courseService.getCourseById).mockResolvedValue(entry);
});

it("giữ đúng ID đã chọn khi ẩn hàng loạt và không ghi dữ liệu khi mở hoặc hủy hộp xác nhận", async () => {
  showPublishedCourses();
  const { click, submit } = await renderCourses();
  const all = checkbox("Chọn tất cả khóa học trên trang");
  const courseB = checkbox("Chọn khóa học Khóa mẫu B");
  await click(all);
  await click(courseB);
  expect(courseB).not.toBeChecked();
  expect(all).toBePartiallyChecked();

  await click(screen.getByRole("button", { name: "Ẩn hàng loạt" }));
  let dialog = screen.getByRole("dialog");
  expect(updateCourse).not.toHaveBeenCalled();
  expect(deleteCourse).not.toHaveBeenCalled();
  await click(within(dialog).getByRole("button", { name: "Hủy bỏ" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText("Đã chọn 2 khóa học")).toBeInTheDocument();
  expect(submit).not.toHaveBeenCalled();
  expect(updateCourse).not.toHaveBeenCalled();

  await click(screen.getByRole("button", { name: "Ẩn hàng loạt" }));
  dialog = screen.getByRole("dialog");
  await click(within(dialog).getByRole("button", { name: "Ẩn 2 khóa học" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

  expect(updateCourse.mock.calls).toEqual([
    ["course-a", { status: "ARCHIVED" }],
    ["course-c", { status: "ARCHIVED" }],
  ]);
  expect(deleteCourse).not.toHaveBeenCalled();
  expect(checkbox("Chọn khóa học Khóa mẫu A")).not.toBeChecked();
  expect(checkbox("Chọn khóa học Khóa mẫu C")).not.toBeChecked();
  expect(screen.queryByRole("button", { name: "Bỏ chọn" })).not.toBeInTheDocument();
  expect(submit).not.toHaveBeenCalled();
});

it("chọn tất cả chỉ tác động trang hiện tại và xuất bản đúng ID đã chọn qua các trang", async () => {
  mockSearchParams.set("pageSize", "2");
  const { click } = await renderCourses();
  const pagination = within(screen.getByRole("navigation", { name: "Phân trang" }));
  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(pagination.getByRole("button", { name: "2" }));
  const courseC = await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu C" });
  const all = checkbox("Chọn tất cả khóa học trên trang");
  await click(all);
  expect(courseC).toBeChecked();
  expect(screen.getByText("Đã chọn 2 khóa học")).toBeInTheDocument();

  await click(all);
  expect(courseC).not.toBeChecked();
  expect(screen.getByText("Đã chọn 1 khóa học")).toBeInTheDocument();
  await click(all);
  await click(pagination.getByRole("button", { name: "1" }));
  expect(await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" })).toBeChecked();
  expect(checkbox("Chọn khóa học Khóa mẫu B")).not.toBeChecked();

  await click(screen.getByRole("button", { name: "Xuất bản hàng loạt" }));
  const dialog = screen.getByRole("dialog");
  expect(updateCourse).not.toHaveBeenCalled();
  const card = within(dialog).getByText("Khóa mẫu C").closest("li")!;
  expect(card).toHaveTextContent("12 bài học");
  expect(card).toHaveTextContent("0 học viên");
  expect(card.querySelector("img")).toBeNull();
  await click(within(dialog).getByRole("button", { name: "Xuất bản 2 khóa học" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(updateCourse.mock.calls).toEqual([
    ["course-a", { status: "PUBLISHED" }],
    ["course-c", { status: "PUBLISHED" }],
  ]);
  expect(deleteCourse).not.toHaveBeenCalled();
});

it("xóa đúng khóa chưa có học viên và chuyển sang nhánh ẩn khi khóa được chọn có học viên", async () => {
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu B"));
  await click(screen.getByRole("button", { name: "Xóa hàng loạt" }));
  let dialog = screen.getByRole("dialog");
  expect(within(dialog).queryByRole("button", { name: "Xóa khóa học" })).not.toBeInTheDocument();
  await click(within(dialog).getByRole("button", { name: "Chuyển sang ẩn" }));
  expect(updateCourse).not.toHaveBeenCalled();
  await click(within(dialog).getByRole("button", { name: "Ẩn 1 khóa học" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(updateCourse.mock.calls).toEqual([["course-b", { status: "ARCHIVED" }]]);
  expect(deleteCourse).not.toHaveBeenCalled();

  await click(checkbox("Chọn khóa học Khóa mẫu C"));
  await click(screen.getByRole("button", { name: "Bỏ chọn" }));
  expect(checkbox("Chọn khóa học Khóa mẫu C")).not.toBeChecked();
  expect(screen.queryByRole("button", { name: "Xóa hàng loạt" })).not.toBeInTheDocument();

  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(screen.getByRole("button", { name: "Xóa hàng loạt" }));
  dialog = screen.getByRole("dialog");
  await click(within(dialog).getByRole("button", { name: "Xóa khóa học" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(deleteCourse.mock.calls).toEqual([["course-a"]]);
  expect(updateCourse).toHaveBeenCalledTimes(1);
});

it("chỉ gợi ý ẩn khi máy chủ từ chối xóa khóa học đã có người đăng ký", async () => {
  jest.mocked(courseService.getCourseById).mockResolvedValueOnce(courses[2]);
  deleteCourse.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 409, data: { error: { code: "COURSE_HAS_ENROLLMENTS" } } },
  });
  const { click, submit } = await renderCourses();
  const row = screen.getByRole("row", { name: /Khóa mẫu C/ });
  await click(within(row).getByRole("button", { name: "Xóa khóa học" }));
  expect(deleteCourse).not.toHaveBeenCalled();

  const dialog = screen.getByRole("dialog");
  await click(within(dialog).getByRole("button", { name: "Xóa khóa học" }));
  expect(await within(dialog).findByText(/Đã có học viên đăng ký/)).toBeInTheDocument();
  expect(within(dialog).queryByRole("button", { name: "Xóa khóa học" })).toBeNull();
  expect(updateCourse).not.toHaveBeenCalled();
  expect(deleteCourse.mock.calls).toEqual([["course-c"]]);
  expect(dialog).toBeInTheDocument();
  expect(toast.success).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});

it("chỉ có một cụm action, giữ liên kết chi tiết, sửa và phụ chú dưới tên khóa", async () => {
  await renderCourses();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Danh sách khóa học");
  expect(screen.getByRole("link", { name: "Quản lý danh mục" })).toHaveAttribute("href", "/categories");
  expect(screen.getByRole("link", { name: "Tạo khóa học" })).toHaveAttribute("href", "/courses/new");
  const row = within(screen.getByRole("row", { name: /Khóa mẫu A/ }));
  const title = row.getByTitle(entry.title);
  expect(title).toHaveAttribute("href", "/courses/course-a");
  expect(title).toHaveTextContent(/chương.*1 bài học/);
  expect(row.getByRole("link", { name: "Chi tiết khóa học" })).toHaveAttribute("href", "/courses/course-a");
  expect(row.getByRole("link", { name: "Sửa khóa học" })).toHaveAttribute("href", "/courses/course-a/edit");
});

it("giữ ô tìm kiếm khi chọn và bỏ chọn, đặt thao tác trước bảng", async () => {
  const { click, submit } = await renderCourses();
  const search = screen.getByRole("textbox", { name: "Tìm tên khóa học..." });
  fireEvent.change(search, { target: { value: "Khóa mẫu" } });
  const row = await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" });
  await click(row);
  const actions = screen.getByRole("group", { name: "Thao tác hàng loạt" });
  expect(actions.compareDocumentPosition(screen.getByRole("table")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByRole("textbox")).toBe(search);
  await click(within(actions).getByRole("button", { name: "Bỏ chọn" }));
  expect(screen.getByRole("textbox")).toBe(search);
  expect(search).toHaveValue("Khóa mẫu");
  expect(row).not.toBeChecked();
  expect(submit).not.toHaveBeenCalled();
});

it("lọc bằng cả bốn nút, bật tắt trạng thái và giữ ID ngoài kết quả lọc", async () => {
  const { click, submit } = await renderCourses();
  const filters = within(screen.getByRole("group", { name: "Lọc theo trạng thái khóa học" }));
  const published = filters.getByRole("button", { name: /Đã xuất bản/ });
  const draft = filters.getByRole("button", { name: /Bản nháp/ });
  const archived = filters.getByRole("button", { name: /Đã ẩn/ });
  const total = filters.getByRole("button", { name: /Tổng khóa học/ });
  await waitFor(() => expect(total).toHaveTextContent("3"));
  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(published);
  await waitFor(() => expect(screen.queryByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" })).toBeNull());
  expect(checkbox("Chọn khóa học Khóa mẫu B")).not.toBeChecked();
  expect(published).toHaveAttribute("aria-pressed", "true");
  expect(checkbox("Chọn tất cả khóa học trên trang")).not.toBeChecked();
  expect(screen.getByText("Đã chọn 1 khóa học")).toBeVisible();
  await click(draft);
  expect(await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" })).toBeChecked();
  expect(checkbox("Chọn tất cả khóa học trên trang")).toBePartiallyChecked();
  await click(draft);
  expect(total).toHaveAttribute("aria-pressed", "true");
  await click(archived);
  expect(await screen.findByText("Không tìm thấy kết quả")).toBeVisible();
  expect(getCourses).toHaveBeenCalledWith(expect.objectContaining({ status: "ARCHIVED", page: 1 }));
  await click(total);
  expect(await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu A" })).toBeChecked();
  expect(submit).not.toHaveBeenCalled();
  expect(deleteCourse).not.toHaveBeenCalled();
  expect(updateCourse).not.toHaveBeenCalled();
});

it("loại khóa đã có học viên ở trang trước và chỉ xóa đúng khóa còn lại sau xác nhận", async () => {
  mockSearchParams.set("pageSize", "2");
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu B"));
  await click(within(screen.getByRole("navigation", { name: "Phân trang" })).getByRole("button", { name: "2" }));
  await click(await screen.findByRole("checkbox", { name: "Chọn khóa học Khóa mẫu C" }));
  await click(screen.getByRole("button", { name: "Xóa hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("Khóa mẫu B")).toBeInTheDocument();
  expect(dialog.getByText(/Đã có 2 học viên/)).toBeInTheDocument();
  expect(dialog.getByText("Khóa mẫu C")).toBeInTheDocument();
  expect(dialog.queryByText(/Ẩn cả/)).toBeNull();
  expect(deleteCourse).not.toHaveBeenCalled();
  jest.mocked(courseService.getCourseById).mockResolvedValueOnce(courses[2]);
  await click(dialog.getByRole("button", { name: "Xóa 1 khóa học" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(deleteCourse.mock.calls).toEqual([["course-c"]]);
  expect(toast.success).toHaveBeenCalledWith("Đã xóa thành công 1 khóa học.");
  expect(updateCourse).not.toHaveBeenCalled();
});

it.each([1, undefined])("bỏ qua xóa nếu số học viên đọc lại là %s", async (studentCount) => {
  jest.mocked(courseService.getCourseById).mockResolvedValueOnce({ ...entry, studentCount });
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(screen.getByRole("button", { name: "Xóa hàng loạt" }));
  await click(within(screen.getByRole("dialog")).getByText("Xóa khóa học"));
  expect(await screen.findByText(/Chưa gửi lệnh xóa/)).toBeInTheDocument();
  expect(deleteCourse).not.toHaveBeenCalled();
  expect(updateCourse).not.toHaveBeenCalled();
});

it("chặn xác nhận lặp, giữ duy nhất khóa bị từ chối khi có 200, 409 và 500", async () => {
  showPublishedCourses();
  let finish!: (course: Course) => void;
  updateCourse.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 409 } })
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 500 } });
  const { click } = await renderCourses();
  await click(checkbox("Chọn tất cả khóa học trên trang"));
  await click(screen.getByRole("button", { name: "Ẩn hàng loạt" }));
  const confirm = screen.getByRole("button", { name: "Ẩn 3 khóa học" });
  await act(async () => { fireEvent.click(confirm); fireEvent.click(confirm); });
  await waitFor(() => expect(confirm).toBeDisabled());
  expect(updateCourse).toHaveBeenCalledTimes(3);
  await act(async () => finish(entry));
  const outcome = within(screen.getByRole("dialog"));
  expect(await outcome.findByText("Một số khóa học chưa thể ẩn")).toBeInTheDocument();
  expect(outcome.getByText(/Đã ẩn thành công 1 khóa học/)).toBeInTheDocument();
  expect(outcome.queryByText("Khóa mẫu A")).toBeNull();
  expect(outcome.getByRole("status")).toHaveTextContent("không gửi lại yêu cầu ẩn khóa học");
  expect(outcome.getByText("Khóa mẫu B").closest("li")).toHaveTextContent("Máy chủ từ chối");
  expect(outcome.getByText("Khóa mẫu C").closest("li")).toHaveTextContent("Chưa đọc được");
  await click(outcome.getByRole("button", { name: "Kiểm tra lại" }));
  await waitFor(() => expect(courseService.getCourseById).toHaveBeenCalledTimes(2));
  expect(jest.mocked(courseService.getCourseById).mock.calls).toEqual([["course-c"], ["course-c"]]);
  expect(updateCourse).toHaveBeenCalledTimes(3);
  await waitFor(() => expect(outcome.getByText("Đóng")).toBeEnabled());
  await click(outcome.getByText("Đóng"));
  expect(checkbox("Chọn khóa học Khóa mẫu B")).toBeChecked();
  expect(checkbox("Chọn khóa học Khóa mẫu C")).not.toBeChecked();
  expect(checkbox("Chọn khóa học Khóa mẫu A")).not.toBeChecked();
});

it("bỏ qua bản nháp và khóa đã ẩn, chỉ gửi và đếm khóa đang công khai", async () => {
  getCourses.mockResolvedValue({
    items: [entry, courses[1], { ...courses[2], status: "ARCHIVED" }],
    total: 3, page: 1, pageSize: 10, totalPages: 1,
  });
  const { click } = await renderCourses();
  await click(checkbox("Chọn tất cả khóa học trên trang"));
  await click(screen.getByRole("button", { name: "Ẩn hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("Bỏ qua 2 khóa học")).toBeVisible();
  expect(dialog.getByText(/Bản nháp chưa hiển thị/)).toBeVisible();
  expect(dialog.getByText("Khóa học đã ẩn.")).toBeVisible();
  await click(dialog.getByRole("button", { name: "Ẩn 1 khóa học" }));
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã ẩn thành công 1 khóa học."));
  expect(updateCourse.mock.calls).toEqual([["course-b", { status: "ARCHIVED" }]]);
});

it("không gửi lệnh khi tất cả khóa đã xuất bản", async () => {
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu B"));
  await click(screen.getByRole("button", { name: "Xuất bản hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText("Khóa học đã xuất bản.")).toBeVisible();
  expect(dialog.queryByRole("button", { name: /Xuất bản/ })).toBeNull();
  expect(updateCourse).not.toHaveBeenCalled();
  expect(toast.success).not.toHaveBeenCalled();
});

it("hiện lý do xuất bản từ máy chủ, không đưa khóa thành công hay khóa bỏ qua vào danh sách lỗi", async () => {
  updateCourse.mockRejectedValueOnce({ isAxiosError: true, response: { status: 409, data: {
    error: { code: "COURSE_NOT_READY_TO_PUBLISH", message: "Video bài 2 chưa hoàn tất." }
  } } });
  const { click } = await renderCourses();
  await click(checkbox("Chọn tất cả khóa học trên trang"));
  await click(screen.getByRole("button", { name: "Xuất bản hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  await click(dialog.getByRole("button", { name: "Xuất bản 2 khóa học" }));
  expect(await dialog.findByText("Video bài 2 chưa hoàn tất.")).toBeVisible();
  expect(dialog.getByText(/Đã xuất bản thành công 1 khóa học/)).toBeVisible();
  expect(dialog.queryByText("Khóa mẫu B")).toBeNull();
  expect(dialog.queryByText("Khóa mẫu C")).toBeNull();
  expect(dialog.queryByText("Kiểm tra lại")).toBeNull();
  expect(updateCourse.mock.calls.map(([id]) => id)).toEqual(["course-a", "course-c"]);
});

it.each([true, false])("đối chiếu PUT bị gián đoạn, xác nhận ngay %s, không ghi lần hai", async (immediate) => {
  updateCourse.mockRejectedValueOnce({ isAxiosError: true, code: "ECONNABORTED" });
  const read = jest.mocked(courseService.getCourseById);
  if (!immediate) read.mockRejectedValueOnce(new Error("offline"));
  read.mockResolvedValueOnce({ ...entry, status: "PUBLISHED" });
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(screen.getByRole("button", { name: "Xuất bản hàng loạt" }));
  await click(screen.getByRole("button", { name: "Xuất bản 1 khóa học" }));
  if (!immediate) await click(await screen.findByRole("button", { name: "Kiểm tra lại" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(toast.success).toHaveBeenCalledWith("Đã xuất bản thành công 1 khóa học.");
  expect(read).toHaveBeenCalledTimes(immediate ? 1 : 2);
  expect(updateCourse).toHaveBeenCalledTimes(1);
});

it("không suy diễn đã xóa từ GET 404 và không lặp DELETE khi kiểm tra lại", async () => {
  const read = jest.mocked(courseService.getCourseById);
  read.mockResolvedValueOnce(entry).mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
  deleteCourse.mockRejectedValueOnce({ isAxiosError: true, response: { status: 500 } });
  const { click } = await renderCourses();
  await click(within(screen.getByRole("row", { name: /Khóa mẫu A/ })).getByTitle("Xóa khóa học"));
  const dialog = within(screen.getByRole("dialog"));
  await click(dialog.getByRole("button", { name: "Xóa khóa học" }));
  await click(await dialog.findByRole("button", { name: "Kiểm tra lại" }));
  await waitFor(() => expect(read).toHaveBeenCalledTimes(3));
  expect(deleteCourse).toHaveBeenCalledTimes(1);
  expect(toast.success).not.toHaveBeenCalled();
  expect(dialog.getByText(/Chưa thể xác nhận lệnh xóa/)).toBeVisible();
});

it("không đổi lệnh xóa thành ẩn khi thiếu số học viên", async () => {
  getCourses.mockResolvedValue({
    items: [{ ...entry, studentCount: undefined, status: "PUBLISHED" }],
    total: 1, page: 1, pageSize: 10, totalPages: 1,
  });
  const { click } = await renderCourses();
  await click(checkbox("Chọn khóa học Khóa mẫu A"));
  await click(screen.getByRole("button", { name: "Xóa hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(/Chưa xác định được số học viên/)).toBeVisible();
  expect(dialog.queryByRole("button", { name: /Xóa|ẩn/ })).toBeNull();
  expect(deleteCourse).not.toHaveBeenCalled();
  expect(updateCourse).not.toHaveBeenCalled();
});

it("kiểm tra lại chỉ đọc khóa chưa rõ kết quả và giữ lý do bị từ chối của khóa khác", async () => {
  updateCourse.mockRejectedValueOnce({ isAxiosError: true, response: { status: 403 } })
    .mockRejectedValueOnce({ isAxiosError: true, response: { status: 408 } });
  const read = jest.mocked(courseService.getCourseById);
  read.mockResolvedValueOnce({ ...courses[2], status: "PUBLISHED", hasPublicationStatus: false })
    .mockResolvedValueOnce({ ...courses[2], status: "PUBLISHED", hasPublicationStatus: true });
  const { click } = await renderCourses();
  await click(checkbox("Chọn tất cả khóa học trên trang"));
  await click(screen.getByRole("button", { name: "Xuất bản hàng loạt" }));
  const dialog = within(screen.getByRole("dialog"));
  await click(dialog.getByRole("button", { name: "Xuất bản 2 khóa học" }));
  await click(await dialog.findByRole("button", { name: "Kiểm tra lại" }));
  expect(await dialog.findByText(/Đã xuất bản thành công 1 khóa học/)).toBeVisible();
  expect(dialog.getByText("Khóa mẫu A").closest("li")).toHaveTextContent("Bạn không có quyền");
  expect(dialog.queryByText("Khóa mẫu C")).toBeNull();
  expect(dialog.queryByText("Kiểm tra lại")).toBeNull();
  expect(updateCourse).toHaveBeenCalledTimes(2);
  expect(read.mock.calls).toEqual([["course-c"], ["course-c"]]);
});
