"use client";

import React, { useState, useMemo, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  Warning,
  Lightbulb,
  ArrowClockwise,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatusText } from "@/components/ui/StatusText";
import { DataTable } from "@/components/data-table/DataTable";
import { DataTableColumn } from "@/components/data-table/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { Course, CourseListParams } from "@/types/course.types";
import { courseService } from "@/services/course.service";
import { useCourses, useDeleteCourse, useUpdateCourse } from "@/hooks/useCourses";
import { toast } from "@/hooks/useToast";
import { PageHeader } from "@/components/layout/PageHeader";
import { cn } from "@/lib/utils";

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

  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchAction, setBatchAction] = useState<"delete" | "hide" | "publish" | null>(null);

  const { data: coursesData, isLoading, isError, refetch } = useCourses(params);
  const deleteMutation = useDeleteCourse();
  const updateMutation = useUpdateCourse();
  const queryClient = useQueryClient();

  const currentItems = useMemo(() => coursesData?.items || [], [coursesData?.items]);
  const selectedCourses = useMemo(
    () => currentItems.filter((c) => selectedIds.includes(c.id)),
    [currentItems, selectedIds]
  );
  const batchTotalEnrolled = useMemo(
    () => selectedCourses.reduce((sum, c) => sum + (c.studentCount || 0), 0),
    [selectedCourses]
  );

  const isAllSelected =
    currentItems.length > 0 && currentItems.every((item) => selectedIds.includes(item.id));
  const isSomeSelected =
    currentItems.some((item) => selectedIds.includes(item.id)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const currentItemIds = currentItems.map((c) => c.id);
      setSelectedIds((prev) => prev.filter((id) => !currentItemIds.includes(id)));
    } else {
      const currentItemIds = currentItems.map((c) => c.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentItemIds])));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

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

  const handleConfirmHide = () => {
    if (!courseToDelete) return;
    updateMutation.mutate(
      { id: courseToDelete.id, payload: { status: "ARCHIVED" } },
      {
        onSuccess: () => {

          setCourseToDelete(null);
        },
      }
    );
  };

  const handleConfirmDelete = () => {
    if (!courseToDelete) return;
    deleteMutation.mutate(courseToDelete.id, {
      onSuccess: () => {

        setCourseToDelete(null);
      },
    });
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
      align: "center",
      headerAlign: "center",
      width: "48px",
      cell: (row) => (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={selectedIds.includes(row.id)}
            onChange={() => handleToggleSelect(row.id)}
            className="w-4 h-4 rounded accent-primary-700 cursor-pointer"
            aria-label={`Chọn khóa học ${row.title}`}
          />
        </div>
      ),
    },
    {
      key: "title",
      header: "Tên khóa học",
      headerAlign: "left",
      cell: (row) => (
        <Link
          href={`/courses/${row.id}`}
          className="min-w-0 group block"
          title={row.title}
        >
          <span className="line-clamp-2 break-words font-semibold text-neutral-900 transition-colors group-hover:text-primary-700 group-focus-visible:line-clamp-none">
            {row.title}
          </span>
          <p className="text-xs leading-[18px] text-neutral-600">
            {row.chapterCount || 4} chương | {row.lessonCount} bài học
          </p>
        </Link>
      ),
    },
    {
      key: "categoryName",
      header: "Danh mục",
      headerAlign: "left",
      width: "11%",
      cell: (row) => (
        <span className="block truncate text-neutral-700" title={row.categoryName}>
          {row.categoryName || "Chưa phân loại"}
        </span>
      ),
    },
    {
      key: "priceVnd",
      header: "Giá bán",
      sortable: true,
      align: "right",
      headerAlign: "right",
      width: "112px",
      cell: (row) => (
        <span className="font-medium tabular-nums [overflow-wrap:anywhere]">
          {row.priceVnd.toLocaleString("vi-VN")}đ
        </span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      align: "center",
      width: "132px",
      cell: (row) => (
        <StatusText
          status={row.status}
          className={cn(
            "gap-1 rounded-full bg-neutral-100 px-2 py-1 leading-[18px] [&_svg]:text-current",
            row.status === "PUBLISHED" && "bg-green-100 text-green-700",
            row.status === "DRAFT" && "bg-yellow-100 text-yellow-700"
          )}
        />
      ),
    },
    {
      key: "instructorName",
      header: "Giảng viên",
      headerAlign: "left",
      width: "11%",
      cell: (row) => (
        <span className="block truncate text-neutral-700" title={row.instructorName}>
          {row.instructorName}
        </span>
      ),
    },
    {
      key: "studentCount",
      header: "Học viên",
      sortable: true,
      align: "right",
      headerAlign: "right",
      width: "100px",
      cell: (row) => (
        <span className="tabular-nums [overflow-wrap:anywhere]">
          {row.studentCount.toLocaleString("vi-VN")}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Ngày tạo",
      align: "right",
      headerAlign: "right",
      width: "104px",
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
      align: "center",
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
            onClick={() => setCourseToDelete(row)}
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
    { status: "", label: "Tổng khóa học", count: stats?.total, Icon: BookOpen, tone: "bg-primary-100 text-primary-700" },
    { status: "PUBLISHED", label: "Đã xuất bản", count: stats?.published, Icon: CheckCircle, tone: "bg-success-100 text-success-700" },
    { status: "DRAFT", label: "Bản nháp", count: stats?.draft, Icon: NotePencil, tone: "bg-warning-100 text-warning-700" },
    { status: "ARCHIVED", label: "Đã ẩn / Lưu trữ", count: stats?.archived, Icon: EyeSlash, tone: "bg-info-100 text-info-600" },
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
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-neutral-200 bg-neutral-200 xl:grid-cols-4"
      >
        {filters.map(({ status, label, count, Icon, tone }) => {
          const active = params.status === status;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={active}
              onClick={() => handleStatusFilterChange(status)}
              className={cn(
                "flex items-center gap-2 border-b-4 px-3 py-3 text-left text-sm leading-5 transition-colors focus-visible:outline-primary-700 focus-visible:outline-offset-[-4px] sm:gap-4 sm:px-5 sm:py-4",
                active
                  ? "border-primary-700 bg-primary-100 font-semibold text-primary-800"
                  : "border-transparent bg-white font-medium text-neutral-700 hover:bg-primary-50"
              )}
            >
              <span className={cn(
                "grid size-8 shrink-0 place-items-center rounded-xl sm:size-12",
                active ? "bg-primary-700 text-white" : tone
              )}>
                <Icon weight="duotone" aria-hidden="true" className="size-5 sm:size-6" />
              </span>
              <span className="min-w-0">
                {label}
                <span className={cn("mt-1 block break-words text-xl font-semibold tabular-nums", !active && "text-neutral-950")}>
                  {count ?? "—"}
                </span>
              </span>
            </button>
          );
        })}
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
                onClick={() => setBatchAction("publish")}
                className="flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 hover:bg-neutral-50"
              >
                <CheckCircle size={16} /> Xuất bản
              </button>
              <button
                type="button"
                aria-label="Ẩn hàng loạt"
                onClick={() => setBatchAction("hide")}
                className="flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 hover:bg-neutral-50"
              >
                <EyeSlash size={16} /> Ẩn
              </button>
              <button
                type="button"
                aria-label="Xóa hàng loạt"
                onClick={() => setBatchAction("delete")}
                className="flex h-10 items-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-red-700 hover:bg-red-50"
              >
                <Trash size={16} /> Xóa
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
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

      {/* MODAL XÁC NHẬN XÓA / ẨN KHÓA HỌC (A-03 Prototype State 3) */}
      <Modal
        title="Xóa hoặc ẩn khóa học"
        open={Boolean(courseToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending && !updateMutation.isPending) {
            setCourseToDelete(null);
          }
        }}
        hideHeader
        size="md"
      >
        {courseToDelete && (
          <div className="space-y-4">
            {/* Header with Warning Icon */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 text-2xl border border-amber-200">
                <Warning size={26} weight="bold" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  {courseToDelete.studentCount > 0
                    ? "Cảnh báo: Khóa học đã có học viên!"
                    : "Xác nhận xóa khóa học"}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Xác nhận xóa khóa học khỏi hệ thống quản trị
                </p>
              </div>
            </div>

            {/* Body with Course & Student Alert */}
            {courseToDelete.studentCount > 0 ? (
              <>
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-900">{courseToDelete.title}</span>
                    <span className="font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded tabular-nums">
                      {courseToDelete.studentCount.toLocaleString("vi-VN")} học viên
                    </span>
                  </div>
                  <p className="text-xs text-amber-900/90 leading-relaxed">
                    Khóa học này hiện có{" "}
                    <strong className="tabular-nums font-bold">
                      {courseToDelete.studentCount.toLocaleString("vi-VN")} học viên
                    </strong>{" "}
                    đang theo học. Nếu xóa vĩnh viễn, toàn bộ lịch sử học tập, ghi chú, tiến độ và
                    chứng chỉ của học viên sẽ bị mất!
                  </p>
                </div>

                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 space-y-1.5">
                  <p className="font-bold text-neutral-800 flex items-center gap-1.5">
                    <Lightbulb size={16} weight="bold" className="text-purple-600 shrink-0" />
                    <span>Hướng dẫn từ hệ thống EduMind:</span>
                  </p>
                  <p className="text-neutral-500 leading-relaxed">
                    Bạn nên chọn <strong>&ldquo;Ẩn khóa học&rdquo;</strong> để khóa không còn xuất hiện
                    trên trang tìm kiếm và học viên mới không thể mua, trong khi các học viên cũ vẫn có
                    thể tiếp tục học nội dung.
                  </p>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                <p className="font-bold text-neutral-900">{courseToDelete.title}</p>
                <p className="text-neutral-600 leading-relaxed">
                  Khóa học này chưa có học viên nào theo học. Hành động này sẽ xóa vĩnh viễn khóa học
                  khỏi hệ thống và không thể hoàn tác.
                </p>
              </div>
            )}

            {/* Actions Bar */}
            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={deleteMutation.isPending || updateMutation.isPending}
                onClick={() => setCourseToDelete(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>

              <div className="flex items-center gap-2">
                {courseToDelete.studentCount > 0 ? (
                  <button
                    type="button"
                    disabled={deleteMutation.isPending || updateMutation.isPending}
                    onClick={handleConfirmHide}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <EyeSlash size={16} weight="bold" />
                    <span>Ẩn khóa học</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={deleteMutation.isPending || updateMutation.isPending}
                    onClick={handleConfirmDelete}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-sm cursor-pointer"
                    title="Xóa vĩnh viễn"
                  >
                    Xóa vĩnh viễn
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* MODAL XÁC NHẬN THAO TÁC HÀNG LOẠT (A-03 Batch Confirmation) */}
      <Modal
        title="Xác nhận thao tác hàng loạt"
        open={Boolean(batchAction)}
        onClose={() => {
          if (!deleteMutation.isPending && !updateMutation.isPending) {
            setBatchAction(null);
          }
        }}
        hideHeader
        size="md"
      >
        {batchAction === "delete" && (
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 text-2xl border border-amber-200">
                <Warning size={26} weight="bold" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  {batchTotalEnrolled > 0
                    ? `Cảnh báo: Các khóa học đã chọn có học viên!`
                    : `Xác nhận xóa ${selectedIds.length} khóa học`}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Xác nhận xóa các khóa học đã chọn khỏi hệ thống quản trị
                </p>
              </div>
            </div>

            {batchTotalEnrolled > 0 ? (
              <>
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-900">
                      Đã chọn {selectedIds.length} khóa học
                    </span>
                    <span className="font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded tabular-nums">
                      {batchTotalEnrolled.toLocaleString("vi-VN")} học viên
                    </span>
                  </div>
                  <p className="text-xs text-amber-900/90 leading-relaxed">
                    Các khóa học này hiện có tổng cộng{" "}
                    <strong className="tabular-nums font-bold">
                      {batchTotalEnrolled.toLocaleString("vi-VN")} học viên
                    </strong>{" "}
                    đang theo học. Nếu xóa vĩnh viễn, toàn bộ lịch sử học tập, ghi chú, tiến độ và
                    chứng chỉ của học viên sẽ bị mất!
                  </p>
                </div>

                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs text-neutral-600 space-y-1.5">
                  <p className="font-bold text-neutral-800 flex items-center gap-1.5">
                    <Lightbulb size={16} weight="bold" className="text-purple-600 shrink-0" />
                    <span>Hướng dẫn từ hệ thống EduMind:</span>
                  </p>
                  <p className="text-neutral-500 leading-relaxed">
                    Bạn nên chọn <strong>&ldquo;Ẩn hàng loạt&rdquo;</strong> để các khóa không còn xuất hiện
                    trên trang tìm kiếm và học viên mới không thể mua, trong khi các học viên cũ vẫn có
                    thể tiếp tục học nội dung.
                  </p>
                </div>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                <p className="font-bold text-neutral-900">
                  Danh sách {selectedIds.length} khóa học đã chọn
                </p>
                <p className="text-neutral-600 leading-relaxed">
                  Các khóa học này chưa có học viên nào theo học. Hành động này sẽ xóa vĩnh viễn khỏi
                  hệ thống và không thể hoàn tác.
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={deleteMutation.isPending || updateMutation.isPending}
                onClick={() => setBatchAction(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>

              <div className="flex items-center gap-2">
                {batchTotalEnrolled > 0 ? (
                  <button
                    type="button"
                    disabled={deleteMutation.isPending || updateMutation.isPending}
                    onClick={async () => {
                      await Promise.all(
                        selectedIds.map((id) =>
                          courseService.updateCourse(id, { status: "ARCHIVED" })
                        )
                      );
                      queryClient.invalidateQueries({ queryKey: ["courses"] });
                      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
                      toast.info(`Đã chuyển ${selectedIds.length} khóa học sang trạng thái Ẩn thành công!`);
                      setSelectedIds([]);
                      setBatchAction(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <EyeSlash size={16} weight="bold" />
                    <span>Ẩn hàng loạt</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={deleteMutation.isPending || updateMutation.isPending}
                    onClick={async () => {
                      await Promise.all(selectedIds.map((id) => courseService.deleteCourse(id)));
                      queryClient.invalidateQueries({ queryKey: ["courses"] });
                      queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
                      toast.success(`Đã xóa vĩnh viễn ${selectedIds.length} khóa học khỏi danh sách!`);
                      setSelectedIds([]);
                      setBatchAction(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-sm cursor-pointer"
                    title="Xóa vĩnh viễn"
                  >
                    Xóa vĩnh viễn
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {batchAction === "hide" && (
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 text-2xl border border-purple-200">
                <EyeSlash size={26} weight="bold" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Xác nhận ẩn {selectedIds.length} khóa học đã chọn
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Chuyển trạng thái sang Đã ẩn / Lưu trữ
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200/80 space-y-2 text-xs">
              <p className="text-purple-900 leading-relaxed">
                Các khóa học đã chọn sẽ không còn xuất hiện trên trang tìm kiếm và học viên mới không
                thể mua. Các học viên cũ đã đăng ký vẫn tiếp tục học nội dung bình thường.
              </p>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => setBatchAction(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={async () => {
                  await Promise.all(
                    selectedIds.map((id) =>
                      courseService.updateCourse(id, { status: "ARCHIVED" })
                    )
                  );
                  queryClient.invalidateQueries({ queryKey: ["courses"] });
                  queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
                  toast.info(`Đã chuyển ${selectedIds.length} khóa học sang trạng thái Ẩn thành công!`);
                  setSelectedIds([]);
                  setBatchAction(null);
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <EyeSlash size={16} weight="bold" />
                <span>Xác nhận ẩn ({selectedIds.length})</span>
              </button>
            </div>
          </div>
        )}

        {batchAction === "publish" && (
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 text-2xl border border-emerald-200">
                <CheckCircle size={26} weight="bold" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">
                  Xác nhận xuất bản {selectedIds.length} khóa học đã chọn
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Mở tuyển sinh công khai trên hệ thống EduMind
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2 text-xs">
              <p className="text-emerald-900 leading-relaxed">
                Các khóa học đã chọn sẽ chuyển sang trạng thái <strong>Đã xuất bản</strong> và hiển thị
                công khai trên ứng dụng để học viên có thể tìm kiếm và đăng ký học ngay.
              </p>
            </div>

            <div className="pt-4 border-t border-neutral-100 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() => setBatchAction(null)}
                className="px-4 py-2 rounded-xl border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={async () => {
                  await Promise.all(
                    selectedIds.map((id) =>
                      courseService.updateCourse(id, { status: "PUBLISHED" })
                    )
                  );
                  queryClient.invalidateQueries({ queryKey: ["courses"] });
                  queryClient.invalidateQueries({ queryKey: ["courses-stats"] });
                  toast.success(`Đã xuất bản ${selectedIds.length} khóa học thành công!`);
                  setSelectedIds([]);
                  setBatchAction(null);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <CheckCircle size={16} weight="bold" />
                <span>Xác nhận xuất bản ({selectedIds.length})</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function CoursesLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-14 w-48 rounded-lg bg-neutral-200" />
      <div className="h-40 rounded-xl border border-neutral-200 bg-white xl:h-20" />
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
