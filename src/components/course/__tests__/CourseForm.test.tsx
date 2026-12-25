import { act, fireEvent, render, screen } from "@testing-library/react";
import { CourseForm } from "../CourseForm";
import type { CourseFormValues } from "@/types/course.types";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("next/dynamic", () => () => () => null);
jest.mock("@/hooks/useCourses", () => ({
  useCourseCategories: () => ({ data: [] }),
  useCourseInstructors: () => ({ data: [] }),
}));

const initial: CourseFormValues = {
  title: "Phân tích dữ liệu", description: "Học cách đọc dữ liệu", priceVnd: 0,
  categoryId: "a", instructorId: "i1", status: "DRAFT", chapters: [],
};
const save = jest.fn();
const choose = (file: File) => fireEvent.change(screen.getByLabelText("Ảnh bìa khóa học"), { target: { files: [file] } });
const drop = (file: File) => fireEvent.drop(screen.getByText(/Chọn ảnh hoặc kéo thả/), { dataTransfer: { files: [file] } });
const submit = async () => {
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Cập nhật thông tin" })); });
};

beforeEach(() => {
  save.mockClear();
  URL.createObjectURL = jest.fn().mockReturnValue("blob:cover");
  URL.revokeObjectURL = jest.fn();
});

it.each([choose, drop])("kiểm tra dung lượng trước khi tạo preview và gửi đúng file ở giới hạn", async add => {
  render(<CourseForm initialValues={initial} isEditMode onSubmit={save} />);
  add(new File([new Uint8Array(5242881)], "big.png", { type: "image/png" }));
  expect(URL.createObjectURL).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(/5 MB/);
  const file = new File([new Uint8Array(5242880)], "ok.png", { type: "image/png" });
  add(file);
  await submit();
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0][0].thumbnailFile).toBe(file);
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("giữ ảnh hợp lệ khi thay bằng tệp sai và thu hồi URL khi bỏ ảnh", () => {
  render(<CourseForm initialValues={initial} isEditMode onSubmit={save} />);
  choose(new File(["img"], "a.webp", { type: "image/webp" }));
  choose(new File(["fake"], "b.gif", { type: "image/gif" }));
  expect(screen.getByRole("alert")).toHaveTextContent(/WebP/);
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Xóa ảnh" }));
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:cover");
});

it("bỏ ảnh thay thế khôi phục ảnh máy chủ, không gửi lệnh xóa", async () => {
  render(<CourseForm initialValues={{ ...initial, thumbnailUrl: "/original.png" }} isEditMode onSubmit={save} />);
  expect(screen.queryByRole("button", { name: "Xóa ảnh" })).not.toBeInTheDocument();
  choose(new File(["img"], "a.jpg", { type: "image/jpeg" }));
  fireEvent.click(screen.getByRole("button", { name: "Giữ ảnh cũ" }));
  expect(screen.getByAltText("Ảnh bìa khóa học")).toHaveAttribute("src", "/original.png");
  await submit();
  expect(save.mock.calls[0][0].thumbnailFile).toBeNull();
});

it("không cho xuất bản chương rỗng nhưng vẫn lưu được bản nháp", async () => {
  const course = { ...initial, status: "PUBLISHED" as const, chapters: [{ id: "ch", title: "Mở đầu", order: 0, lessons: [] }] };
  render(<CourseForm initialValues={course} isEditMode onSubmit={save} />);
  await submit();
  expect(save).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Lưu nháp" })); });
  expect(save.mock.calls[0][0].status).toBe("DRAFT");
});
