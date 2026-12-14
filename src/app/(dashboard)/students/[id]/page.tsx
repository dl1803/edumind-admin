"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { ArrowClockwise, CaretRight, Lock, LockOpen, WarningCircle } from "@phosphor-icons/react";
import { AccountStatusBadge, EmailVerificationBadge } from "../StudentBadges";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { TopBarContent } from "@/context/TopBarContext";
import { useStudent, useUpdateStudentLock } from "@/hooks/useStudents";
import { cn, formatDate } from "@/lib/utils";
import type { Student } from "@/types/student.types";

const buttonClass = "h-11 rounded-lg px-6 text-sm font-medium leading-[22px]";
const outlinedClass = "border-[1.5px] hover:border-primary-700 active:bg-primary-100";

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

function EmptyBlock({ message }: { message: string }) {
  return (
    <div className="py-10 text-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500 border border-dashed border-neutral-200 rounded-xl">
      {message}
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
      <Skeleton className="h-48 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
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
            className={cn(buttonClass, "inline-flex items-center justify-center text-white grad-nebula grad-nebula-hover shadow-nebula transition-transform active:scale-[0.98]")}
          >
            Về danh sách
          </Link>
        </div>
      </div>
    </div>
  );
}

function StudentDetailContent({ student }: { student: Student }) {
  const lockMutation = useUpdateStudentLock();
  const [confirmOpen, setConfirmOpen] = useState(false);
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

      <Card title="Khóa học đã đăng ký" padding="lg" className="[&_h4]:text-base">
        <EmptyBlock message="Chưa có dữ liệu chi tiết khóa học" />
      </Card>

      <Card title="Tiến độ học tập" padding="lg" className="[&_h4]:text-base">
        <EmptyBlock message="Chưa có dữ liệu tiến độ" />
      </Card>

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
