import { ArrowClockwise, CheckCircle, EyeSlash, Info, Trash, WarningCircle } from "@phosphor-icons/react";
import { ConfirmationHeading } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import type { CourseAction } from "@/hooks/useCourseBatch";

const actions = {
  hide: {
    verb: "Ẩn", icon: EyeSlash,
    description: "Khóa học sẽ ngừng nhận học viên mới. Học viên đã đăng ký vẫn có thể học tiếp.",
  },
  publish: {
    verb: "Xuất bản", icon: CheckCircle,
    description: "Khóa học đủ điều kiện sẽ hiển thị công khai và nhận đăng ký mới.",
  },
  delete: {
    verb: "Xóa", icon: Trash,
    description: "Chỉ xóa các khóa chưa có học viên đăng ký. Bạn không thể hoàn tác trên trang này.",
  },
};

interface Props {
  request: CourseAction;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

function describe({ action, targets, skipped, issues, offerHide }: CourseAction) {
  const { verb, description } = actions[action];
  const count = targets.length;
  const checking = issues.some(item => item.uncertain);
  if (issues.length) {
    const completed = count - issues.length;
    const result = completed ? `Đã ${verb.toLowerCase()} thành công ${completed} khóa học. ` : "";
    const allUncertain = issues.every(item => item.uncertain);
    const operation = verb.toLowerCase();
    return {
      title: allUncertain ? "Chưa thể xác nhận kết quả"
        : completed || checking ? `Một số khóa học chưa thể ${operation}`
        : `Không thể ${operation} khóa học`,
      description: result + (checking
        ? `Vui lòng kiểm tra kết quả trước khi ${operation} lần nữa.`
        : `Vui lòng kiểm tra ${issues.length} khóa học dưới đây.`),
      confirm: checking ? "Kiểm tra lại" : null,
    };
  }
  if (!count) {
    return {
      title: action === "delete" ? "Không thể xóa khóa học" : `Không có khóa học cần ${verb.toLowerCase()}`,
      description: offerHide ? "Bạn có thể ẩn khóa học để ngừng nhận học viên mới."
        : action === "delete" ? "Chỉ có thể xóa khi xác nhận được khóa học chưa có học viên."
        : "Các khóa học đã chọn sẽ được giữ nguyên.",
      confirm: offerHide ? "Chuyển sang ẩn" : null,
    };
  }
  return {
    title: `Xác nhận ${verb.toLowerCase()} ${count} khóa học?`,
    description: skipped.length ? `Bạn đã chọn ${count + skipped.length} khóa học. ${description}` : description,
    confirm: action === "delete" && count === 1 && !skipped.length ? "Xóa khóa học" : `${verb} ${count} khóa học`,
  };
}

function CourseActionCard({ course, message, uncertain, failed }: {
  course: CourseAction["targets"][number];
  message?: string;
  uncertain?: boolean;
  failed?: boolean;
}) {
  const { title, lessonCount, studentCount } = course;
  const details = [
    lessonCount != null && `${lessonCount.toLocaleString("vi-VN")} bài học`,
    studentCount != null && `${studentCount.toLocaleString("vi-VN")} học viên`,
  ].filter(Boolean).join(" · ");

  return (
    <li className={cn(
      "space-y-1 rounded-lg border-l-4 px-4 py-3 [overflow-wrap:anywhere]",
      !message ? "border-primary-400 bg-primary-50/70" : failed
        ? "border-error-600/70 bg-error-100/30" : "border-warning-600/70 bg-warning-100/25"
    )}>
      <p className="text-sm font-semibold leading-[22px] text-neutral-950">{title}</p>
      {message ? (
        <p className={cn("text-xs leading-[18px]", failed ? "text-error-700" : "text-warning-700")}>
          {uncertain && <span className="font-semibold">Chưa xác nhận. </span>}
          {message}
        </p>
      ) : details && (
        <p className="text-xs leading-[18px] tabular-nums text-neutral-600">{details}</p>
      )}
    </li>
  );
}

export function CourseActionDialog({ request, pending, onClose, onConfirm }: Props) {
  const { action, targets, skipped, issues } = request;
  const { title, description, confirm } = describe(request);
  const checking = issues.some(issue => issue.uncertain);
  const warning = issues.length > 0 || !targets.length;
  const danger = !warning && action === "delete";
  const notices = issues.length ? issues : skipped.map(item => ({ ...item, uncertain: false }));
  const mixed = checking && issues.some(issue => !issue.uncertain);
  const Icon = warning ? WarningCircle : actions[action].icon;

  return (
    <Modal open title={title} hideHeader onClose={onClose} closeOnOverlayClick={!pending}>
      <div className="space-y-5">
        <ConfirmationHeading title={title} description={description} icon={Icon}
          tone={warning ? "warning" : danger ? "danger" : "primary"}
          pending={pending} onClose={onClose} />

        <div key={issues.length ? "result" : action} className="max-h-[48vh] space-y-4 overflow-y-auto pb-1" tabIndex={0} aria-busy={pending}>
          {!warning && (
            <ul aria-label="Khóa học sẽ xử lý" className="space-y-2">
              {targets.map(course => <CourseActionCard key={course.id} course={course} />)}
            </ul>
          )}
          {notices.length > 0 && (
            <section className="space-y-2">
              {!issues.length && targets.length > 0 && (
                <h3 className="text-sm font-semibold text-neutral-700">Bỏ qua {skipped.length} khóa học</h3>
              )}
              <ul aria-label={issues.length ? "Khóa học cần kiểm tra" : "Khóa học bỏ qua"} className="space-y-2">
                {notices.map(({ course, message, uncertain }) => (
                  <CourseActionCard key={course.id} course={course} message={message}
                    uncertain={mixed && uncertain} failed={!!issues.length && !uncertain} />
                ))}
              </ul>
            </section>
          )}
        </div>
        {checking && (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-primary-50 p-3 text-sm leading-[22px] text-neutral-700">
            <Info size={20} className="shrink-0 text-primary-700" aria-hidden="true" />
            {pending ? "Đang kiểm tra trạng thái trên máy chủ…"
              : request.rechecked ? "Đã kiểm tra lại nhưng vẫn chưa xác nhận được kết quả. Vui lòng kiểm tra sau."
              : `Bạn có thể xem trạng thái mới nhất mà không gửi lại yêu cầu ${actions[action].verb.toLowerCase()} khóa học.`}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4">
          <button type="button" disabled={pending} onClick={onClose}
            className="min-h-10 rounded-lg border border-neutral-300 px-4 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50">
            {issues.length || !confirm ? "Đóng" : "Hủy bỏ"}
          </button>
          {confirm && (
            <button type="button" disabled={pending} onClick={onConfirm}
              className={cn("inline-flex min-h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-60",
                danger ? "bg-error-600 hover:bg-error-700" : "bg-primary-700 hover:bg-primary-800")}>
              {checking && <ArrowClockwise size={16} aria-hidden="true" />}
              {pending ? checking ? "Đang kiểm tra…" : "Đang xử lý…" : confirm}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
