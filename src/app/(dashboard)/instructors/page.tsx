"use client";

import React, { useState, useMemo, useCallback, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Plus,
  PencilSimple,
  Trash,
  CheckCircle,
  Circle,
  CaretRight,
  PauseCircle,
  PlayCircle,
  WarningCircle,
  ArrowClockwise,
  MagnifyingGlass,
  CaretDown,
  X,
} from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/data-table/DataTable";
import { DataTableColumn } from "@/components/data-table/types";
import { TopBarContent } from "@/context/TopBarContext";
import { Instructor, InstructorListParams, InstructorStatus } from "@/types/instructor.types";
import {
  useInstructors,
  useInstructorStats,
  useDeleteInstructor,
  useUpdateInstructorStatus,
} from "@/hooks/useInstructors";
import { InstructorKPICards } from "@/components/instructor/InstructorKPICards";
import { DeleteInstructorModal } from "@/components/instructor/DeleteInstructorModal";
import { PauseInstructorModal } from "@/components/instructor/PauseInstructorModal";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDate } from "@/lib/utils";

function InstructorsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlParams: InstructorListParams = useMemo(() => {
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);
    const search = searchParams.get("search") || "";
    const status = (searchParams.get("status") as InstructorStatus | "") || "";
    const specialty = searchParams.get("specialty") || "";
    const sortBy = (searchParams.get("sortBy") as any) || "createdAt";
    const sortDir = (searchParams.get("sortDir") as "asc" | "desc") || "desc";

    return {
      page: isNaN(page) || page < 1 ? 1 : page,
      pageSize: isNaN(pageSize) || pageSize < 1 ? 10 : pageSize,
      search,
      status,
      specialty,
      sortBy,
      sortDir,
    };
  }, [searchParams]);

  const [params, setParams] = useState<InstructorListParams>(urlParams);
  const [instructorToDelete, setInstructorToDelete] = useState<Instructor | null>(null);
  const [instructorToPause, setInstructorToPause] = useState<Instructor | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchInput, setSearchInput] = useState(urlParams.search || "");

  useEffect(() => {
    setParams(urlParams);
    setSearchInput(urlParams.search || "");
  }, [urlParams]);

  const updateParams = useCallback(
    (updater: (prev: InstructorListParams) => InstructorListParams) => {
      setParams((prev) => {
        const next = updater(prev);
        const sp = new URLSearchParams();
        if (next.page && next.page > 1) sp.set("page", String(next.page));
        if (next.pageSize && next.pageSize !== 10) sp.set("pageSize", String(next.pageSize));
        if (next.search) sp.set("search", next.search);
        if (next.status && next.status !== "all") sp.set("status", next.status);
        if (next.specialty) sp.set("specialty", next.specialty);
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

  useEffect(() => {
    const handler = setTimeout(() => {
      if (searchInput !== (params.search || "")) {
        updateParams((prev) => ({ ...prev, search: searchInput, page: 1 }));
      }
    }, 350);
    return () => clearTimeout(handler);
  }, [searchInput, params.search, updateParams]);

  const { data: instructorsData, isLoading, isError, refetch } = useInstructors(params);
  const { data: statsData } = useInstructorStats();
  const deleteMutation = useDeleteInstructor();
  const updateStatusMutation = useUpdateInstructorStatus();

  const currentItems = instructorsData?.items || [];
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

  const currentStats = useMemo(() => {
    if (statsData) return statsData;
    const items = instructorsData?.items || [];
    return {
      total: instructorsData?.total || 0,
      activeCount: items.filter((i) => i.isActive).length,
      suspendedCount: items.filter((i) => !i.isActive).length,
      totalCourses: items.reduce((sum, i) => sum + i.courseCount, 0),
    };
  }, [statsData, instructorsData]);

  const handleConfirmDelete = (instructor: Instructor) => {
    deleteMutation.mutate(instructor.id, {
      onSuccess: () => {
        setInstructorToDelete(null);
      },
    });
  };

  const handleConfirmPause = (instructor: Instructor) => {
    updateStatusMutation.mutate(
      { id: instructor.id, isActive: false },
      {
        onSuccess: () => {
          setInstructorToPause(null);
        },
      }
    );
  };

  const handleActivate = (instructor: Instructor) => {
    updateStatusMutation.mutate({ id: instructor.id, isActive: true });
  };

  const columns: DataTableColumn<Instructor>[] = [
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
            aria-label="Chọn tất cả giảng viên trên trang"
          />
        </div>
      ),
      align: "center",
      headerAlign: "center",
      width: "44px",
      cell: (row) => (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={selectedIds.includes(row.id)}
            onChange={() => handleToggleSelect(row.id)}
            className="w-4 h-4 rounded accent-primary-700 cursor-pointer"
            aria-label={`Chọn giảng viên ${row.fullName}`}
          />
        </div>
      ),
    },
    {
      key: "fullName",
      header: "Giảng viên",
      width: "17%",
      align: "left",
      headerAlign: "left",
      cell: (row) => (
        <div className="flex items-center gap-3" title={`Mã định danh: ${row.id}`}>
          <span aria-hidden="true" className="hidden size-9 shrink-0 place-items-center rounded-full bg-primary-100 text-xs font-medium text-primary-800 min-[1440px]:grid">
            {row.fullName.trim().split(/\s+/).slice(-2).map(word => word.charAt(0)).join("").toUpperCase()}
          </span>
          <span className="font-medium [overflow-wrap:anywhere]">{row.fullName}</span>
        </div>
      ),
    },
    {
      key: "degree",
      header: "Chuyên môn / Học vị",
      width: "17%",
      align: "left",
      headerAlign: "left",
      cell: (row) => (
        <div className="[overflow-wrap:anywhere]">
          <p>{row.degree}</p>
          {row.workplace && <p className="text-xs leading-[18px] text-neutral-600">{row.workplace}</p>}
        </div>
      ),
    },
    {
      key: "email",
      header: "Email liên hệ",
      align: "left",
      headerAlign: "left",
      cell: (row) => (
        <span className="text-neutral-700 [overflow-wrap:anywhere]">{row.email || "—"}</span>
      ),
    },
    {
      key: "courseCount",
      header: "Khóa dạy",
      width: "84px",
      align: "right",
      headerAlign: "right",
      cell: (row) => <span className="tabular-nums">{row.courseCount}</span>,
    },
    {
      key: "createdAt",
      header: "Ngày thêm",
      width: "104px",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs leading-[18px] tabular-nums text-neutral-700">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: "isActive",
      header: "Trạng thái",
      width: "144px",
      align: "left",
      headerAlign: "left",
      cell: (row) => (
        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium leading-[18px] ${
            row.isActive ? "bg-success-100 text-success-700" : "bg-neutral-100 text-neutral-700"
          }`}
        >
          {row.isActive ? <CheckCircle size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
          {row.isActive ? "Đang cộng tác" : "Tạm ngưng"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      width: "124px",
      align: "center",
      headerAlign: "center",
      cell: (row) => {
        const canDelete = row.courseCount === 0;
        const blockedReason = `Không thể xóa khi đang phụ trách ${row.courseCount} khóa học`;

        return (
          <div className="flex items-center justify-center gap-1">
            <Link
              href={`/instructors/${row.id}/edit`}
              className="grid size-8 place-items-center rounded-lg text-neutral-600 hover:bg-primary-100 hover:text-primary-700"
              title="Xem / Sửa hồ sơ"
              aria-label={`Xem / Sửa hồ sơ ${row.fullName}`}
            >
              <PencilSimple size={16} />
            </Link>

            {row.isActive ? (
              <button
                type="button"
                onClick={() => setInstructorToPause(row)}
                className="grid size-8 place-items-center rounded-lg text-neutral-600 hover:bg-warning-100 hover:text-warning-700"
                title="Tạm dừng cộng tác"
                aria-label={`Tạm dừng cộng tác với ${row.fullName}`}
              >
                <PauseCircle size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleActivate(row)}
                className="grid size-8 place-items-center rounded-lg text-neutral-600 hover:bg-success-100 hover:text-success-700"
                title="Kích hoạt lại cộng tác"
                aria-label={`Kích hoạt lại cộng tác với ${row.fullName}`}
              >
                <PlayCircle size={16} />
              </button>
            )}

            <span
              className="group relative rounded-lg focus-visible:outline focus-visible:outline-primary-700"
              tabIndex={canDelete ? undefined : 0}
              role={canDelete ? undefined : "group"}
              aria-label={canDelete ? undefined : `Xóa hồ sơ ${row.fullName}`}
              aria-describedby={canDelete ? undefined : `delete-reason-${row.id}`}
            >
              <button
                type="button"
                disabled={!canDelete}
                onClick={() => setInstructorToDelete(row)}
                className="grid size-8 place-items-center rounded-lg text-neutral-600 enabled:hover:bg-error-100 enabled:hover:text-error-700 disabled:cursor-not-allowed disabled:text-neutral-400"
                aria-label={`Xóa hồ sơ giảng viên ${row.fullName}`}
                title={canDelete ? "Xóa hồ sơ giảng viên" : blockedReason}
              >
                <Trash size={16} />
              </button>
              {!canDelete && (
                <span
                  id={`delete-reason-${row.id}`}
                  role="tooltip"
                  className="pointer-events-none absolute right-full top-1/2 z-10 mr-2 hidden w-52 -translate-y-1/2 rounded-lg bg-neutral-900 px-3 py-2 text-left text-xs leading-[18px] text-white group-hover:block group-focus:block"
                >
                  {blockedReason}
                </span>
              )}
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <TopBarContent
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
            <span className="text-neutral-600">Giảng viên</span>
            <CaretRight size={16} className="text-neutral-500" aria-hidden="true" />
            <span aria-current="page" className="font-medium text-neutral-900">Danh sách giảng viên</span>
          </nav>
        }
      />
      <PageHeader
        title="Danh sách giảng viên"
        description="Quản lý hồ sơ giảng viên và trạng thái cộng tác."
        actions={
          <Link
            href="/instructors/new"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800 active:bg-primary-900"
          >
            <Plus size={16} />
            Thêm giảng viên
          </Link>
        }
      />

      <InstructorKPICards
        stats={currentStats}
        currentStatusFilter={params.status}
        onSelectStatusFilter={(status) => {
          updateParams((prev) => ({
            ...prev,
            status,
            page: 1,
          }));
        }}
      />

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-error-100 p-4 text-sm leading-[22px] text-error-700">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="shrink-0" />
            <span>Không thể tải danh sách giảng viên. Vui lòng thử lại.</span>
          </div>
          <Button
            variant="outlined"
            size="sm"
            onClick={() => refetch()}
            leftIcon={<ArrowClockwise size={14} />}
            className="h-10 rounded-lg border-neutral-300 bg-white text-neutral-900"
          >
            Thử lại
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-neutral-200 bg-white">
        <div className="grid grid-cols-1 items-center gap-3 border-b border-neutral-200 p-3 sm:grid-cols-2 sm:p-4 lg:flex lg:flex-wrap">
          {/* Search Box */}
          <div className="relative sm:col-span-2 lg:max-w-sm lg:flex-1">
            <MagnifyingGlass
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-600 pointer-events-none"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Tìm theo họ tên, học vị hoặc email giảng viên"
              placeholder="Tìm theo tên, học vị hoặc email"
              className="h-10 w-full rounded-lg border border-neutral-300 pl-10 pr-10 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
            {Boolean(searchInput) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  updateParams((prev) => ({ ...prev, search: "", page: 1 }));
                }}
                className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100"
                title="Xóa tìm kiếm"
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Filter: Chuyên môn / Khoa */}
          <div className="relative lg:w-56">
            <select
              aria-label="Chuyên môn"
              value={params.specialty || ""}
              onChange={(e) => {
                updateParams((prev) => ({ ...prev, specialty: e.target.value, page: 1 }));
              }}
              className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-neutral-300 bg-white pl-3 pr-8 text-sm leading-[22px] text-neutral-900 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
            >
              <option value="">Tất cả chuyên môn</option>
              <option value="cs">Khoa học Máy tính</option>
              <option value="se">Công nghệ Phần mềm</option>
              <option value="ai">Khoa học Dữ liệu & AI</option>
              <option value="is">An toàn Thông tin</option>
              <option value="architect">Senior Architect</option>
              <option value="lecturer">Senior Lecturer</option>
            </select>
            <CaretDown
              size={16}
              aria-hidden="true"
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-600"
            />
          </div>

          {/* Filter: Trạng thái (Đang cộng tác / Tạm ngưng) */}
          <div className="relative lg:w-48">
            <select
              aria-label="Trạng thái"
              value={params.status || ""}
              onChange={(e) => {
                updateParams((prev) => ({ ...prev, status: e.target.value as any, page: 1 }));
              }}
              className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-neutral-300 bg-white pl-3 pr-8 text-sm leading-[22px] text-neutral-900 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang cộng tác</option>
              <option value="suspended">Tạm ngưng</option>
            </select>
            <CaretDown
              size={16}
              aria-hidden="true"
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-600"
            />
          </div>
        </div>

        <DataTable<Instructor>
          integrated
          className="border-0"
          selectionBar={selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-200 bg-primary-50 px-4 py-2 text-sm font-medium text-primary-900">
              <span role="status" className="tabular-nums">Đã chọn {selectedIds.length} giảng viên</span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="h-10 rounded-lg px-3 text-primary-700 hover:bg-primary-100"
              >
                Bỏ chọn
              </button>
            </div>
          )}
          data={instructorsData?.items || []}
          columns={columns}
          rowKey={(row) => row.id}
          mode="server"
          searchable={false}
          searchQuery={params.search || ""}
          filterValues={{
            specialty: params.specialty || "",
            status: params.status || "",
          }}
          onResetFilters={() => {
            setSearchInput("");
            updateParams((prev) => ({
              ...prev,
              search: "",
              specialty: "",
              status: "",
              page: 1,
            }));
          }}
          isLoading={isLoading}
          skeletonRows={5}
          entityName="giảng viên"
          page={params.page || 1}
          pageSize={params.pageSize || 10}
          pageSizeOptions={[5, 10, 20, 50]}
          total={instructorsData?.total || 0}
          onPageChange={(page) => {
            updateParams((prev) => ({ ...prev, page }));
          }}
          onPageSizeChange={(pageSize) => {
            updateParams((prev) => ({ ...prev, pageSize, page: 1 }));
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
              sortBy: (sort?.key as any) || undefined,
              sortDir: sort?.direction || undefined,
            }));
          }}
          emptyState={
            Boolean((params.search || "").trim()) ||
            Boolean(params.specialty) ||
            Boolean(params.status && params.status !== "all")
              ? undefined
              : {
                  title: "Chưa có hồ sơ giảng viên nào",
                  description:
                    "Hệ thống chưa ghi nhận thông tin giảng viên nào trong cơ sở dữ liệu.",
                  action: (
                    <Link
                      href="/instructors/new"
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800 active:bg-primary-900"
                    >
                      <Plus size={16} weight="bold" />
                      <span>Thêm giảng viên đầu tiên</span>
                    </Link>
                  ),
                }
          }
        />
      </div>

      <PauseInstructorModal
        instructor={instructorToPause}
        isOpen={Boolean(instructorToPause)}
        isPending={updateStatusMutation.isPending}
        onClose={() => setInstructorToPause(null)}
        onConfirm={handleConfirmPause}
      />

      <DeleteInstructorModal
        instructor={instructorToDelete}
        isOpen={Boolean(instructorToDelete)}
        isDeleting={deleteMutation.isPending}
        onClose={() => setInstructorToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default function InstructorsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-8 w-48 rounded-xl" />
          <div className="grid grid-cols-2 gap-1 xl:grid-cols-4">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      }
    >
      <InstructorsContent />
    </Suspense>
  );
}
