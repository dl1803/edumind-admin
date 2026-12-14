import { Badge } from "@/components/ui/Badge";
import type { StudentStatus } from "@/types/student.types";

export function AccountStatusBadge({ status }: { status: StudentStatus | null }) {
  if (!status) return <span aria-label="Chưa có dữ liệu trạng thái tài khoản">—</span>;
  if (status === "UNLOCKED") return <Badge tone="neutral" className="leading-[22px]">Chưa khóa</Badge>;
  const active = status === "ACTIVE";
  return (
    <Badge tone={active ? "success" : "error"} className="leading-[22px]">
      {active ? "Hoạt động" : "Bị khóa"}
    </Badge>
  );
}

export function EmailVerificationBadge({ verified }: { verified: boolean | null }) {
  if (verified == null) return <span aria-label="Chưa có dữ liệu xác thực email">—</span>;
  return (
    <Badge tone={verified ? "success" : "warning"} className="leading-[22px]">
      {verified ? "Đã xác thực" : "Chưa xác thực"}
    </Badge>
  );
}
