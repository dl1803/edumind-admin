"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowClockwise, Eye, Lock, LockOpen, WarningCircle } from "@phosphor-icons/react";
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
];

const ACTION_BUTTON_CLASS =
  "p-1.5 rounded-lg text-neutral-400 hover:text-purple-700 hover:bg-purple-50 transition cursor-pointer";

function parseStatus(value: string | null): StudentStatusFilter | "" {
  const matched = STATUS_OPTIONS.find((option) => option.value === value);
  return matched ? (matched.value as StudentStatusFilter) : "";
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function StudentAvatar({ name, src }: { name: string; src: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = (name.trim().charAt(0) || "?").toUpperCase();

  return (
    <span className="relative w-8 h-8 rounded-full overflow-hidden shrink-0 bg-purple-100 text-purple-700 text-xs font-bold flex items-center justify-center">
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="32px"
          className="object-cover"
          unoptimized
          onError={() => setFailedSrc(src)}
        />
      ) : (
        initial
      )}
    </span>
  );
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

  const isLocking = studentToToggle?.status === "ACTIVE";
  const isFilteredView = Boolean(searchInput.trim() || query.status);

  const handleConfirmToggle = () => {
    if (!studentToToggle) return;
    lockMutation.mutate(
      { id: studentToToggle.id, locked: studentToToggle.status === "ACTIVE" },
      { onSettled: () => setStudentToToggle(null) }
    );
  };

  const columns: DataTableColumn<Student>[] = [
    {
      key: "fullName",
      header: "HỌC VIÊN",
      width: "22%",
      align: "left",
      headerAlign: "center",
      cell: (row) => (
        <div className="flex items-center gap-3 min-w-0">
          <StudentAvatar name={row.fullName} src={row.avatarUrl} />
          <span className="font-bold text-neutral-900 truncate" title={row.fullName}>
            {row.fullName || "—"}
          </span>
        </div>
      ),
    },
    {
      key: "email",
      header: "EMAIL",
      width: "22%",
      align: "left",
      headerAlign: "center",
      cell: (row) => (
        <span className="text-neutral-800 truncate block" title={row.email}>
          {row.email || "—"}
        </span>
      ),
    },
    {
      key: "enrolledCourses",
      header: "KHÓA ĐÃ ĐĂNG KÝ",
      width: "16%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="font-mono tabular-nums text-neutral-700">{row.enrolledCourses}</span>
      ),
    },
    {
      key: "status",
      header: "TRẠNG THÁI",
      width: "14%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span
          className={`text-xs font-semibold whitespace-nowrap ${
            row.status === "ACTIVE" ? "text-emerald-700" : "text-rose-700"
          }`}
        >
          {row.status === "ACTIVE" ? "Hoạt động" : "Bị khóa"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "NGÀY ĐĂNG KÝ",
      width: "14%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <span className="font-mono text-neutral-500 tabular-nums">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: "THAO TÁC",
      width: "12%",
      align: "center",
      headerAlign: "center",
      cell: (row) => (
        <div
          className="inline-flex items-center justify-center gap-1.5"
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
          {row.role === "student" && (
            <button
              type="button"
              onClick={() => setStudentToToggle(row)}
              className={ACTION_BUTTON_CLASS}
              title={row.status === "ACTIVE" ? "Khóa tài khoản" : "Mở khóa tài khoản"}
              aria-label={
                row.status === "ACTIVE"
                  ? `Khóa tài khoản ${row.fullName}`
                  : `Mở khóa tài khoản ${row.fullName}`
              }
            >
              {row.status === "ACTIVE" ? <Lock size={18} /> : <LockOpen size={18} />}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs">
            <span className="text-neutral-500 font-medium">Học viên</span>
            <span className="text-neutral-300">/</span>
            <h1 className="text-sm font-bold text-neutral-900">Danh sách học viên</h1>
          </div>
        }
      />

      {isError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between text-xs text-red-800">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-red-600" />
            <span>Không thể tải danh sách học viên. Vui lòng thử lại.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-100/70 font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shrink-0"
          >
            <ArrowClockwise size={14} />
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
        title={isLocking ? "Khóa tài khoản?" : "Mở khóa tài khoản?"}
        description={
          isLocking
            ? "Học viên sẽ không đăng nhập được vào hệ thống."
            : "Học viên sẽ đăng nhập lại được bình thường."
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
