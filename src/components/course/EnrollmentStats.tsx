import React from "react";
import { Books, ChartBar, Clock, PlayCircle, Users } from "@phosphor-icons/react";

interface EnrollmentStatsProps {
  studentCount?: number;
  chapterCount?: number;
  lessonCount?: number;
  totalDurationHours?: number;
}

export function EnrollmentStats({
  studentCount,
  chapterCount,
  lessonCount,
  totalDurationHours,
}: EnrollmentStatsProps) {
  const formatNumber = (num?: number, suffix = "") => {
    if (typeof num !== "number" || isNaN(num)) return "—";
    return `${num.toLocaleString("vi-VN")}${suffix}`;
  };

  const stats = [
    { label: "Số chương", value: formatNumber(chapterCount, " chương"), icon: Books },
    { label: "Số bài học", value: formatNumber(lessonCount, " bài"), icon: PlayCircle },
    { label: "Học viên ghi danh", value: formatNumber(studentCount), icon: Users },
    {
      label: "Tổng thời lượng", value: typeof totalDurationHours === "number" ? `${totalDurationHours} giờ` : "—",
      icon: Clock,
    },
  ];

  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900 sm:p-6">
      <h2 className="flex items-center gap-3 text-lg font-semibold leading-[26px]">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-info-100 text-info-600">
          <ChartBar size={20} weight="duotone" aria-hidden="true" />
        </span>
        Số liệu khóa học
      </h2>
      <dl className="grid flex-1 auto-rows-fr gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center justify-between gap-2 border-t border-neutral-200 py-3">
            <dt className="flex items-center gap-2 text-sm leading-[22px] text-neutral-700">
              <Icon size={16} className="shrink-0 text-info-600" aria-hidden="true" />
              {label}
            </dt>
            <dd className="max-w-[48%] shrink-0 text-right text-xl font-semibold leading-7 tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
