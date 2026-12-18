import React from "react";
import { FolderOpen, MagnifyingGlass, ArrowCounterClockwise } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { useAdminTokens } from "@/context/AdminStyleContext";

export interface DataTableEmptyProps {
  isFiltered: boolean;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  onResetFilters?: () => void;
  colSpan: number;
  contentClassName?: string;
}

export function DataTableEmpty({
  isFiltered,
  title,
  description,
  action,
  onResetFilters,
  colSpan,
  contentClassName = "",
}: DataTableEmptyProps) {
  const standard = useAdminTokens();
  return (
    <tr>
      <td colSpan={colSpan} className="py-12 px-4 text-center">
        <div className={`flex flex-col items-center justify-center max-w-sm mx-auto ${contentClassName}`}>
          <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
            {isFiltered ? <MagnifyingGlass size={24} /> : <FolderOpen size={24} />}
          </div>

          <h3 className={standard ? "text-base font-semibold text-neutral-900 mb-1" : "text-sm font-semibold text-neutral-900 mb-1"}>
            {title || (isFiltered ? "Không tìm thấy kết quả" : "Chưa có dữ liệu")}
          </h3>

          <p className={standard ? "text-xs leading-[18px] tracking-[0.01em] text-neutral-500 mb-4" : "text-xs text-neutral-500 mb-4"}>
            {description ||
              (isFiltered
                ? "Không tìm thấy bản ghi nào khớp với điều kiện tìm kiếm hoặc bộ lọc hiện tại."
                : "Hệ thống chưa ghi nhận bản ghi nào trong danh mục này.")}
          </p>

          {isFiltered && onResetFilters ? (
            <Button
              type="button"
              variant="outlined"
              size="sm"
              onClick={onResetFilters}
              leftIcon={<ArrowCounterClockwise size={standard ? 20 : 14} />}
              className={standard ? "h-11 px-6 rounded-lg border-[1.5px] leading-[22px] hover:border-primary-700 active:bg-primary-100" : "text-xs"}
            >
              Xóa bộ lọc
            </Button>
          ) : (
            action
          )}
        </div>
      </td>
    </tr>
  );
}
