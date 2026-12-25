"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowsClockwise,
  BookOpen,
  FileVideo,
  HardDrives,
  ListChecks,
  VideoCamera,
  CheckCircle,
  CloudArrowUp,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TopBarContent } from "@/context/TopBarContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { UploadDropzone } from "@/components/video/UploadDropzone";
import { UploadProgressPanel } from "@/components/video/UploadProgressPanel";
import { useLessonOptions } from "@/hooks/useLessonOptions";
import { useVideoUpload } from "@/hooks/useVideoUpload";
import { loadPendingUpload } from "@/lib/uploadResumeStorage";
import { validateVideoFile } from "@/lib/uploadConstraints";
import { cn, formatFileSize } from "@/lib/utils";
import { VideoUploadFormValues, videoUploadSchema } from "@/lib/validations/videoUpload.schema";
import { PendingUpload } from "@/types/video.types";

export default function UploadVideoPage() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [confirmResume, setConfirmResume] = useState(false);
  const [courseTouched, setCourseTouched] = useState(false);
  const [lessonTouched, setLessonTouched] = useState(false);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const upload = useVideoUpload();

  const {
    watch,
    setValue,
    trigger,
    clearErrors,
    reset: resetForm,
    formState: { errors, isValid },
  } = useForm<VideoUploadFormValues>({
    resolver: zodResolver(videoUploadSchema),
    mode: "onChange",
    defaultValues: { courseId: "", lessonId: "" },
  });

  const courseId = watch("courseId");
  const lessonId = watch("lessonId");
  const { courseOptions, lessonOptions, isLoadingCourses, isLoadingLessons } = useLessonOptions(courseId);

  useEffect(() => {
    const stored = loadPendingUpload();
    setPending(stored);
    if (stored) {
      setValue("courseId", stored.courseId, { shouldValidate: true });
      setValue("lessonId", stored.lessonId, { shouldValidate: true });
    }
  }, [setValue]);

  useEffect(() => {
    setPending(loadPendingUpload());
  }, [upload.status]);

  const isActive = upload.status === "UPLOADING" || upload.status === "PAUSED" || upload.status === "FAILED";
  const isCompleted = upload.status === "COMPLETED";
  const formLocked = isActive || isCompleted || upload.isStarting;

  const pendingForForm = upload.status === "IDLE" ? pending : null;
  const pendingMatches =
    pendingForForm !== null &&
    file !== null &&
    pendingForForm.fileName === file.name &&
    pendingForForm.fileSize === file.size &&
    pendingForForm.courseId === courseId &&
    pendingForForm.lessonId === lessonId;
  const pendingMismatch = pendingForForm !== null && file !== null && !pendingMatches;

  const dropzoneError = fileError ?? (upload.errorKind === "FILE" ? upload.errorMessage : null);
  const shouldShowCourseError = (courseTouched || hasAttemptedSubmit) && Boolean(errors.courseId);
  const shouldShowLessonError = (lessonTouched || hasAttemptedSubmit) && Boolean(errors.lessonId);

  const isSubmitDisabled =
    formLocked ||
    upload.isStarting ||
    Boolean(dropzoneError) ||
    !file ||
    pendingMismatch ||
    !courseId ||
    !lessonId;

  const handleFileSelect = (selected: File | null) => {
    if (upload.errorKind) upload.reset();
    if (!selected) {
      setFile(null);
      setFileError(null);
      return;
    }
    const result = validateVideoFile(selected);
    setFile(result.valid ? selected : null);
    setFileError(result.message);
  };

  const handleCourseChange = (value: string) => {
    setValue("courseId", value, { shouldValidate: true });
    setCourseTouched(true);
    setValue("lessonId", "", { shouldValidate: false });
    clearErrors("lessonId");
    setLessonTouched(false);
  };

  const handleLessonChange = (value: string) => {
    setValue("lessonId", value, { shouldValidate: true });
    setLessonTouched(true);
  };

  const handleStart = async () => {
    if (formLocked || upload.isStarting) return;
    setHasAttemptedSubmit(true);
    const valid = await trigger();
    if (!file) {
      setFileError("Vui lòng chọn file video để tải lên");
      return;
    }
    if (!valid || dropzoneError || pendingMismatch) {
      return;
    }
    if (pendingMatches) {
      setConfirmResume(true);
      return;
    }
    void upload.start(file, courseId, lessonId);
  };

  const handleRetry = () => {
    if (upload.status === "FAILED") {
      upload.resume();
    } else if (file) {
      void handleStart();
    }
  };

  const handleDiscardPending = async () => {
    await upload.cancel();
    setPending(loadPendingUpload());
  };

  const handleUploadAnother = () => {
    upload.reset();
    setFile(null);
    setFileError(null);
    setCourseTouched(false);
    setLessonTouched(false);
    setHasAttemptedSubmit(false);
    resetForm({ courseId: "", lessonId: "" });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TopBarContent
        breadcrumb={
          <div className="flex min-w-0 items-center gap-2 text-sm [&>a]:shrink-0">
            <Link href="/videos" className="hidden text-neutral-600 hover:text-primary-700 sm:inline">
              Video &amp; Xử lý AI
            </Link>
            <span className="hidden sm:inline">/</span>
            <Link href="/videos" className="text-neutral-600 hover:text-primary-700 font-medium transition">
              Kho video bài học
            </Link>
            <span className="text-neutral-300">/</span>
            <span className="truncate font-medium text-neutral-900">Tải lên video</span>
          </div>
        }
      />

      <PageHeader
        title="Tải video bài học"
        description="Chọn bài học và tệp video. Bạn có thể tiếp tục tải nếu kết nối bị gián đoạn."
        actions={
          <Link href="/videos" className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium hover:bg-neutral-50">
            <ArrowLeft size={16} /> Về kho video
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-6">
        <section className="min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-[22px] [overflow-wrap:anywhere] sm:p-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <BookOpen size={20} weight="duotone" className="text-primary-700" aria-hidden="true" />
              Chọn bài học
            </h2>
            <p className="ml-7 mt-1 text-neutral-600">Mỗi bài học chỉ gắn với một video.</p>
          </div>

          {pendingForForm && !file && (
            <div role="status" className="space-y-2 rounded-lg border border-primary-200 bg-primary-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-primary-900 flex items-center gap-1.5">
                  <Sparkle size={14} weight="fill" className="text-primary-600" />
                  Có phiên tải dở dang
                </p>
                <button
                  type="button"
                  onClick={handleDiscardPending}
                  className="text-xs text-primary-700 hover:text-primary-900 font-semibold underline cursor-pointer shrink-0"
                >
                  Bỏ phiên dở dang
                </button>
              </div>
              <p className="text-sm text-neutral-700">
                Chọn lại tệp <strong>{pendingForForm.fileName}</strong> ({formatFileSize(pendingForForm.fileSize)}) và đúng bài học để tiếp tục tải.
              </p>
            </div>
          )}

          {pendingMismatch && (
            <div role="alert" className="space-y-2 rounded-lg border border-amber-200 bg-warning-100 p-4 text-amber-900">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                <div className="flex items-center gap-1.5">
                  <WarningCircle size={15} weight="fill" className="shrink-0 text-amber-600" />
                  <span>Tệp hoặc bài học không khớp với phiên tải trước</span>
                </div>
                <button
                  type="button"
                  onClick={handleDiscardPending}
                  className="text-xs text-amber-900 font-bold underline cursor-pointer shrink-0"
                >
                  Bỏ phiên dở dang
                </button>
              </div>
              <p className="text-sm">
                Chọn đúng tệp “{pendingForForm?.fileName}” và bài học đã lưu, hoặc bỏ phiên dở dang để bắt đầu lại.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 [&>div]:min-w-0">
            <div>
              <label className="font-semibold text-neutral-700 block mb-1">
                Khóa học <span className="text-red-500">*</span>
              </label>
              <SelectDropdown
                title="Khóa học"
                className="!h-10 !rounded-lg !bg-white !text-sm [&_span]:!text-neutral-700"
                dropdownClassName="[&_[role=option]]:text-sm [&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:[overflow-wrap:anywhere]"
                value={courseId}
                options={courseOptions}
                onChange={handleCourseChange}
                placeholder={isLoadingCourses ? "Đang tải khóa học..." : "Chọn khóa học"}
                disabled={formLocked || isLoadingCourses}
                error={shouldShowCourseError}
                fullWidth
              />
              {shouldShowCourseError && (
                <div role="alert" className="flex items-center gap-1.5 mt-1.5 text-xs text-red-600 font-medium">
                  <WarningCircle size={14} weight="fill" className="shrink-0 text-red-500" />
                  <span>{errors.courseId?.message}</span>
                </div>
              )}
            </div>

            <div>
              <label className="font-semibold text-neutral-700 block mb-1">
                Bài học <span className="text-error-600">*</span>
              </label>
              <SelectDropdown
                title="Bài học"
                className="!h-10 !rounded-lg !bg-white !text-sm [&_span]:!text-neutral-700"
                dropdownClassName="[&_[role=option]]:text-sm [&_[role=option]>span]:whitespace-normal [&_[role=option]>span]:[overflow-wrap:anywhere]"
                value={lessonId}
                options={lessonOptions}
                onChange={handleLessonChange}
                placeholder={
                  isLoadingLessons
                    ? "Đang tải bài học..."
                    : !courseId
                    ? "Chọn khóa học trước"
                    : "Chọn bài học"
                }
                disabled={formLocked || !courseId || isLoadingLessons}
                error={shouldShowLessonError}
                fullWidth
              />
              {shouldShowLessonError && (
                <div role="alert" className="flex items-center gap-1.5 mt-1.5 text-xs text-red-600 font-medium">
                  <WarningCircle size={14} weight="fill" className="shrink-0 text-red-500" />
                  <span>{errors.lessonId?.message}</span>
                </div>
              )}
            </div>
          </div>

          <h2 className="flex items-center gap-2 border-t border-neutral-200 pt-6 text-base font-semibold">
            <FileVideo size={20} weight="duotone" className="text-info-600" aria-hidden="true" />
            Tệp video
          </h2>
          {!isActive && !isCompleted && (
            <UploadDropzone
              file={file}
              error={dropzoneError}
              disabled={formLocked}
              onFileSelect={handleFileSelect}
            />
          )}

          {isActive && file && (
            <UploadProgressPanel
              status={upload.status}
              progress={upload.progress}
              fileName={file.name}
              errorMessage={upload.errorMessage}
              onPause={upload.pause}
              onResume={upload.resume}
              onRetry={handleRetry}
              onCancel={upload.cancel}
            />
          )}

          {isCompleted && (
            <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle size={20} weight="fill" className="text-emerald-600 shrink-0" />
                <span className="font-bold text-sm">Tải lên video hoàn tất!</span>
              </div>
              <p className="text-xs text-neutral-600">
                Video đã được lưu trên hệ thống và bắt đầu xử lý tự động. Bạn có thể theo dõi tiến trình ngay bây giờ.
              </p>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleUploadAnother}
                  className="px-4 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 font-medium hover:bg-neutral-50 transition text-sm cursor-pointer"
                >
                  Tải video khác
                </button>
                <Link
                  href="/videos"
                  className="px-4 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 font-semibold hover:bg-primary-50 hover:text-primary-700 transition text-sm"
                >
                  Về kho video bài học
                </Link>
                <Link
                  href={upload.videoId ? `/videos/pipeline?videoId=${encodeURIComponent(upload.videoId)}` : "/videos"}
                  className="inline-flex min-h-10 items-center rounded-lg bg-primary-700 px-4 font-medium text-white hover:bg-primary-800"
                >
                  Theo dõi tiến trình
                </Link>
              </div>
            </div>
          )}


          {upload.errorKind === "GENERAL" && upload.status === "IDLE" && upload.errorMessage && (
            <div role="alert" className="flex items-center gap-1.5 text-xs font-medium text-red-600">
              <WarningCircle size={14} weight="fill" className="shrink-0 text-red-500" />
              <span>{upload.errorMessage}</span>
            </div>
          )}

          {!isCompleted && (
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-neutral-200 pt-4">
              <Link
                href="/videos"
                className="inline-flex h-10 items-center rounded-lg border border-neutral-300 px-4 font-medium text-neutral-700 hover:bg-neutral-50"
              >
                {isActive || upload.isStarting ? "Về kho video" : "Hủy"}
              </Link>
              <button
                type="button"
                onClick={handleStart}
                disabled={isSubmitDisabled}
                className={cn(
                  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 font-medium",
                  isSubmitDisabled
                    ? "cursor-not-allowed bg-neutral-100 text-neutral-600"
                    : "bg-primary-700 text-white hover:bg-primary-800"
                )}
              >
                <CloudArrowUp size={18} weight="bold" />
                <span>{pendingMatches ? "Tiếp tục tải lên" : "Bắt đầu tải lên"}</span>
              </button>
            </div>
          )}
        </section>
        <aside className="flex flex-col rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-[22px] sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ListChecks size={20} weight="duotone" className="text-success-700" aria-hidden="true" />
            Quy tắc tải lên
          </h2>
          <dl className="grid flex-1 divide-y divide-neutral-200 [&>div]:flex [&>div]:flex-col [&>div]:justify-center [&>div]:py-4 [&_dd]:ml-7 [&_dd]:mt-1 [&_dd]:text-neutral-600 [&_dt]:flex [&_dt]:items-center [&_dt]:gap-2 [&_dt]:font-medium [&_svg]:text-primary-700">
            <div>
              <dt><VideoCamera size={20} />Định dạng hỗ trợ</dt>
              <dd>MP4, MOV, AVI, MKV, WEBM</dd>
            </div>
            <div>
              <dt><HardDrives size={20} />Dung lượng tối đa</dt>
              <dd>5 GB mỗi video</dd>
            </div>
            <div>
              <dt><ArrowsClockwise size={20} />Tiếp tục phiên tải</dt>
              <dd>Nếu bị gián đoạn, hãy mở lại trang này trên cùng trình duyệt, chọn đúng bài học và tệp ban đầu.</dd>
            </div>
          </dl>
          {!isCompleted && (
            <div className="flex gap-2 border-t border-neutral-200 pt-5 text-primary-800">
              <Sparkle size={20} className="shrink-0" aria-hidden="true" />
              <p>Sau khi tải lên, hệ thống tự động xử lý video, tạo phụ đề và đồng bộ với Trợ giảng AI.</p>
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={confirmResume}
        onClose={() => setConfirmResume(false)}
        title="Kiểm tra phiên tải trước"
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="outlined" size="sm" onClick={() => setConfirmResume(false)}>Quay lại</Button>
            <Button size="sm" onClick={() => {
              setConfirmResume(false);
              if (file && pendingMatches) void upload.start(file, courseId, lessonId);
            }}>Kiểm tra và tải lên</Button>
          </div>
        }
      >
        <p className="break-words text-sm leading-[22px] text-neutral-700">
          Hãy xác nhận <strong>{file?.name}</strong> là tệp đã chọn trước đó.
          Hệ thống sẽ kiểm tra các phần đã tải với máy chủ. Nếu phiên cũ không còn phù hợp,
          tệp sẽ được tải lại từ đầu.
        </p>
      </Modal>

      <Modal
        open={upload.errorKind === "CONFLICT"}
        onClose={upload.reset}
        title="Không thể tải lên"
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="outlined" size="sm" onClick={handleDiscardPending}>
              Hủy phiên tải dở dang
            </Button>
            <Button size="sm" onClick={upload.reset}>
              Đã hiểu
            </Button>
          </div>
        }
      >
        <p className="text-sm text-neutral-700">{upload.errorMessage}</p>
      </Modal>
    </div>
  );
}
