"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import {
  ArrowClockwise,
  CaretRight,
  ClipboardText,
  Clock,
  CurrencyCircleDollar,
  GraduationCap,
  Lock,
  LockOpen,
  WarningCircle,
} from "@phosphor-icons/react";
import { AccountStatusBadge, EmailVerificationBadge } from "../StudentBadges";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/Pagination";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { TopBarContent } from "@/context/TopBarContext";
import {
  useStudent,
  useStudentAttempts,
  useStudentEnrollments,
  useStudentOrders,
  useUpdateStudentLock,
} from "@/hooks/useStudents";
import { cn, formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/utils";
import type {
  StudentAttemptStatus,
  StudentDetail,
  StudentOrderStatus,
} from "@/types/student.types";

const buttonClass = "h-11 rounded-lg px-6 text-sm font-medium leading-[22px]";
const outlinedClass = "border-[1.5px] hover:border-primary-700 active:bg-primary-100";
const BLOCK_PAGE_SIZE = 10;

type DetailTab = "overview" | "enrollments" | "attempts" | "orders";

const DETAIL_TAB_OPTIONS: { value: DetailTab; label: string }[] = [
  { value: "overview", label: "Thông tin tài khoản" },
  { value: "enrollments", label: "Khóa học đã đăng ký" },
  { value: "attempts", label: "Lịch sử làm bài" },
  { value: "orders", label: "Lịch sử mua hàng" },
];

const ATTEMPT_STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "in_progress", label: "Đang làm" },
  { value: "submitted", label: "Đã nộp" },
  { value: "graded", label: "Đã chấm" },
  { value: "pending_grading", label: "Chờ chấm" },
];

const ORDER_STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "pending", label: "Chờ thanh toán" },
  { value: "failed", label: "Thất bại" },
  { value: "cancelled", label: "Đã hủy" },
  { value: "expired", label: "Hết hạn" },
];

const ATTEMPT_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  in_progress: { label: "Đang làm", tone: "info" },
  submitted: { label: "Đã nộp", tone: "warning" },
  graded: { label: "Đã chấm", tone: "success" },
  pending_grading: { label: "Chờ chấm", tone: "warning" },
};

const ORDER_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  paid: { label: "Đã thanh toán", tone: "success" },
  pending: { label: "Chờ thanh toán", tone: "warning" },
  failed: { label: "Thất bại", tone: "error" },
  cancelled: { label: "Đã hủy", tone: "neutral" },
  expired: { label: "Hết hạn", tone: "neutral" },
};

const ENROLLMENT_SOURCE_LABEL: Record<string, string> = {
  paid: "Mua khóa học",
  free: "Miễn phí",
  manual: "Cấp thủ công",
};

function StudentBreadcrumb({ current }: { current: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs leading-[18px] text-neutral-500">
      <Link href="/students" className="shrink-0 font-medium hover:text-primary-700">
        Học viên
      </Link>
      <CaretRight size={12} className="shrink-0 text-neutral-400" />
      <span className="max-w-md truncate">{current}</span>
    </div>
  );
}

function DetailAvatar({ name, src }: { name: string; src: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = (name.trim().charAt(0) || "?").toUpperCase();

  return (
    <span aria-hidden="true" className="relative w-20 h-20 rounded-full overflow-hidden shrink-0 bg-primary-100 text-primary-700 text-2xl font-semibold tracking-[-0.01em] flex items-center justify-center">
      {src && failedSrc !== src ? (
        <Image
          src={src}
          alt=""
          fill
          sizes="80px"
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

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-neutral-100 last:border-b-0">
      <dt className="text-xs font-medium leading-[18px] tracking-[0.02em] text-neutral-500">{label}</dt>
      <dd className="text-sm font-medium leading-[22px] text-neutral-900 text-right">{value}</dd>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon,
  cardClass,
  iconClass,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  cardClass: string;
  iconClass: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-gradient-to-br p-4 shadow-sm transition-shadow hover:shadow-md flex items-center gap-3.5",
        cardClass
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "size-11 shrink-0 rounded-2xl flex items-center justify-center shadow-sm",
          iconClass
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 space-y-0.5">
        <p className="text-xs font-medium leading-[18px] text-neutral-600 truncate">
          {label}
        </p>
        <p className="text-xl font-bold leading-7 text-neutral-950 tabular-nums truncate">
          {value}
        </p>
      </div>
    </div>
  );
}

function EmptyBlock({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500 border border-dashed border-neutral-200 rounded-xl">
      {message}
    </div>
  );
}

function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Đang tải dữ liệu...">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-12 w-full rounded-xl" />
      ))}
    </div>
  );
}

