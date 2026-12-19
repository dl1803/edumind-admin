import React from "react";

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
    ["Số chương", formatNumber(chapterCount, " chương")],
    ["Số bài học", formatNumber(lessonCount, " bài")],
    ["Học viên ghi danh", formatNumber(studentCount)],
    ["Tổng thời lượng", typeof totalDurationHours === "number" ? `${totalDurationHours} giờ` : "—"],
  ];

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-4 text-neutral-900 sm:p-6">
      <h2 className="text-lg font-semibold leading-[26px]">Số liệu khóa học</h2>
      <dl className="mt-2 divide-y divide-neutral-200 border-b border-neutral-200">
        {stats.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-center justify-between gap-2 py-4">
            <dt className="text-sm leading-[22px] text-neutral-600">{label}</dt>
            <dd className="ml-auto text-right text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs leading-[18px] text-neutral-600">Số liệu hiện có, chỉ xem.</p>
    </section>
  );
}
