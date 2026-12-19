"use client";

import React from "react";
import { Users, UserCheck, UserMinus, BookOpen } from "@phosphor-icons/react";
import { InstructorStats, InstructorStatus } from "@/types/instructor.types";
import { cn } from "@/lib/utils";

interface InstructorKPICardsProps {
  stats: InstructorStats;
  currentStatusFilter?: InstructorStatus | "";
  onSelectStatusFilter?: (status: InstructorStatus | "") => void;
}

export function InstructorKPICards({
  stats,
  currentStatusFilter = "",
  onSelectStatusFilter,
}: InstructorKPICardsProps) {
  const handleToggle = (status: InstructorStatus | "") => {
    if (!onSelectStatusFilter) return;
    if (currentStatusFilter === status) {
      onSelectStatusFilter("");
    } else {
      onSelectStatusFilter(status);
    }
  };

  const filters = [
    { status: "", label: "Tổng giảng viên", count: stats.total, Icon: Users },
    { status: "active", label: "Đang cộng tác", count: stats.activeCount, Icon: UserCheck },
    { status: "suspended", label: "Tạm ngưng", count: stats.suspendedCount, Icon: UserMinus },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 xl:grid-cols-4">
      {filters.map(({ status, label, count, Icon }) => (
        <button
          key={status}
          type="button"
          onClick={() => handleToggle(status)}
          aria-pressed={currentStatusFilter === status}
          className={cn(
            "flex flex-col gap-2 p-3 text-left text-sm leading-[22px] hover:bg-primary-50 focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-primary-700 sm:p-5",
            currentStatusFilter === status ? "bg-primary-50 text-primary-700" : "bg-white text-neutral-600"
          )}
        >
          <span className="flex items-center gap-2">
            <Icon aria-hidden="true" size={16} className="shrink-0" />
            {label}
          </span>
          <span className="mt-auto text-[32px] font-bold leading-10 tabular-nums text-neutral-900">{count}</span>
        </button>
      ))}
      <div className="flex flex-col gap-2 bg-white p-3 text-sm leading-[22px] text-neutral-600 sm:p-5">
        <span className="flex items-center gap-2">
          <BookOpen aria-hidden="true" size={16} className="shrink-0" />
          Khóa học phụ trách
        </span>
        <span className="mt-auto text-[32px] font-bold leading-10 tabular-nums text-neutral-900">{stats.totalCourses}</span>
      </div>
    </div>
  );
}
