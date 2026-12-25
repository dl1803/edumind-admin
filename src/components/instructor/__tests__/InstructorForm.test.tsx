import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { InstructorDetail } from "@/types/instructor.types";
import { InstructorForm } from "../InstructorForm";

const mockMutate = jest.fn();
const mockRefetch = jest.fn();
const mockPush = jest.fn();
const mockLoad = jest.fn();
const mockSave = jest.fn();

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("@/hooks/useInstructors", () => ({
  useInstructor: (id?: string) => mockLoad(id),
  useSaveInstructor: (id?: string) => mockSave(id),
}));

const profile: InstructorDetail = {
  id: "test-instructor",
  name: "Giảng viên thử nghiệm",
  title: "Chuyên môn thử nghiệm",
  is_active: true,
  created_at: "2026-01-01",
  courses: [{ id: "test-course", title: "Khóa học thử nghiệm", status: "draft", enrolled_count: 0 }],
};

const save = () => screen.getByRole("button", { name: "Lưu hồ sơ" });
const changeText = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });

async function trySubmit() {
  const form = screen.getByRole("textbox", { name: "Họ và tên" }).closest("form");
  if (!form) throw new Error("Không tìm thấy form hồ sơ");
  await act(async () => { fireEvent.submit(form); });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockLoad.mockImplementation(id => ({ data: id ? profile : undefined, refetch: mockRefetch }));
  mockSave.mockReturnValue({ mutate: mockMutate, isPending: false });
});

it("kiểm tra email liên hệ và chỉ tạo hồ sơ với các trường đã nhập", async () => {
  render(<InstructorForm />);
  expect(screen.getByRole("textbox", { name: "Email liên hệ" })).toHaveAccessibleDescription(/không tạo tài khoản/);
  changeText("Họ và tên", profile.name);
  changeText("Học vị / Chuyên môn", profile.title);
  changeText("Email liên hệ", "sai");
  await act(async () => { fireEvent.click(save()); });
  expect(screen.getByRole("alert")).toHaveTextContent("Email không hợp lệ.");
  expect(mockMutate).not.toHaveBeenCalled();

  changeText("Email liên hệ", "test@example.com");
  await act(async () => { fireEvent.click(save()); });
  expect(mockMutate).toHaveBeenCalledTimes(1);
  const [data, callbacks] = mockMutate.mock.calls[0];
  expect(Object.fromEntries(data)).toEqual({
    name: profile.name, title: profile.title, email: "test@example.com", is_active: "true",
  });
  expect(mockPush).not.toHaveBeenCalled();
  callbacks.onSuccess();
  expect(mockPush).toHaveBeenCalledWith("/instructors");
});

it("khóa nút lưu khi chưa thay đổi, giữ liên kết khóa học và chỉ gửi phần đã sửa", async () => {
  render(<InstructorForm id={profile.id} />);
  expect(screen.getByRole("link", { name: profile.courses[0].title })).toHaveAttribute("href", "/courses/test-course");
  expect(save()).toBeDisabled();
  fireEvent.click(save());
  expect(mockMutate).not.toHaveBeenCalled();
  changeText("Tiểu sử", "Bản chỉnh sửa");
  expect(save()).toBeEnabled();
  await act(async () => { fireEvent.click(save()); });
  expect(mockSave).toHaveBeenCalledWith(profile.id);
  expect(Object.fromEntries(mockMutate.mock.calls[0][0])).toEqual({ bio: "Bản chỉnh sửa" });
});

it.each([
  [new File(["test"], "test.gif", { type: "image/gif" }), "Vui lòng chọn ảnh JPG, PNG hoặc WebP."],
  [new File([new Uint8Array(3 * 1024 * 1024 + 1)], "test.png", { type: "image/png" }), "Ảnh vượt quá 3 MB."],
] as const)("chặn ảnh không hợp lệ (%s) và cho phép bỏ qua ảnh", async (file, message) => {
  render(<InstructorForm id={profile.id} />);
  changeText("Tiểu sử", "Bản chỉnh sửa");
  fireEvent.change(screen.getByLabelText("Chọn ảnh đại diện"), { target: { files: [file] } });
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  expect(save()).toBeDisabled();
  await trySubmit();
  expect(mockMutate).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Bỏ qua ảnh này" }));
  expect(save()).toBeEnabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("chặn gửi lại và hủy khi đang lưu, giữ nội dung sau lỗi lưu", async () => {
  const { rerender } = render(<InstructorForm id={profile.id} />);
  changeText("Tiểu sử", "Bản chỉnh sửa");
  mockSave.mockReturnValue({ mutate: mockMutate, isPending: true });
  rerender(<InstructorForm id={profile.id} />);
  expect(screen.getByRole("button", { name: "Đang lưu…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Hủy" })).toBeDisabled();
  await trySubmit();
  expect(mockMutate).not.toHaveBeenCalled();
  mockSave.mockReturnValue({ mutate: mockMutate, isError: true });
  rerender(<InstructorForm id={profile.id} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Không thể lưu hồ sơ.");
  expect(screen.getByRole("textbox", { name: "Tiểu sử" })).toHaveValue("Bản chỉnh sửa");
  expect(save()).toBeEnabled();
});

it("hiện trạng thái tải và cho phép thử lại sau lỗi tải", () => {
  mockLoad.mockReturnValue({ data: undefined });
  const { rerender } = render(<InstructorForm id={profile.id} />);
  expect(screen.getByRole("status")).toHaveTextContent("Đang tải hồ sơ giảng viên");
  mockLoad.mockReturnValue({ isError: true, refetch: mockRefetch });
  rerender(<InstructorForm id={profile.id} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Không thể tải hồ sơ giảng viên.");
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  expect(mockRefetch).toHaveBeenCalledTimes(1);
  expect(mockSave).not.toHaveBeenCalled();
});

it("cảnh báo dữ liệu mẫu, ẩn khóa học và chặn cả gửi trực tiếp", async () => {
  const previous = process.env.NEXT_PUBLIC_USE_MOCK;
  try {
    process.env.NEXT_PUBLIC_USE_MOCK = "true";
    jest.isolateModules(() => {
      jest.doMock("react", () => React);
      const { InstructorForm: MockForm } = jest.requireActual<typeof import("../InstructorForm")>("../InstructorForm");
      render(<MockForm id={profile.id} />);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Đang xem dữ liệu mẫu.");
    expect(screen.queryByRole("link", { name: profile.courses[0].title })).not.toBeInTheDocument();
    changeText("Tiểu sử", "Bản chỉnh sửa");
    expect(save()).toBeDisabled();
    await trySubmit();
    expect(mockMutate).not.toHaveBeenCalled();
  } finally {
    jest.dontMock("react");
    if (previous === undefined) delete process.env.NEXT_PUBLIC_USE_MOCK;
    else process.env.NEXT_PUBLIC_USE_MOCK = previous;
  }
});
