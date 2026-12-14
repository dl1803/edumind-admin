"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowClockwise, CaretRight, Eye, Lock, LockOpen, WarningCircle } from "@phosphor-icons/react";
import { AccountStatusBadge, EmailVerificationBadge } from "./StudentBadges";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable } from "@/components/data-table/DataTable";
import type { DataTableColumn } from "@/components/data-table/types";
import { TopBarContent } from "@/context/TopBarContext";
import { useDebounce } from "@/hooks/useDebounce";
import { useStudents, useUpdateStudentLock } from "@/hooks/useStudents";
import { formatDate } from "@/lib/utils";
import type { Student, StudentListParams, StudentStatusFilter } from "@/types/student.types";

interface ListQuery {
  keyword: string;
  status: StudentStatusFilter | "";
  page: number;
  pageSize: number;
}

const DEFAULT_PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { label: "Hoạt động", value: "active" },
  { label: "Bị khóa", value: "locked" },
  { label: "Email chưa xác thực", value: "unverified" },
] satisfies { label: string; value: StudentStatusFilter }[];

const ACTION_BUTTON_CLASS =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:text-primary-700 hover:bg-primary-50 transition cursor-pointer";

function parseStatus(value: string | null): StudentStatusFilter | "" {
  const matched = STATUS_OPTIONS.find((option) => option.value === value);
  return matched?.value ?? "";
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function StudentsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const query: ListQuery = useMemo(
    () => ({
      keyword: searchParams.get("keyword") || "",
      status: parseStatus(searchParams.get("status")),
      page: parsePositiveInt(searchParams.get("page"), 1),
      pageSize: parsePositiveInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE),
    }),
    [searchParams]
  );

  const [searchInput, setSearchInput] = useState(query.keyword);
  const [studentToToggle, setStudentToToggle] = useState<Student | null>(null);
  const debouncedKeyword = useDebounce(searchInput.trim(), 300);
  const lastPushedKeywordRef = useRef<string | null>(null);

  const updateQuery = useCallback(
    (patch: Partial<ListQuery>) => {
      const next = { ...query, ...patch };
      const nextParams = new URLSearchParams();
      if (next.keyword) nextParams.set("keyword", next.keyword);
      if (next.status) nextParams.set("status", next.status);
      if (next.page > 1) nextParams.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) nextParams.set("pageSize", String(next.pageSize));
      const queryString = nextParams.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    },
    [pathname, query, router]
  );

  useEffect(() => {
    if (lastPushedKeywordRef.current === query.keyword) {
      lastPushedKeywordRef.current = null;
      return;
    }
    lastPushedKeywordRef.current = null;
    setSearchInput(query.keyword);
  }, [query.keyword]);

  useEffect(() => {
    if (debouncedKeyword === searchInput.trim() && debouncedKeyword !== query.keyword) {
      lastPushedKeywordRef.current = debouncedKeyword;
      updateQuery({ keyword: debouncedKeyword, page: 1 });
    }
  }, [debouncedKeyword, searchInput, query.keyword, updateQuery]);

  const listParams: StudentListParams = useMemo(
    () => ({
      page: query.page,
      limit: query.pageSize,
      keyword: query.keyword || undefined,
      status: query.status || undefined,
    }),
    [query]
  );

  const { data, isLoading, isError, refetch } = useStudents(listParams);
  const lockMutation = useUpdateStudentLock();

  const isLocking = studentToToggle?.status !== "LOCKED";
  const isFilteredView = Boolean(searchInput.trim() || query.status);

  const handleConfirmToggle = () => {
    if (studentToToggle?.role !== "student" || !studentToToggle.status) return;
    lockMutation.mutate(
      { id: studentToToggle.id, locked: isLocking },
      { onSettled: () => setStudentToToggle(null) }
    );
  };

  const columns: DataTableColumn<Student>[] = [
    {
      key: "fullName",
      header: "HỌC VIÊN",
      width: "16%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="block truncate" title={row.fullName}>
          {row.fullName || "—"}
        </span>
      ),
    },
    {
      key: "email",
      header: "EMAIL",
      width: "19%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="truncate block" title={row.email}>
          {row.email || "—"}
        </span>
      ),
    },
    {
      key: "emailVerified",
      header: "XÁC THỰC EMAIL",
      width: "14%",
      align: "center",
      cell: (row) => <EmailVerificationBadge verified={row.emailVerified} />,
    },
    {
      key: "enrolledCourses",
      header: "KHÓA ĐÃ ĐĂNG KÝ",
      width: "15%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="tabular-nums">{row.enrolledCourses}</span>
      ),
    },
    {
      key: "status",
      header: "TRẠNG THÁI",
      width: "12%",
      align: "center",
      headerAlign: "center",
      cell: (row) => <AccountStatusBadge status={row.status} />,
    },
    {
      key: "createdAt",
      header: "NGÀY ĐĂNG KÝ",
      width: "14%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="tabular-nums">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "THAO TÁC",
      width: "10%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <div
          className="inline-flex items-center justify-center gap-2 align-middle"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => router.push(`/students/${row.id}`)}
            className={ACTION_BUTTON_CLASS}
            title="Xem chi tiết"
            aria-label={`Xem chi tiết học viên ${row.fullName}`}
          >
            <Eye size={18} />
          </button>
          {row.role === "student" && row.status && (
            <button
              type="button"
              onClick={() => setStudentToToggle(row)}
              className={ACTION_BUTTON_CLASS}
              title={row.status === "LOCKED" ? "Mở khóa tài khoản" : "Khóa tài khoản"}
              aria-label={
                row.status === "LOCKED"
                  ? `Mở khóa tài khoản ${row.fullName}`
                  : `Khóa tài khoản ${row.fullName}`
              }
            >
              {row.status === "LOCKED" ? <LockOpen size={18} /> : <Lock size={18} />}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 [contain:inline-size]">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs leading-[18px]">
            <span className="text-neutral-500 font-medium">Học viên</span>
            <CaretRight size={12} className="text-neutral-400" />
            <h1 className="text-neutral-500">Danh sách học viên</h1>
          </div>
        }
      />

      {isError && (
        <div role="alert" className="p-4 bg-error-100 border border-red-200 rounded-xl flex items-center justify-between gap-4 text-sm leading-[22px] text-error-700">
          <div className="flex items-center gap-2">
            <WarningCircle size={20} className="text-error-600" />
            <span>Không thể tải danh sách học viên. Vui lòng thử lại.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 h-10 rounded-lg border border-red-300 text-error-700 hover:bg-white font-medium flex items-center gap-2 transition cursor-pointer shrink-0"
          >
            <ArrowClockwise size={20} />
            Thử lại
          </button>
        </div>
      )}

      <DataTable<Student>
        data={data?.items ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        mode="server"
        isLoading={isLoading}
        searchPlaceholder="Tìm theo tên hoặc email..."
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        filters={[{ key: "status", label: "Tất cả trạng thái", options: STATUS_OPTIONS }]}
        filterValues={{ status: query.status }}
        onFilterChange={(key, value) => {
          if (key === "status") updateQuery({ status: parseStatus(value), page: 1 });
        }}
        onResetFilters={() => {
          lastPushedKeywordRef.current = "";
          setSearchInput("");
          updateQuery({ keyword: "", status: "", page: 1 });
        }}
        page={query.page}
        pageSize={query.pageSize}
        total={data?.total ?? 0}
        onPageChange={(page) => updateQuery({ page })}
        onPageSizeChange={(pageSize) => updateQuery({ pageSize, page: 1 })}
        entityName="học viên"
        onRowClick={(row) => router.push(`/students/${row.id}`)}
        emptyState={
          isFilteredView
            ? undefined
            : {
                title: "Chưa có học viên",
                description: "Chưa có học viên nào đăng ký tài khoản.",
              }
        }
      />

      <ConfirmDialog
        open={studentToToggle !== null}
        cancelLabel="Hủy"
        title={isLocking ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}
        description={
          isLocking
            ? "Học viên sẽ không đăng nhập được vào hệ thống."
            : "Sau khi mở khóa, học viên cần có email đã xác thực để đăng nhập."
        }
        confirmLabel={isLocking ? "Khóa tài khoản" : "Mở khóa"}
        destructive={isLocking}
        loading={lockMutation.isPending}
        onConfirm={handleConfirmToggle}
        onClose={() => setStudentToToggle(null)}
      />
    </div>
  );
}

function StudentsLoadingSkeleton() {
  return <div className="h-96 bg-white rounded-xl border border-purple-100 animate-pulse" />;
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<StudentsLoadingSkeleton />}>
      <StudentsContent />
    </Suspense>
  );
}
