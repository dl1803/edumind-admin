"use client";

import React from "react";
import { Users, UserCheck, UserMinus, BookOpen } from "@phosphor-icons/react";
import { InstructorStats, InstructorStatus } from "@/types/instructor.types";
import { MetricCard } from "@/components/charts/MetricCard";

interface InstructorKPICardsProps {
  stats?: InstructorStats;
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
    { status: "", label: "Tổng giảng viên", count: stats?.total, icon: Users, tone: "purple" },
    { status: "active", label: "Đang cộng tác", count: stats?.activeCount, icon: UserCheck, tone: "green" },
    { status: "suspended", label: "Tạm ngưng", count: stats?.suspendedCount, icon: UserMinus, tone: "amber" },
  ] as const;

  return (
    <div role="group" aria-label="Thống kê giảng viên" className="grid auto-rows-fr grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
      {filters.map(({ status, label, count, icon, tone }) => (
        <MetricCard key={status} label={label} value={count?.toLocaleString("vi-VN") ?? "—"}
          icon={icon} tone={tone} pressed={currentStatusFilter === status}
          onClick={() => handleToggle(status)} />
      ))}
      <MetricCard label="Khóa học phụ trách" value={stats?.totalCourses?.toLocaleString("vi-VN") ?? "—"} icon={BookOpen} tone="blue" />
    </div>
  );
}
