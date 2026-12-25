'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CaretRight } from '@phosphor-icons/react';

const PATH_LABELS: Record<string, string> = {
  dashboard: 'Tổng quan',
  courses: 'Khóa học',
  videos: 'Video & Xử lý AI',
  questions: 'Ngân hàng câu hỏi',
  exercises: 'Bài tập & Kiểm tra',
  instructors: 'Giảng viên',
  students: 'Học viên',
  revenue: 'Doanh thu',
  reports: 'Báo cáo & Phân tích',
  settings: 'Cài đặt hệ thống',
  new: 'Tạo mới',
  edit: 'Chỉnh sửa',
  categories: 'Danh mục',
  upload: 'Tải video',
  pipeline: 'Tiến trình xử lý',
  transcript: 'Duyệt phụ đề',
  learning: 'Học tập',
  ai: 'Thống kê AI',
};

export function Breadcrumb() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);

  if (pathname === '/categories' || pathname === '/courses') {
    return (
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
        {pathname === '/categories' ? (
          <Link href="/courses" className="text-neutral-600 hover:text-primary-700">Khóa học</Link>
        ) : <span className="text-neutral-600">Khóa học</span>}
        <CaretRight size={16} aria-hidden="true" className="text-neutral-500" />
        <span aria-current="page" className="font-medium text-neutral-900">
          {pathname === '/categories' ? 'Quản lý danh mục' : 'Danh sách khóa học'}
        </span>
      </nav>
    );
  }

  if (segments.length === 0) {
    return <span className="text-sm font-bold text-neutral-900">EduMind Portal</span>;
  }

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
      <Link
        href="/dashboard"
        className="text-neutral-600 hover:text-primary-700 font-medium transition"
      >
        Portal
      </Link>

      {segments.map((segment, index) => {
        const isLast = index === segments.length - 1;
        const href = `/${segments.slice(0, index + 1).join('/')}`;
        // Nếu là ID (crs-..., UUID hoặc số) thì hiển thị 'Chi tiết', ngược lại tra từ điển
        const isId =
          segment.startsWith('crs-') ||
          /^[0-9a-fA-F-]{8,}$/.test(segment) ||
          /^\d+$/.test(segment);
        const label = isId ? 'Chi tiết' : (PATH_LABELS[segment] || segment);
        const hasNoDetailRoute =
          segment === 'dev' ||
          (isId && (segments[0] === 'questions' || segments[0] === 'exercises'));

        return (
          <React.Fragment key={href}>
            <CaretRight size={12} className="text-neutral-400" />
            {isLast ? (
              <span aria-current="page" className="font-medium text-neutral-900">{label}</span>
            ) : hasNoDetailRoute ? (
              <span className="text-neutral-500 font-medium">{label}</span>
            ) : (
              <Link
                href={href}
                className="text-neutral-600 hover:text-primary-700 font-medium transition"
              >
                {label}
              </Link>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
