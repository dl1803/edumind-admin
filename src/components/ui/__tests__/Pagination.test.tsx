import { render, screen } from "@testing-library/react";
import { Pagination, getPageItems } from "../Pagination";

describe("Pagination logic", () => {
  it("trả về [1] khi chỉ có 1 trang", () => {
    expect(getPageItems(1, 1)).toEqual([1]);
  });

  it("trả về toàn bộ số trang nếu pageCount <= 5", () => {
    expect(getPageItems(1, 2)).toEqual([1, 2]);
    expect(getPageItems(2, 3)).toEqual([1, 2, 3]);
    expect(getPageItems(1, 4)).toEqual([1, 2, 3, 4]);
    expect(getPageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("hiển thị cửa sổ trượt quanh trang hiện tại khi pageCount > 5", () => {
    expect(getPageItems(1, 10)).toEqual([1, 2, 3, "...", 10]);
    expect(getPageItems(2, 10)).toEqual([1, 2, 3, "...", 10]);
    expect(getPageItems(3, 10)).toEqual([1, 2, 3, 4, "...", 10]);
    expect(getPageItems(4, 10)).toEqual([1, "...", 3, 4, 5, "...", 10]);
    expect(getPageItems(7, 10)).toEqual([1, "...", 6, 7, 8, "...", 10]);
    expect(getPageItems(8, 10)).toEqual([1, "...", 7, 8, 9, 10]);
    expect(getPageItems(9, 10)).toEqual([1, "...", 8, 9, 10]);
    expect(getPageItems(10, 10)).toEqual([1, "...", 8, 9, 10]);
  });

  it("không tạo dấu ... thừa khi pageCount = 6", () => {
    expect(getPageItems(3, 6)).toEqual([1, 2, 3, 4, "...", 6]);
    expect(getPageItems(4, 6)).toEqual([1, "...", 3, 4, 5, 6]);
  });

  it("giới hạn page nằm trong [1, pageCount]", () => {
    expect(getPageItems(0, 10)).toEqual([1, 2, 3, "...", 10]);
    expect(getPageItems(99, 10)).toEqual([1, "...", 8, 9, 10]);
  });

  it("luôn render và đánh dấu aria-current cho trang đang đứng", () => {
    render(<Pagination page={7} pageCount={10} onPageChange={jest.fn()} />);

    const current = screen.getByRole("button", { name: "7" });
    expect(current).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "6" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "8" })).toBeInTheDocument();
  });
});
