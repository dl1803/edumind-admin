import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { AdminStyleProvider } from "@/context/AdminStyleContext";
import { DataTable } from "@/components/data-table/DataTable";
import { toast, useToastStore } from "@/hooks/useToast";
import { Modal } from "../Modal";
import { ToastContainer } from "../Toast";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));

describe.each(["/courses", "/settings"])("Hành vi thành phần tại %s", (route) => {
  beforeEach(() => {
    jest.mocked(usePathname).mockReturnValue(route);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("giữ vòng Tab trong hộp thoại và đóng bằng Escape", () => {
    const close = jest.fn();
    render(<AdminStyleProvider><Modal title="Xác nhận" open onClose={close} hideHeader>
      <button>Đầu</button><button>Cuối</button>
    </Modal></AdminStyleProvider>);
    const first = screen.getByText("Đầu");
    const last = screen.getByText("Cuối");
    for (const button of [first, last]) {
      jest.spyOn(button, "getClientRects").mockReturnValue([button.getBoundingClientRect()] as unknown as DOMRectList);
    }
    first.focus();
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, { key: "Escape" });
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("phân trang và tìm kiếm trên toàn bộ dữ liệu phía máy khách", async () => {
    render(<AdminStyleProvider>
      <DataTable data={Array.from({ length: 6 }, (_, i) => ({ name: "Mục " + (i + 1) }))}
        columns={[{ key: "name", header: "Tên", accessor: "name" }]}
        rowKey={row => row.name} pageSize={5} searchKeys={["name"]} />
    </AdminStyleProvider>);
    fireEvent.click(within(screen.getByRole("navigation")).getByRole("button", { name: "2" }));
    expect(screen.getByText("Mục 6")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Tìm kiếm..."), { target: { value: "Mục 1" } });
    expect(await screen.findByText("Mục 1")).toBeInTheDocument();
    expect(screen.queryByText("Mục 6")).not.toBeInTheDocument();
  });

  it("ghi nhận khác biệt về giới hạn và tạm dừng thông báo khi di chuột", () => {
    jest.useFakeTimers();
    useToastStore.setState({ toasts: [] });
    render(<AdminStyleProvider><ToastContainer /></AdminStyleProvider>);
    act(() => {
      toast.info("Tin đầu");
      toast.warning("Cảnh báo");
      toast.error("Lỗi");
      toast.success("Hoàn tất");
    });
    const standard = route === "/settings";
    expect(screen.getAllByLabelText("Đóng thông báo")).toHaveLength(standard ? 3 : 4);
    const alert = screen.getByRole("alert");
    fireEvent.mouseEnter(alert);
    act(() => { jest.advanceTimersByTime(5100); });
    expect(screen.queryAllByRole("alert")).toHaveLength(standard ? 1 : 0);
    if (standard) fireEvent.mouseLeave(alert);
    act(() => { jest.advanceTimersByTime(5100); });
    expect(screen.queryAllByRole("alert")).toHaveLength(0);
  });
});