function StudentDetailSkeleton() {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <TopBarContent breadcrumb={<StudentBreadcrumb current={<Skeleton className="h-4 w-32" />} />} />
      <Card padding="lg" className="rounded-xl border-neutral-200 flex flex-col sm:flex-row sm:items-center gap-5">
        <Skeleton className="w-20 h-20 rounded-full" />
        <div className="min-w-0 flex-1 space-y-3">
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-40 rounded-xl" />
      </Card>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
      <span role="status" className="sr-only">Đang tải thông tin học viên...</span>
    </div>
  );
}

function StudentDetailProblem({
  notFound,
  onRetry,
}: {
  notFound: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center p-6">
      <TopBarContent
        breadcrumb={<StudentBreadcrumb current={notFound ? "Không tìm thấy" : "Lỗi tải dữ liệu"} />}
      />
      <div role="alert" className="max-w-md w-full text-center space-y-4 bg-white p-8 rounded-2xl shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-error-100 text-error-600 flex items-center justify-center mx-auto">
          <WarningCircle size={20} />
        </div>
        <h2 className="text-xl font-semibold text-neutral-950">
          {notFound ? "Không tìm thấy học viên" : "Không thể tải thông tin học viên"}
        </h2>
        <p className="text-xs text-neutral-500 leading-[18px] tracking-[0.01em]">
          {notFound
            ? "Không tìm thấy thông tin chi tiết của học viên này."
            : "Đã có lỗi khi tải dữ liệu. Vui lòng thử lại."}
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          {!notFound && (
            <Button
              variant="outlined"
              className={cn(buttonClass, outlinedClass)}
              leftIcon={<ArrowClockwise size={20} />}
              onClick={onRetry}
            >
              Thử lại
            </Button>
          )}
          <Link
            href="/students"
            className={cn(buttonClass, "inline-flex items-center justify-center text-white grad-nebula grad-nebula-hover shadow-brand-glow transition-transform active:scale-[0.98]")}
          >
            Về danh sách
          </Link>
        </div>
      </div>
    </div>
  );
}

