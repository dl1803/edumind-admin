import { CheckCircle, EnvelopeSimple, Lock, LockOpen, WarningCircle } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/Badge";
import type { StudentStatus } from "@/types/student.types";

const badge = "inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium leading-[18px]";

export function AccountStatusBadge({ status }: { status: StudentStatus | null }) {
  if (!status) return <span aria-label="Chưa có dữ liệu trạng thái tài khoản">—</span>;
  if (status === "UNLOCKED") return <Badge tone="neutral" className={`${badge} bg-neutral-100`}><LockOpen size={16} aria-hidden="true" />Chưa khóa</Badge>;
  const active = status === "ACTIVE";
  return (
    <Badge tone={active ? "success" : "error"} className={`${badge} ${active ? "bg-success-100 text-success-700" : "bg-error-100 text-error-700"}`}>
      {active ? <CheckCircle size={16} aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
      {active ? "Hoạt động" : "Bị khóa"}
    </Badge>
  );
}

export function EmailVerificationBadge({ verified }: { verified: boolean | null }) {
  if (verified == null) return <span aria-label="Chưa có dữ liệu xác thực email">—</span>;
  return (
    <Badge tone={verified ? "success" : "warning"} className={`${badge} ${verified ? "bg-success-100 text-success-700" : "bg-warning-100 text-amber-800"}`}>
      {verified ? <EnvelopeSimple size={16} aria-hidden="true" /> : <WarningCircle size={16} aria-hidden="true" />}
      {verified ? "Đã xác thực" : "Chưa xác thực"}
    </Badge>
  );
}
