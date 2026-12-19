"use client";

import React, { useState, useMemo, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Plus,
  BookOpen,
  CheckCircle,
  NotePencil,
  EyeSlash,
  Folder,
  Eye,
  PencilSimple,
  Trash,
  WarningCircle,
  ArrowClockwise,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { CourseActionDialog } from "@/components/course/CourseActionDialog";
import { MetricCard } from "@/components/charts/MetricCard";
import { StatusText } from "@/components/ui/StatusText";
import { DataTable } from "@/components/data-table/DataTable";
import { DataTableColumn } from "@/components/data-table/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { Course, CourseListParams } from "@/types/course.types";
import { courseService } from "@/services/course.service";
import { useCourseBatch } from "@/hooks/useCourseBatch";
import { useCourses } from "@/hooks/useCourses";
import { PageHeader } from "@/components/layout/PageHeader";

function CoursesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlParams: CourseListParams = useMemo(() => {
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);
    const search = searchParams.get("search") || "";
    const status = (searchParams.get("status") as Course["status"] | "") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortDir = (searchParams.get("sortDir") as "asc" | "desc") || "desc";

    return {
      page: isNaN(page) || page < 1 ? 1 : page,
      pageSize: isNaN(pageSize) || pageSize < 1 ? 10 : pageSize,
      search,
      status,
      categoryId,
      sortBy,
      sortDir,
    };
  }, [searchParams]);

  const [params, setParams] = useState<CourseListParams>(urlParams);

  useEffect(() => {
    setParams(urlParams);
  }, [urlParams]);

  const updateParams = useCallback(
    (updater: (prev: CourseListParams) => CourseListParams) => {
      setParams((prev) => {
        const next = updater(prev);
        const sp = new URLSearchParams();
        if (next.page && next.page > 1) sp.set("page", String(next.page));
        if (next.pageSize && next.pageSize !== 10) sp.set("pageSize", String(next.pageSize));
        if (next.search) sp.set("search", next.search);
        if (next.status) sp.set("status", next.status);
        if (next.categoryId) sp.set("categoryId", next.categoryId);
        if (next.sortBy && next.sortBy !== "createdAt") sp.set("sortBy", next.sortBy);
        if (next.sortDir && next.sortDir !== "desc") sp.set("sortDir", next.sortDir);

        const qs = sp.toString();
        const targetUrl = qs ? `${pathname}?${qs}` : pathname;
        router.replace(targetUrl, { scroll: false });
        return next;
      });
    },
    [pathname, router]
  );

  const batch = useCourseBatch();
  const selectedIds = Array.from(batch.selected.keys());
  const { data: coursesData, isLoading, isError, refetch } = useCourses(params);
  const currentItems = useMemo(() => coursesData?.items || [], [coursesData?.items]);

  const isAllSelected =
    currentItems.length > 0 && currentItems.every((item) => selectedIds.includes(item.id));
  const isSomeSelected =
    currentItems.some((item) => selectedIds.includes(item.id)) && !isAllSelected;

  const handleToggleSelectAll = () => batch.toggle(currentItems, isAllSelected);

  const { data: stats } = useQuery({
    queryKey: ["courses-stats"],
    queryFn: async () => {
      const count = async (status?: Course["status"]) =>
        (await courseService.getCourses({ status, pageSize: 1 })).total;
      const [total, published, draft, archived] = await Promise.all([
        count(), count("PUBLISHED"), count("DRAFT"), count("ARCHIVED"),
      ]);
      if (published + draft + archived !== total) return { total };
      return { total, published, draft, archived };
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => courseService.getCategories(),
  });

  const handleStatusFilterChange = (status: Course["status"] | "") => {
    updateParams((prev) => ({
      ...prev,
      status: prev.status === status ? "" : status,
      page: 1,
    }));
  };

  const columns: DataTableColumn<Course>[] = [
    {
      key: "select",
      header: (
        <div className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={isAllSelected}
            ref={(input) => {
              if (input) input.indeterminate = isSomeSelected;
            }}
            onChange={handleToggleSelectAll}
            className="w-4 h-4 rounded accent-primary-700 cursor-pointer"
            aria-label="Chọn tất cả khóa học trên trang"
          />
        </div>
      ),
      width: "48px",
      cell: (row) => (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={selectedIds.includes(row.id)}
            onChange={() => batch.toggle([row], batch.selected.has(row.id))}
            className="w-4 h-4 rounded accent-primary-700 cursor-pointer"
            aria-label={`Chọn khóa học ${row.title}`}
          />
        </div>
      ),
    },
    {
      key: "title",
      header: "Tên khóa học",
      cell: (row) => (
        <Link
          href={`/courses/${row.id}`}
          className="min-w-0 group block"
          title={row.title}
        >
          <span className="line-clamp-2 break-words font-semibold text-neutral-900 transition-colors group-hover:text-primary-700 group-focus-visible:line-clamp-none">
            {row.title}
          </span>
          {(row.chapterCount != null || row.lessonCount != null) && (
            <p className="text-xs leading-[18px] text-neutral-600">
              {row.chapterCount ?? "—"} chương | {row.lessonCount ?? "—"} bài học
            </p>
          )}
        </Link>
      ),
    },
    {
      key: "categoryName",
      header: "Danh mục",
      cell: (row) => (
        <span className="line-clamp-2 text-neutral-700 [overflow-wrap:anywhere]" title={row.categoryName}>
          {row.categoryName || "Chưa phân loại"}
        </span>
      ),
    },
    {
      key: "priceVnd",
      header: "Giá bán",
      sortable: true,
      cell: (row) => (
        <span className="font-medium tabular-nums [overflow-wrap:anywhere]">
          {row.priceVnd.toLocaleString("vi-VN")}đ
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      cell: (row) => <StatusText list status={row.status} />,
    },
    {
      key: "instructorName",
      header: "Giảng viên",
      cell: (row) => (
        <span className="line-clamp-2 text-neutral-700 [overflow-wrap:anywhere]" title={row.instructorName}>
          {row.instructorName || "—"}
        </span>
      ),
    },
    {
      key: "studentCount",
      header: "Học viên",
      sortable: true,
      cell: (row) => (
        <span className="tabular-nums [overflow-wrap:anywhere]">
          {row.studentCount?.toLocaleString("vi-VN") ?? "—"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Ngày tạo",
      cell: (row) => {
        const d = new Date(row.createdAt);
        const dateFormatted = !isNaN(d.getTime())
          ? `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`
          : row.createdAt;
        return (
          <span className="text-xs leading-[18px] text-neutral-700 tabular-nums whitespace-nowrap">
            {dateFormatted}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "Hành động",
      width: "120px",
      cell: (row) => (
        <div className="flex items-center justify-center gap-1">
          <Link
            href={`/courses/${row.id}`}
            className="size-8 flex items-center justify-center rounded-lg text-neutral-600 hover:text-primary-700 hover:bg-primary-100 transition"
            title="Chi tiết khóa học"
          >
            <Eye size={16} />
          </Link>
          <Link
            href={`/courses/${row.id}/edit`}
            className="size-8 flex items-center justify-center rounded-lg text-neutral-600 hover:text-primary-700 hover:bg-primary-100 transition"
            title="Sửa khóa học"
          >
            <PencilSimple size={16} />
          </Link>
          <button
            type="button"
            onClick={() => batch.openDelete(row)}
            className="size-8 flex items-center justify-center rounded-lg text-neutral-600 hover:text-red-700 hover:bg-red-100 transition cursor-pointer"
            title="Xóa khóa học"
          >
            <Trash size={16} />
          </button>
        </div>
      ),
    },
  ];

  const filters = [
    { status: "", label: "Tổng khóa học", count: stats?.total, icon: BookOpen, tone: "purple" },
    { status: "PUBLISHED", label: "Đã xuất bản", count: stats?.published, icon: CheckCircle, tone: "green" },
    { status: "DRAFT", label: "Bản nháp", count: stats?.draft, icon: NotePencil, tone: "amber" },
    { status: "ARCHIVED", label: "Đã ẩn / Lưu trữ", count: stats?.archived, icon: EyeSlash, tone: "blue" },
  ] as const;

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Danh sách khóa học"
        description="Quản lý toàn bộ khóa học, trạng thái xuất bản và nội dung giảng dạy."
        actions={
          <>
            <Link
              href="/categories"
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-neutral-300 bg-white px-3 text-sm font-medium text-neutral-800 hover:bg-neutral-50 sm:px-4"
            >
              <Folder size={16} />
              Quản lý danh mục
            </Link>
            <Link
              href="/courses/new"
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg bg-primary-700 px-3 text-sm font-semibold text-white hover:bg-primary-800 active:bg-primary-900 sm:px-4"
            >
              <Plus size={16} weight="bold" />
              Tạo khóa học
            </Link>
          </>
        }
      />

      <div
        role="group"
        aria-label="Lọc theo trạng thái khóa học"
        className="grid auto-rows-fr grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4"
      >
        {filters.map(({ status, label, count, icon, tone }) => (
          <MetricCard key={status} label={label} value={count?.toLocaleString("vi-VN") ?? "—"}
            icon={icon} tone={tone} pressed={params.status === status}
            onClick={() => handleStatusFilterChange(status)} />
        ))}
      </div>

      {isError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-red-600" />
            <span>Không thể tải danh sách khóa học. Vui lòng thử lại.</span>
          </div>
          <Button
            variant="outlined"
            size="sm"
            onClick={() => refetch()}
            leftIcon={<ArrowClockwise size={14} />}
            className="h-10 shrink-0 whitespace-nowrap rounded-lg text-sm"
          >
            Thử lại
          </Button>
        </div>
      )}

      <DataTable<Course>
        integrated
        selectionBar={selectedIds.length > 0 && (
          <div
            role="group"
            aria-label="Thao tác hàng loạt"
            className="flex flex-wrap items-center gap-2 border-b border-primary-200 bg-primary-50 p-3 text-sm font-medium sm:px-4"
          >
            <span role="status" className="mr-auto font-semibold text-primary-900">
              Đã chọn {selectedIds.length} khóa học
            </span>
            <div className="order-last flex flex-wrap gap-2 sm:order-none">
              <button
                type="button"
                aria-label="Xuất bản hàng loạt"
                onClick={() => batch.open("publish", currentItems)}
                className="flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 hover:bg-neutral-50"
              >
                <CheckCircle size={16} /> Xuất bản
              </button>
              <button
                type="button"
                aria-label="Ẩn hàng loạt"
                onClick={() => batch.open("hide", currentItems)}
                className="flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 hover:bg-neutral-50"
              >
                <EyeSlash size={16} /> Ẩn
              </button>
              <button
                type="button"
                aria-label="Xóa hàng loạt"
                onClick={() => batch.open("delete", currentItems)}
                className="flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-red-700 hover:bg-red-50"
              >
                <Trash size={16} /> Xóa
              </button>
            </div>
            <button
              type="button"
              onClick={() => batch.clear()}
              className="flex h-10 items-center gap-2 rounded-lg px-3 text-primary-700 hover:bg-primary-100"
            >
              <X size={16} /> Bỏ chọn
            </button>
          </div>
        )}
        data={coursesData?.items || []}
        columns={columns}
        rowKey={(row) => row.id}
        mode="server"
        isLoading={isLoading}
        skeletonRows={6}
        searchable={true}
        searchPlaceholder="Tìm tên khóa học..."
        searchQuery={params.search || ""}
        onSearchChange={(query) => {
          updateParams((prev) => ({ ...prev, search: query, page: 1 }));
        }}
        filters={[
          {
            key: "categoryId",
            label: "Tất cả danh mục",
            options: categories.map((cat) => ({ label: cat.name, value: cat.id })),
          },
          {
            key: "status",
            label: "Tất cả trạng thái",
            options: [
              { label: "Đã xuất bản", value: "PUBLISHED" },
              { label: "Bản nháp", value: "DRAFT" },
              { label: "Đã ẩn", value: "ARCHIVED" },
            ],
          },
        ]}
        filterValues={{
          categoryId: params.categoryId || "",
          status: params.status || "",
        }}
        onResetFilters={() => {
          updateParams((prev) => ({
            ...prev,
            search: "",
            categoryId: "",
            status: "",
            page: 1,
          }));
        }}
        onFilterChange={(key, value) => {
          updateParams((prev) => ({
            ...prev,
            [key]: value,
            page: 1,
          }));
        }}
        toolbar={
          <div className="flex w-full items-center gap-2 text-sm font-medium text-neutral-600 lg:w-auto">
            <span className="shrink-0">Sắp xếp</span>
            <SelectDropdown
              title="Sắp xếp"
              fullWidth
              className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm lg:min-w-52"
              value={`${params.sortBy || "createdAt"}_${params.sortDir || "desc"}`}
              options={[
                { label: "Mới tạo nhất", value: "createdAt_desc" },
                { label: "Học viên đông nhất", value: "studentCount_desc" },
                { label: "Giá cao đến thấp", value: "priceVnd_desc" },
                { label: "Giá thấp đến cao", value: "priceVnd_asc" },
              ]}
              onChange={(val) => {
                const [field, dir] = val.split("_");
                updateParams((prev) => ({
                  ...prev,
                  sortBy: field,
                  sortDir: dir as "asc" | "desc",
                }));
              }}
            />
          </div>
        }
        pageSizeOptions={[5, 10, 20, 50]}
        entityName="khóa học"
        page={params.page || 1}
        pageSize={params.pageSize || 10}
        total={coursesData?.total || 0}
        onPageChange={(newPage) => {
          updateParams((prev) => ({ ...prev, page: newPage }));
        }}
        onPageSizeChange={(newSize) => {
          updateParams((prev) => ({ ...prev, pageSize: newSize, page: 1 }));
        }}
        sort={
          params.sortBy
            ? {
              key: params.sortBy,
              direction: params.sortDir || "asc",
            }
            : null
        }
        onSortChange={(sort) => {
          updateParams((prev) => ({
            ...prev,
            sortBy: sort?.key,
            sortDir: sort?.direction,
          }));
        }}
      />

      {batch.dialog && (
        <CourseActionDialog
          request={batch.dialog}
          pending={batch.pending}
          onClose={batch.close}
          onConfirm={batch.confirm}
        />
      )}
    </div>
  );
}

function CoursesLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-14 w-48 rounded-lg bg-neutral-200" />
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map(item => <div key={item} className="h-32 rounded-xl bg-neutral-200" />)}
      </div>
      <div className="h-96 rounded-xl border border-neutral-200 bg-white" />
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<CoursesLoadingSkeleton />}>
      <CoursesContent />
    </Suspense>
  );
}
