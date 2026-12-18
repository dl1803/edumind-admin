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
  { ...entry, id: "course-c", title: "Khóa mẫu C" },
];

const getCourses = jest.mocked(courseService.getCourses);
const updateCourse = jest.mocked(courseService.updateCourse);
const deleteCourse = jest.mocked(courseService.deleteCourse);

function checkbox(name: string) {
  return screen.getByRole("checkbox", { name });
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
});

it("giữ đúng ID đã chọn khi ẩn hàng loạt và không ghi dữ liệu khi mở hoặc hủy hộp xác nhận", async () => {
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
  await click(within(dialog).getByRole("button", { name: "Xác nhận ẩn (2)" }));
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
  await click(within(dialog).getByRole("button", { name: "Xác nhận xuất bản (2)" }));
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
  expect(within(dialog).queryByRole("button", { name: "Xóa vĩnh viễn" })).not.toBeInTheDocument();
  await click(within(dialog).getByRole("button", { name: "Ẩn hàng loạt" }));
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
  await click(within(dialog).getByRole("button", { name: "Xóa vĩnh viễn" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(deleteCourse.mock.calls).toEqual([["course-a"]]);
  expect(updateCourse).toHaveBeenCalledTimes(1);
});

it("giữ hộp xác nhận khi máy chủ từ chối xóa khóa học đã có người đăng ký", async () => {
  deleteCourse.mockRejectedValueOnce({
    response: { status: 409, data: { error: { code: "COURSE_HAS_ENROLLMENTS" } } },
  });
  const { click, submit } = await renderCourses();
  const row = screen.getByRole("row", { name: /Khóa mẫu C/ });
  await click(within(row).getByRole("button", { name: "Xóa khóa học" }));
  expect(deleteCourse).not.toHaveBeenCalled();

  const dialog = screen.getByRole("dialog");
  await click(within(dialog).getByRole("button", { name: "Xóa vĩnh viễn" }));
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith(
    "Không thể xóa khóa học đã có học viên đăng ký. Vui lòng chọn Ẩn khóa học."
  ));
  expect(deleteCourse.mock.calls).toEqual([["course-c"]]);
  expect(dialog).toBeInTheDocument();
  expect(toast.success).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
});
