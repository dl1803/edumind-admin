import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import DashboardLayout from "@/app/(dashboard)/layout";
import { ADMIN_MENU_ITEMS } from "@/config/menu";
import { TopBarContent } from "@/context/TopBarContext";
import { PageHeader } from "../PageHeader";

let mockPath: string;
const mockPush = jest.fn();
const mockLogout = { mutate: jest.fn(), isPending: false };

jest.mock("next/image", () => function TestImage({ src, alt }: { src: string; alt: string }) {
  return React.createElement("img", { src, alt });
});

jest.mock("next/navigation", () => ({
  usePathname: () => mockPath,
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("@/hooks/useAuth", () => ({
  useAdminProfile: () => ({ name: "Quản trị viên", initials: "QT" }),
  useLogout: () => mockLogout,
}));

const originalMatchMedia = window.matchMedia;
let width: number;

beforeEach(() => {
  jest.clearAllMocks();
  mockLogout.isPending = false;
  mockPath = "/courses";
  width = 1440;
  window.matchMedia = jest.fn().mockImplementation((query: string) => ({
    matches: query === "(max-width: 768px)" ? width <= 768 : width >= 1280,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
});

afterEach(() => {
  window.matchMedia = originalMatchMedia;
  document.body.style.overflow = "";
});

const menu = () => screen.getByRole("navigation", { name: "Điều hướng quản trị" });
const button = (name: string) => screen.getByRole("button", { name });

it("giữ các nhóm, đủ 10 đích và điều hướng bàn phím khi thu gọn", () => {
  width = 1024;
  mockPath = "/courses/crs-01/edit";
  render(<DashboardLayout>Chi tiết</DashboardLayout>);
  expect(screen.getByRole("img", { name: "EduMind" })).toHaveAttribute("src", "/Logo_khongnen.png");
  const nav = within(menu());
  expect(nav.getAllByRole("group").map(group => group.getAttribute("aria-label"))).toEqual([
    "Tổng quan", "Nội dung học tập", "Người dùng", "Phân tích và hệ thống",
  ]);
  const links = nav.getAllByRole("link");
  expect(links).toHaveLength(10);
  expect(links.map(link => link.getAttribute("href"))).toEqual(ADMIN_MENU_ITEMS.map(item => item.href));
  links.forEach((link, i) => {
    expect(link).toHaveAccessibleName(ADMIN_MENU_ITEMS[i].title);
    expect(link).toHaveAttribute("title", ADMIN_MENU_ITEMS[i].title);
  });
  expect(nav.getByRole("link", { current: "page" })).toBe(links[1]);
  links[0].focus();
  fireEvent.keyDown(links[0], { key: "ArrowUp" });
  expect(links[9]).toHaveFocus();
  fireEvent.keyDown(links[9], { key: "ArrowDown" });
  expect(links[0]).toHaveFocus();
  fireEvent.click(button("Mở rộng thanh bên"));
  const collapse = button("Thu gọn thanh bên");
  expect(menu().compareDocumentPosition(collapse) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(within(screen.getByLabelText("Thanh bên")).getByText("Portal")).toBeVisible();
  expect(screen.queryByText("Cổng quản trị")).not.toBeInTheDocument();
  fireEvent.click(collapse);
  expect(button("Mở rộng thanh bên")).toBeInTheDocument();
});

it.each([390, 768])("khóa cuộn, giữ focus trong menu và trả focus khi đóng ở %i px", viewport => {
  width = viewport;
  document.body.style.overflow = "auto";
  const { rerender } = render(<DashboardLayout>Danh sách</DashboardLayout>);
  const trigger = button("Mở menu");
  const background = screen.getByRole("main").parentElement;
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  fireEvent.click(trigger);
  const drawer = screen.getByRole("dialog", { name: "Thanh bên" });
  const close = button("Đóng menu");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(trigger).toHaveAttribute("aria-controls", drawer.id);
  expect(background).toHaveAttribute("inert");
  expect(document.body.style.overflow).toBe("hidden");
  expect(close).toHaveFocus();
  const first = within(drawer).getByRole("link", { name: "Tổng quan" });
  expect(within(drawer).getAllByRole("button")).toEqual([close]);
  expect(menu().compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.keyDown(close, { key: "Tab" });
  expect(first).toHaveFocus();
  fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
  expect(close).toHaveFocus();
  fireEvent.keyDown(close, { key: "Escape" });
  expect(trigger).toHaveFocus();
  expect(background).not.toHaveAttribute("inert");
  expect(document.body.style.overflow).toBe("auto");
  fireEvent.click(trigger);
  fireEvent.click(button("Đóng menu"));
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  mockPath = "/categories";
  rerender(<DashboardLayout>Danh mục</DashboardLayout>);
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(document.body.style.overflow).toBe("auto");
  expect(within(menu()).queryByRole("link", { current: "page" })).toBeNull();
  const breadcrumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
  expect(within(breadcrumbs).getByRole("link", { name: "Khóa học" })).toHaveAttribute("href", "/courses");
});

it("giữ liên kết form của trang cũ và gỡ action khi sang trang dùng PageHeader", () => {
  mockPath = "/courses/new";
  const { rerender } = render(
    <DashboardLayout>
      <TopBarContent breadcrumb="Tạo mới" actions={<button type="submit" form="course">Lưu nháp</button>} />
      <form id="course" />
    </DashboardLayout>
  );
  const header = screen.getByRole("banner");
  expect(within(header).getByRole("button", { name: "Lưu nháp" })).toHaveAttribute("form", "course");
  mockPath = "/courses";
  rerender(
    <DashboardLayout>
      <PageHeader title="Danh sách khóa học" actions={<a href="/courses/new">Tạo khóa học</a>} />
    </DashboardLayout>
  );
  expect(screen.queryByText("Lưu nháp")).toBeNull();
  expect(header).toHaveTextContent("Danh sách khóa học");
  expect(screen.getByRole("main")).toContainElement(screen.getByRole("link", { name: "Tạo khóa học" }));
});

it("chỉ đăng xuất từ menu tài khoản, giữ đường tới cài đặt và trạng thái chờ", () => {
  const { rerender } = render(<DashboardLayout>Danh sách</DashboardLayout>);
  const account = button("Tài khoản quản trị");
  fireEvent.click(account);
  fireEvent.click(button("Cài đặt hệ thống"));
  expect(mockPush).toHaveBeenCalledWith("/settings");
  expect(screen.queryByRole("button", { name: "Đăng xuất" })).toBeNull();
  fireEvent.click(account);
  const logout = button("Đăng xuất");
  expect(screen.getByRole("banner")).toContainElement(logout);
  fireEvent.click(logout);
  expect(mockLogout.mutate).toHaveBeenCalledTimes(1);
  mockLogout.isPending = true;
  rerender(<DashboardLayout>Danh sách</DashboardLayout>);
  expect(button("Đang đăng xuất…")).toBeDisabled();
});
