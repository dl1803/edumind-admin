import { ListBadge } from "@/components/ui/Badge";
import type { StudentStatus } from "@/types/student.types";

export function AccountStatusBadge({ status }: { status: StudentStatus | null }) {
  if (!status) return <span aria-label="Chưa có dữ liệu trạng thái tài khoản">—</span>;
  if (status === "UNLOCKED") return <ListBadge>Chưa khóa</ListBadge>;
  const active = status === "ACTIVE";
  return <ListBadge tone={active ? "success" : "error"}>{active ? "Hoạt động" : "Bị khóa"}</ListBadge>;
}

export function EmailVerificationBadge({ verified }: { verified: boolean | null }) {
  if (verified == null) return <span aria-label="Chưa có dữ liệu xác thực email">—</span>;
  return <ListBadge tone={verified ? "success" : "warning"}>{verified ? "Đã xác thực" : "Chưa xác thực"}</ListBadge>;
}