function EnrollmentsTab({ studentId }: { studentId: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching, refetch } = useStudentEnrollments(studentId, {
    page,
    limit: BLOCK_PAGE_SIZE,
  });

  if (isLoading) return <TableSkeleton />;

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách khóa học đã đăng ký"
        message="Đã có lỗi khi tải tiến độ học tập. Vui lòng thử lại."
        onRetry={() => refetch()}
        retrying={isFetching}
      />
    );
  }

  const items = data?.items ?? [];
  if (items.length === 0) {
    return <EmptyBlock message="Học viên chưa đăng ký khóa học nào." />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
              <th className="py-3 pr-4">Khóa học</th>
              <th className="py-3 px-4">Nguồn</th>
              <th className="py-3 px-4">Tiến độ</th>
              <th className="py-3 px-4">Bài học</th>
              <th className="py-3 pl-4">Gần nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 text-sm text-neutral-800">
            {items.map((item) => {
              const progress = Math.max(0, Math.min(100, Math.round(item.progressPercent)));
              return (
                <tr key={item.courseId} className="align-top">
                  <td className="py-3.5 pr-4">
                    <p className="font-medium text-neutral-950">{item.courseTitle || "—"}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Đăng ký: {formatDate(item.enrolledAt)}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-neutral-600">
                    {ENROLLMENT_SOURCE_LABEL[item.source] ?? (item.source || "—")}
                  </td>
                  <td className="py-3.5 px-4 min-w-[140px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-neutral-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary-600"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium tabular-nums text-neutral-700 w-9 text-right">
                        {progress}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-neutral-700">
                    {item.completedLessons}/{item.totalLessons} bài
                  </td>
                  <td className="py-3.5 pl-4 text-xs text-neutral-600">
                    <p className="font-medium text-neutral-800">{item.lastLessonTitle || "—"}</p>
                    {item.lastWatchedAt && (
                      <p className="text-neutral-500 mt-0.5">{formatDateTime(item.lastWatchedAt)}</p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-4 pt-2">
        <p className="text-xs text-neutral-500 tabular-nums">
          Tổng {formatNumber(data?.total ?? items.length)} khóa học
        </p>
        <Pagination
          page={data?.page ?? page}
          pageCount={data?.totalPages ?? 1}
          onPageChange={setPage}
          hideOnSinglePage
        />
      </div>
    </div>
  );
}

function AttemptsTab({ studentId }: { studentId: string }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const statusParam =
    statusFilter === "all" ? undefined : (statusFilter as StudentAttemptStatus);

  const { data, isLoading, isError, isFetching, refetch } = useStudentAttempts(studentId, {
    page,
    limit: BLOCK_PAGE_SIZE,
    status: statusParam,
  });

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <div className="w-full sm:w-52">
          <SelectDropdown
            value={statusFilter}
            options={ATTEMPT_STATUS_OPTIONS}
            onChange={handleStatusChange}
            size="sm"
            fullWidth
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Không thể tải lịch sử làm bài"
          message="Đã có lỗi khi tải dữ liệu bài làm. Vui lòng thử lại."
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      ) : (data?.items ?? []).length === 0 ? (
        <EmptyBlock message="Chưa có lượt làm bài nào phù hợp." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                  <th className="py-3 pr-4">Đề kiểm tra</th>
                  <th className="py-3 px-4">Khóa / Bài học</th>
                  <th className="py-3 px-4">Lần</th>
                  <th className="py-3 px-4">Điểm</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 pl-4">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm text-neutral-800">
                {(data?.items ?? []).map((item) => {
                  const statusMeta = ATTEMPT_STATUS_META[item.status] ?? {
                    label: item.status || "—",
                    tone: "neutral" as BadgeTone,
                  };
                  return (
                    <tr key={item.attemptId} className="align-top">
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-neutral-950">{item.examTitle || "—"}</p>
                        <p className="text-xs text-neutral-500 mt-0.5 uppercase">{item.examType || "—"}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-neutral-600">
                        <p className="font-medium text-neutral-800">{item.courseTitle || "—"}</p>
                        {item.lessonTitle && <p className="text-neutral-500 mt-0.5">{item.lessonTitle}</p>}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums text-neutral-700">
                        #{item.attemptNumber}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs tabular-nums">
                        <span className="font-semibold text-neutral-900">
                          {item.score !== null ? `${item.score}/${item.maxScore}` : "—"}
                        </span>
                        {item.isPassed !== null && (
                          <span
                            className={cn(
                              "ml-2 font-medium",
                              item.isPassed ? "text-emerald-700" : "text-rose-700"
                            )}
                          >
                            {item.isPassed ? "Đạt" : "Chưa đạt"}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="py-3.5 pl-4 whitespace-nowrap text-xs text-neutral-600">
                        {formatDateTime(item.submittedAt ?? item.startedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-neutral-500 tabular-nums">
              Tổng {formatNumber(data?.total ?? 0)} lượt làm bài
            </p>
            <Pagination
              page={data?.page ?? page}
              pageCount={data?.totalPages ?? 1}
              onPageChange={setPage}
              hideOnSinglePage
            />
          </div>
        </>
      )}
    </div>
  );
}

function OrdersTab({ studentId }: { studentId: string }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const statusParam =
    statusFilter === "all" ? undefined : (statusFilter as StudentOrderStatus);

  const { data, isLoading, isError, isFetching, refetch } = useStudentOrders(studentId, {
    page,
    limit: BLOCK_PAGE_SIZE,
    status: statusParam,
  });

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <div className="w-full sm:w-52">
          <SelectDropdown
            value={statusFilter}
            options={ORDER_STATUS_OPTIONS}
            onChange={handleStatusChange}
            size="sm"
            fullWidth
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : isError ? (
        <ErrorState
          title="Không thể tải lịch sử mua hàng"
          message="Đã có lỗi khi tải danh sách đơn hàng. Vui lòng thử lại."
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      ) : (data?.items ?? []).length === 0 ? (
        <EmptyBlock message="Chưa có đơn hàng nào phù hợp." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                  <th className="py-3 pr-4">Mã đơn</th>
                  <th className="py-3 px-4">Khóa học</th>
                  <th className="py-3 px-4">Số tiền</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 pl-4">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-sm text-neutral-800">
                {(data?.items ?? []).map((item) => {
                  const statusMeta = ORDER_STATUS_META[item.status] ?? {
                    label: item.status || "—",
                    tone: "neutral" as BadgeTone,
                  };
                  return (
                    <tr key={item.orderId} className="align-top">
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-semibold text-neutral-900">
                          {item.orderCode || "—"}
                        </p>
                        {item.transactionId && (
                          <p className="font-mono text-[11px] text-neutral-500 mt-0.5">
                            {item.transactionId}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-neutral-950">{item.courseTitle || "—"}</p>
                        {item.failureReason && (
                          <p className="text-xs text-rose-700 mt-0.5">{item.failureReason}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap font-medium tabular-nums text-neutral-900">
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="py-3.5 pl-4 whitespace-nowrap text-xs text-neutral-600">
                        {formatDateTime(item.paidAt ?? item.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-xs text-neutral-500 tabular-nums">
              Tổng {formatNumber(data?.total ?? 0)} đơn hàng
            </p>
            <Pagination
              page={data?.page ?? page}
              pageCount={data?.totalPages ?? 1}
              onPageChange={setPage}
              hideOnSinglePage
            />
          </div>
        </>
      )}
    </div>
  );
}

function StudentDetailContent({ student }: { student: StudentDetail }) {
  const lockMutation = useUpdateStudentLock();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const canToggleLock = student.role === "student" && student.status !== null;
  const isLocking = student.status !== "LOCKED";

  const handleConfirm = () => {
    if (!canToggleLock) return;
    lockMutation.mutate(
      { id: student.id, locked: isLocking },
      { onSettled: () => setConfirmOpen(false) }
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <TopBarContent breadcrumb={<StudentBreadcrumb current={student.fullName || "—"} />} />

      <Card padding="lg" className="rounded-xl border-neutral-200">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <DetailAvatar name={student.fullName} src={student.avatarUrl} />
          <div className="flex-1 min-w-0 space-y-1">
            <h1 className="text-xl font-semibold text-neutral-950 truncate" title={student.fullName}>
              {student.fullName || "—"}
            </h1>
            <p className="text-sm leading-[22px] text-neutral-600 truncate" title={student.email}>
              {student.email || "—"}
            </p>
            <AccountStatusBadge status={student.status} />
          </div>
          {canToggleLock && (
            <Button
              variant={isLocking ? "destructive" : "outlined"}
              size="sm"
              className={cn("leading-[22px]", !isLocking && outlinedClass)}
              leftIcon={isLocking ? <Lock size={16} /> : <LockOpen size={16} />}
              onClick={() => setConfirmOpen(true)}
            >
              {isLocking ? "Khóa tài khoản" : "Mở khóa tài khoản"}
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Khóa học hoàn thành"
          value={formatNumber(student.completedCoursesCount)}
          icon={<GraduationCap size={22} weight="fill" />}
          cardClass="from-white to-emerald-50/80 border-emerald-200/80"
          iconClass="bg-emerald-600 text-white"
        />
        <MetricCard
          label="Tổng giờ học"
          value={`${formatNumber(student.totalStudyHours)} giờ`}
          icon={<Clock size={22} weight="fill" />}
          cardClass="from-white to-blue-50/80 border-blue-200/80"
          iconClass="bg-blue-600 text-white"
        />
        <MetricCard
          label="Tổng lượt làm bài"
          value={formatNumber(student.totalAttemptsCount)}
          icon={<ClipboardText size={22} weight="fill" />}
          cardClass="from-white to-primary-50/90 border-primary-200/80"
          iconClass="grad-nebula text-white"
        />
        <MetricCard
          label="Tổng chi tiêu"
          value={formatCurrency(student.totalSpentAmount)}
          icon={<CurrencyCircleDollar size={22} weight="fill" />}
          cardClass="from-white to-amber-50/80 border-amber-200/80"
          iconClass="bg-amber-500 text-white"
        />
      </div>

      <div
        role="tablist"
        aria-label="Chi tiết học viên"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full rounded-xl border border-neutral-200 bg-neutral-100 p-1.5"
      >
        {DETAIL_TAB_OPTIONS.map((tab) => {
          const selected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.value)}
              className={cn(
                "w-full rounded-lg px-4 py-2.5 text-sm font-semibold leading-[22px] text-center transition",
                selected
                  ? "grad-nebula text-white shadow-sm"
                  : "text-neutral-600 hover:bg-white/70 hover:text-neutral-950"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "overview" && (
        <Card title="Thông tin tài khoản" padding="lg" className="[&_h4]:text-base">
          <dl>
            <InfoRow label="Ngày đăng ký" value={formatDate(student.createdAt)} />
            <InfoRow label="Xác thực email" value={<EmailVerificationBadge verified={student.emailVerified} />} />
            <InfoRow label="Vai trò" value={student.role === "admin" ? "Quản trị viên" : student.role === "student" ? "Học viên" : "—"} />
            <InfoRow
              label="Số khóa đã đăng ký"
              value={<span className="tabular-nums">{student.enrolledCourses}</span>}
            />
          </dl>
        </Card>
      )}

      {activeTab === "enrollments" && (
        <Card title="Khóa học đã đăng ký & Tiến độ" padding="lg" className="[&_h4]:text-base">
          <EnrollmentsTab studentId={student.id} />
        </Card>
      )}

      {activeTab === "attempts" && (
        <Card title="Lịch sử làm bài" padding="lg" className="[&_h4]:text-base">
          <AttemptsTab studentId={student.id} />
        </Card>
      )}

      {activeTab === "orders" && (
        <Card title="Lịch sử mua hàng" padding="lg" className="[&_h4]:text-base">
          <OrdersTab studentId={student.id} />
        </Card>
      )}

      <ConfirmDialog
        open={canToggleLock && confirmOpen}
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
        onConfirm={handleConfirm}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}

export default function StudentDetailPage() {
  const params = useParams();
  const studentId = typeof params?.id === "string" ? params.id : undefined;
  const { data: student, isLoading, isError, error, refetch } = useStudent(studentId);

  if (isLoading) return <StudentDetailSkeleton />;

  if (isError || !student) {
    const notFound = axios.isAxiosError(error) && error.response?.status === 404;
    return <StudentDetailProblem notFound={notFound} onRetry={() => refetch()} />;
  }

  return <StudentDetailContent student={student} />;
}
