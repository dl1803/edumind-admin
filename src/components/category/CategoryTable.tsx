"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  PencilSimple,
  Trash,
  CaretUp,
  CaretDown,
  CaretUpDown,
} from "@phosphor-icons/react";
import { Category } from "@/types/category.types";
import { formatDate } from "@/lib/utils";
import { Pagination } from "@/components/ui/Pagination";
import { SelectDropdown } from "@/components/ui/SelectDropdown";

export type CategorySortKey = "name" | "courseCount" | "createdAt";
export type CategorySortDirection = "asc" | "desc";

interface CategoryTableProps {
  categories: Category[];
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  isLoading?: boolean;
  sortKey?: CategorySortKey;
  sortDir?: CategorySortDirection;
  onSort?: (key: CategorySortKey) => void;
  isSearching?: boolean;
  onResetSearch?: () => void;
}

export function CategoryTable({
  categories,
  onEdit,
  onDelete,
  isLoading = false,
  sortKey,
  sortDir,
  onSort,
  isSearching = false,
  onResetSearch,
}: CategoryTableProps) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const total = categories.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(1);
    }
  }, [page, totalPages]);

  const safePage = Math.max(1, Math.min(page, totalPages));
  const fromIndex = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const toIndex = Math.min(safePage * pageSize, total);

  const paginatedCategories = useMemo(() => {
    return categories.slice((safePage - 1) * pageSize, safePage * pageSize);
  }, [categories, safePage, pageSize]);

  if (categories.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center space-y-2">
        <p className="text-sm font-semibold text-neutral-800">
          {isSearching ? "Không tìm thấy danh mục nào phù hợp" : "Chưa có danh mục nào"}
        </p>
        <p className="text-sm text-neutral-600 max-w-sm mx-auto">
          {isSearching
            ? "Không có kết quả nào khớp với từ khóa tìm kiếm của bạn. Hãy thử tìm với từ khóa khác."
            : "Hãy bấm vào nút \"Thêm danh mục\" ở trên để tạo danh mục đầu tiên cho hệ thống."}
        </p>
        {isSearching && onResetSearch && (
          <button
            type="button"
            onClick={onResetSearch}
            className="mt-2 px-4 py-2 text-sm font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-xl transition cursor-pointer"
          >
            Xóa tìm kiếm
          </button>
        )}
      </div>
    );
  }

  const showDates = categories.some(category => category.createdAt);
  const renderSortIcon = (key: CategorySortKey) => {
    if (sortKey !== key) {
      return (
        <CaretUpDown
          size={16}
          className="text-neutral-500 opacity-60 group-hover/th:opacity-100 transition"
        />
      );
    }
    return sortDir === "asc" ? (
      <CaretUp size={16} weight="bold" className="text-primary-600" />
    ) : (
      <CaretDown size={16} weight="bold" className="text-primary-600" />
    );
  };

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed text-center border-collapse min-w-[640px] text-sm leading-[22px]">
          <thead>
            <tr className="bg-neutral-50 text-[13px] leading-5 text-neutral-700 border-b border-neutral-200 whitespace-nowrap">
              {/* Tên danh mục */}
              <th
                className="py-3 px-4 text-center"
                aria-sort={sortKey === "name" ? (sortDir === "asc" ? "ascending" : "descending") : undefined}
              >
                <button
                  type="button"
                  onClick={() => onSort?.("name")}
                  className="inline-flex font-semibold cursor-pointer hover:text-primary-700 transition"
                  title="Sắp xếp theo tên danh mục"
                >
                  Tên danh mục
                </button>
              </th>

              {/* Số khóa học */}
              <th className="py-3 px-4 text-center">
                <button
                  type="button"
                  onClick={() => onSort?.("courseCount")}
                  className="group/th inline-flex items-center justify-center gap-2 font-semibold cursor-pointer hover:text-primary-700 transition"
                  title="Sắp xếp theo số khóa học"
                >
                  <span>Số khóa học</span>
                  {renderSortIcon("courseCount")}
                </button>
              </th>

              {showDates && (
              <th className="py-3 px-4 text-center">
                <button
                  type="button"
                  onClick={() => onSort?.("createdAt")}
                  className="group/th inline-flex items-center justify-center gap-2 font-semibold cursor-pointer hover:text-primary-700 transition"
                  title="Sắp xếp theo ngày tạo"
                >
                  <span>Ngày tạo</span>
                  {renderSortIcon("createdAt")}
                </button>
              </th>
              )}

              {/* Hành động */}
              <th className="py-3 px-4 w-52 text-center font-semibold">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 text-sm text-neutral-800">
            {paginatedCategories.map((category) => (
              <tr
                key={category.id}
                className="hover:bg-primary-50/30 transition group"
              >
                {/* Tên danh mục & Mô tả */}
                <td className="py-3 px-4 text-center">
                  <div className="mx-auto max-w-lg [overflow-wrap:anywhere]">
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
                      className="break-words font-medium text-neutral-900 text-sm hover:text-primary-700 transition-colors mx-auto block text-center cursor-pointer"
                    >
                      {category.name}
                    </button>
                    <span className="mx-auto mt-1 block max-w-md truncate text-xs leading-[18px] text-neutral-600">
                      {category.description || category.slug}
                    </span>
                  </div>
                </td>

                {/* Số khóa học (Flat Text) */}
                <td className="py-3 px-4 text-center font-sans tabular-nums text-neutral-700 text-sm font-medium whitespace-nowrap">
                  {category.courseCount > 0 ? (
                    <span>{category.courseCount} khóa học</span>
                  ) : (
                    <span className="text-neutral-500">0 khóa học</span>
                  )}
                </td>

                {showDates && (
                <td className="py-3 px-4 text-center font-sans tabular-nums text-neutral-600 text-sm whitespace-nowrap">
                  {formatDate(category.createdAt)}
                </td>
                )}

                {/* Thao tác Sửa / Xóa */}
                <td className="py-3 px-4 text-center whitespace-nowrap">
                  <div className="inline-flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
                      className="px-3 h-8 text-primary-700 hover:bg-primary-50 rounded-lg transition font-medium text-sm inline-flex items-center gap-1 border border-primary-200 cursor-pointer"
                      title="Chỉnh sửa danh mục"
                    >
                      <PencilSimple size={16} weight="bold" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(category)}
                      className="px-3 h-8 text-error-600 hover:bg-error-50 rounded-lg transition font-medium text-sm inline-flex items-center gap-1 border border-error-200 cursor-pointer"
                      title="Xóa danh mục"
                    >
                      <Trash size={16} weight="bold" />
                      <span>Xóa</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table Footer with dynamic pagination */}
      <div className="p-4 border-t border-neutral-200 bg-white flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-600 rounded-b-xl">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            Hiển thị{" "}
            <strong className="text-neutral-800 font-bold tabular-nums">
              {fromIndex} - {toIndex}
            </strong>{" "}
            trong tổng số{" "}
            <strong className="text-neutral-800 font-bold tabular-nums">
              {total}
            </strong>{" "}
            danh mục
          </span>

          <div className="flex items-center gap-1.5 ml-2">
            <span>Dòng:</span>
            <SelectDropdown
              value={pageSize}
              options={[5, 10, 20].map((sz) => ({
                label: `${sz}`,
                value: `${sz}`,
              }))}
              onChange={(val) => {
                setPageSize(Number(val));
                setPage(1);
              }}
              size="sm"
              placement="top"
              className="bg-white"
            />
          </div>
        </div>

        <Pagination
          page={page}
          pageCount={totalPages}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
