import { fireEvent, render, screen, within } from "@testing-library/react";
import type { StudentDetail } from "@/types/student.types";
import StudentsPage from "../page";
import StudentDetailPage from "../[id]/page";

const mockMutate = jest.fn();
const mockRouter = { push: jest.fn(), replace: jest.fn() };
const mockParams = new URLSearchParams();
const mockDetail = jest.fn();
const mockLock = jest.fn();
const mockEnrollments = jest.fn();
const mockAttempts = jest.fn();
const mockOrders = jest.fn();

jest.mock("next/navigation", () => ({
  usePathname: () => "/students",
  useRouter: () => mockRouter,
  useSearchParams: () => mockParams,
  useParams: () => ({ id: "s1" }),
}));

jest.mock("@/hooks/useStudents", () => ({
  useStudents: () => ({ data: { items: [mockDetail().data], total: 1 } }),
  useStudent: () => mockDetail(),
  useUpdateStudentLock: () => mockLock(),
  useStudentEnrollments: (...args: unknown[]) => mockEnrollments(...args),
  useStudentAttempts: (...args: unknown[]) => mockAttempts(...args),
  useStudentOrders: (...args: unknown[]) => mockOrders(...args),
}));

const student: StudentDetail = {
  id: "s1", fullName: "An", email: "an@example.org", emailVerified: true, avatarUrl: null,
  role: "student", status: "ACTIVE", createdAt: "2026-11-01", enrolledCourses: 5,
  completedCoursesCount: 3, totalStudyHours: 21, totalAttemptsCount: 17, totalSpentAmount: 450000,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockDetail.mockReturnValue({ data: student });
  mockLock.mockReturnValue({ mutate: mockMutate, isPending: false });
});

describe.each([
  ["danh sách", StudentsPage],
  ["chi tiết", StudentDetailPage],
] as const)("Quyền thao tác ở %s", (_, Page) => {
  it.each([
    { role: "admin", status: "ACTIVE" },
    { role: null, status: "LOCKED" },
    { role: "student", status: null },
  ])("chỉ cho xem khi role=$role, status=$status", fields => {
    mockDetail.mockReturnValue({ data: { ...student, ...fields } });
    render(<Page />);
    expect(screen.getAllByText(student.email).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /khóa tài khoản/i })).not.toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it.each([
    ["ACTIVE", true, true],
    ["UNLOCKED", false, true],
    ["LOCKED", true, false],
  ] as const)("hủy không gửi, xác nhận %s gửi đúng một lần", (status, emailVerified, locked) => {
    mockDetail.mockReturnValue({ data: { ...student, status, emailVerified } });
    const view = render(<Page />);
    const open = () => fireEvent.click(screen.getByRole("button", {
      name: locked ? /^Khóa tài khoản/ : /^Mở khóa tài khoản/,
    }));
    open();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Hủy" }));
    expect(mockMutate).not.toHaveBeenCalled();
    open();
    const confirm = () => within(screen.getByRole("dialog")).getByRole("button", {
      name: locked ? "Khóa tài khoản" : "Mở khóa",
    });
    fireEvent.click(confirm());
    expect(mockMutate).toHaveBeenCalledWith({ id: student.id, locked }, expect.any(Object));
    mockLock.mockReturnValue({ mutate: mockMutate, isPending: true });
    view.rerender(<Page />);
    expect(confirm()).toBeDisabled();
    fireEvent.click(confirm());
    expect(mockMutate).toHaveBeenCalledTimes(1);
  });
});

it("giữ hồ sơ và bốn tab khi từng phần lịch sử tải, lỗi hoặc trống", () => {
  mockEnrollments.mockReturnValue({ isLoading: true });
  mockAttempts.mockReturnValue({ isError: true });
  mockOrders.mockReturnValue({ data: { items: [] } });
  render(<StudentDetailPage />);
  const tab = (name: string) => fireEvent.click(screen.getByRole("tab", { name }));
  const panel = () => within(screen.getByRole("tabpanel"));
  expect(mockEnrollments).not.toHaveBeenCalled();
  tab("Khóa học đã đăng ký");
  expect(panel().getByRole("status")).toBeInTheDocument();
  expect(screen.getAllByRole("tab")).toHaveLength(4);
  expect(screen.getByText("21 giờ")).toBeInTheDocument();
  expect(mockAttempts).not.toHaveBeenCalled();
  tab("Lịch sử làm bài");
  expect(panel().getByText("Không thể tải lịch sử làm bài")).toBeInTheDocument();
  expect(mockOrders).not.toHaveBeenCalled();
  tab("Lịch sử mua hàng");
  expect(panel().getByText(/Chưa có đơn/)).toBeInTheDocument();
  tab("Thông tin tài khoản");
  expect(panel().getByText(student.email)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Khóa tài khoản" })).toBeEnabled();
});

it("không cho thay đổi tài khoản khi API trả 404", () => {
  mockDetail.mockReturnValue({ isError: true, error: { isAxiosError: true, response: { status: 404 } } });
  render(<StudentDetailPage />);
  expect(screen.getByRole("alert")).toHaveTextContent("Không tìm thấy học viên");
  expect(screen.queryByRole("button", { name: /khóa tài khoản/i })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Về danh sách" })).toHaveAttribute("href", "/students");
});
