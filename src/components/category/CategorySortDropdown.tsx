"use client";

import React from "react";
import { CategorySortKey, CategorySortDirection } from "./CategoryTable";
import { SelectDropdown } from "@/components/ui/SelectDropdown";

export interface SortOption {
  key: CategorySortKey;
  dir: CategorySortDirection;
  label: string;
}

const SORT_OPTIONS: SortOption[] = [
  { key: "createdAt", dir: "desc", label: "Tạo mới nhất" },
  { key: "name", dir: "asc", label: "Tên danh mục (A-Z)" },
  { key: "name", dir: "desc", label: "Tên danh mục (Z-A)" },
  { key: "courseCount", dir: "desc", label: "Số khóa học (Nhiều nhất)" },
  { key: "courseCount", dir: "asc", label: "Số khóa học (Ít nhất)" },
];

interface CategorySortDropdownProps {
  showDates?: boolean;
  sortKey: CategorySortKey;
  sortDir: CategorySortDirection;
  onSelect: (key: CategorySortKey, dir: CategorySortDirection) => void;
}

export function CategorySortDropdown({
  showDates = true,
  sortKey,
  sortDir,
  onSelect,
}: CategorySortDropdownProps) {
  return (
    <div className="flex w-full items-center gap-2 text-sm font-medium sm:w-auto">
      <span className="shrink-0 text-neutral-600">Sắp xếp:</span>
      <SelectDropdown
        fullWidth
        className="h-10 !rounded-lg !bg-white !text-sm sm:min-w-56"
        title="Công cụ sắp xếp danh mục"
        value={`${sortKey}-${sortDir}`}
        options={SORT_OPTIONS.filter(opt => showDates || opt.key !== "createdAt").map((opt) => ({
          label: opt.label,
          value: `${opt.key}-${opt.dir}`,
        }))}
        onChange={(val) => {
          const [key, dir] = val.split("-") as [
            CategorySortKey,
            CategorySortDirection
          ];
          onSelect(key, dir);
        }}
      />
    </div>
  );
}
