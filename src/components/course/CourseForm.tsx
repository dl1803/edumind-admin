"use client";

import React, { useState, useRef, forwardRef, useImperativeHandle, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { courseFormSchema, CourseFormSchemaType, coverError, publicationIssue } from "@/lib/validations/course.schema";
import { CourseFormValues } from "@/types/course.types";
import { useCourseCategories, useCourseInstructors } from "@/hooks/useCourses";
import { toast } from "@/hooks/useToast";
import { Skeleton } from "@/components/ui/Skeleton";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import {
  UploadSimple,
  ArrowsClockwise,
  Trash,
  PlusCircle,
  Check,
  Warning,
  WarningCircle,
  Info,
  Plus,
  TreeStructure,
  CircleNotch,
} from "@phosphor-icons/react";
import { SelectDropdown } from "@/components/ui/SelectDropdown";

const labelClass = "mb-2 block text-[13px] font-medium leading-5 text-neutral-700";
const hintClass = "mt-1 text-xs leading-[18px] text-neutral-600";
const errorClass = "mt-1 text-xs leading-[18px] text-error-700";
const inputClass = "h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-600";
const selectClass = "h-10 !rounded-lg !bg-white !px-3 !py-2 !text-sm !font-normal !leading-[22px] focus:!border-primary-700 focus:!ring-primary-300 [&_.text-neutral-400]:text-neutral-600";
const menuClass = "!max-h-[min(15rem,40dvh)] !rounded-[10px] !border-neutral-200 !p-1 !shadow-[0_4px_12px_rgba(0,0,0,0.10)] [&_[role=option]]:text-sm [&_[role=option]]:font-normal [&_[role=option]_span]:whitespace-normal [&_[role=option]_span]:[overflow-wrap:anywhere]";
const tabClass = "flex min-h-12 min-w-0 w-full items-center justify-center gap-2 border-b-2 border-transparent px-1 py-2 text-center text-sm font-medium text-neutral-600 hover:text-primary-700 focus-visible:outline-primary-700 aria-pressed:border-primary-700 aria-pressed:text-primary-700 sm:px-4";

const RichTextEditor = dynamic(
  () => import("@/components/editor/RichTextEditor").then((m) => m.RichTextEditor),
  { ssr: false, loading: () => <Skeleton className="h-40 w-full" /> }
);

const SyllabusEditor = dynamic(
  () => import("./SyllabusEditor").then((m) => m.SyllabusEditor),
  { ssr: false, loading: () => <Skeleton className="h-40 w-full" /> }
);

export interface CourseFormRef {
  requestCancel: () => boolean;
}

interface CourseFormProps {
  initialValues?: Partial<CourseFormValues>;
  onSubmit: (values: CourseFormValues) => void;
  isSubmitting?: boolean;
  saveError?: string;
  savedDraftId?: string;
  isEditMode?: boolean;
}

export const CourseForm = forwardRef<CourseFormRef, CourseFormProps>(function CourseForm(
  { initialValues, onSubmit, isSubmitting = false, isEditMode = false, saveError, savedDraftId },
  ref
) {
  const router = useRouter();
  const formElement = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<"info" | "syllabus">("info");
  const [showCancelModal, setShowCancelModal] = useState(false);
  const notice = useRef<HTMLDivElement>(null);
  const [imageError, setImageError] = useState<string>();
  const [isDragging, setIsDragging] = useState(false);
  const [previewThumbnail, setPreviewThumbnail] = useState<string>(
    initialValues?.thumbnailUrl || ""
  );
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(
    initialValues?.thumbnailFile || null
  );

  const { data: categories = [] } = useCourseCategories();
  const { data: instructors = [] } = useCourseInstructors();

  const isLoadedRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors, isDirty, submitCount },
  } = useForm<CourseFormSchemaType>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: {
      title: initialValues?.title || "",
      shortDescription: initialValues?.shortDescription || "",
      description: initialValues?.description || "",
      categoryId: initialValues?.categoryId || "",
      instructorId: initialValues?.instructorId || "",
      priceVnd: initialValues?.priceVnd ?? 0,
      thumbnailUrl: initialValues?.thumbnailUrl || "",
      status: initialValues?.status || "DRAFT",
      chapters: initialValues?.chapters || [],
    },
  });

  useEffect(() => {
    if (initialValues && isLoadedRef.current !== ((initialValues as any).id || "init")) {
      isLoadedRef.current = (initialValues as any).id || "init";
      reset({
        title: initialValues.title || "",
        shortDescription: initialValues.shortDescription || "",
        description: initialValues.description || "",
        categoryId: initialValues.categoryId || "",
        instructorId: initialValues.instructorId || "",
        priceVnd: initialValues.priceVnd ?? 0,
        thumbnailUrl: initialValues.thumbnailUrl || "",
        status: initialValues.status || "DRAFT",
        chapters: initialValues.chapters || [],
      });
      if (initialValues.thumbnailUrl) {
        setPreviewThumbnail(initialValues.thumbnailUrl);
      }
    }
  }, [initialValues, reset]);

  // Tự động đối soát categoryId và instructorId theo tên khi backend Staging trả về dạng phẳng category_name / instructor_name
  useEffect(() => {
    if (categories.length > 0 && !getValues("categoryId") && initialValues?.categoryName) {
      const match = categories.find(
        (c) => c.name.toLowerCase() === initialValues.categoryName?.toLowerCase()
      );
      if (match) {
        setValue("categoryId", match.id, { shouldValidate: true, shouldDirty: false });
      }
    }
  }, [categories, initialValues?.categoryName, getValues, setValue]);

  useEffect(() => {
    if (instructors.length > 0 && !getValues("instructorId") && initialValues?.instructorName) {
      const match = instructors.find(
        (i) => i.name.toLowerCase() === initialValues.instructorName?.toLowerCase()
      );
      if (match) {
        setValue("instructorId", match.id, { shouldValidate: true, shouldDirty: false });
      }
    }
  }, [instructors, initialValues?.instructorName, getValues, setValue]);

  const chapters = watch("chapters");
  const currentStatus = watch("status");
  const blocked = currentStatus === "PUBLISHED" ? publicationIssue(chapters) : undefined;
  const unknownVideo = currentStatus === "PUBLISHED" && chapters.some(ch => ch.lessons.some(l => !l.pipelineStatus));

  useEffect(() => {
    if (formElement.current) formElement.current.inert = isSubmitting;
    if (!isSubmitting && saveError) notice.current?.focus();
  }, [saveError, isSubmitting]);

  useEffect(() => {
    if (!previewThumbnail.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(previewThumbnail);
  }, [previewThumbnail]);

  const isFormModified = () => {
    const vals = getValues();
    const hasFieldChanges =
      (vals.title?.trim() !== (initialValues?.title || "").trim()) ||
      (vals.shortDescription?.trim() !== (initialValues?.shortDescription || "").trim()) ||
      (vals.description?.trim() !== (initialValues?.description || "").trim()) ||
      (vals.categoryId !== (initialValues?.categoryId || "")) ||
      (vals.instructorId !== (initialValues?.instructorId || "")) ||
      (Number(vals.priceVnd) !== (initialValues?.priceVnd ?? 0)) ||
      (vals.status !== (initialValues?.status || "DRAFT"));

    return (
      isDirty ||
      hasFieldChanges ||
      previewThumbnail !== (initialValues?.thumbnailUrl || "") ||
      JSON.stringify(vals.chapters || []) !== JSON.stringify(initialValues?.chapters || [])
    );
  };

  const handleCancelClick = () => {
    if (isSubmitting) return false;
    if (isFormModified()) {
      setShowCancelModal(true);
      return false;
    }
    router.push("/courses");
    return true;
  };

  useImperativeHandle(ref, () => ({
    requestCancel: handleCancelClick,
  }));

  const chooseCover = (file?: File) => {
    if (!file) return;
    const issue = coverError(file);
    setImageError(issue);
    if (issue) return;
    setThumbnailFile(file);
    const url = URL.createObjectURL(file);
    setPreviewThumbnail(url);
    setValue("thumbnailUrl", url, { shouldDirty: true });
  };

  const handleRemoveThumbnail = () => {
    setImageError(undefined);
    setThumbnailFile(null);
    const original = initialValues?.thumbnailUrl || "";
    setPreviewThumbnail(original);
    setValue("thumbnailUrl", original, { shouldDirty: true });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onFormSubmit = (data: CourseFormSchemaType) => {
    if (isSubmitting) return;
    if (data.status === "PUBLISHED" && publicationIssue(data.chapters)) {
      notice.current?.focus();
      return;
    }
    onSubmit({ ...data, thumbnailFile });
  };

  const onFormError = (formErrors: any) => {
    const errorKeys = Object.keys(formErrors);
    if (errorKeys.length > 0) {
      const fieldLabels: Record<string, string> = {
        title: "Tên khóa học",
        shortDescription: "Mô tả ngắn",
        description: "Mô tả khóa học",
        categoryId: "Danh mục",
        instructorId: "Giảng viên",
        priceVnd: "Giá bán",
        chapters: "Nội dung chương học",
      };
      const firstField = errorKeys[0];
      const err = formErrors[firstField];
      const fieldLabel = fieldLabels[firstField] || "thông tin khóa học";
      const message =
        err?.message ||
        (Array.isArray(err) && err[0]?.message) ||
        err?.title?.message ||
        `Vui lòng kiểm tra lại trường ${fieldLabel}.`;
      toast.error(message);

      // Nếu lỗi nằm ở tab info nhưng user đang đứng ở tab syllabus -> tự động chuyển về tab info
      const infoFields = [
        "title",
        "shortDescription",
        "description",
        "categoryId",
        "instructorId",
        "priceVnd",
      ];
      if (infoFields.includes(firstField)) {
        setActiveTab("info");
      } else if (firstField === "chapters") {
        setActiveTab("syllabus");
      }
    }
  };

  useEffect(() => {
    if (!submitCount) return;
    const frame = requestAnimationFrame(() => {
      const field = formElement.current?.querySelector<HTMLElement>(
        'input[aria-invalid="true"], textarea[aria-invalid="true"], [data-invalid="true"]'
      );
      if (!field) return;
      const control = field.querySelector<HTMLElement>(
        '[contenteditable="true"], button[aria-haspopup="listbox"]'
      );
      const target = control ?? field;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [submitCount]);

  return (
    <form
      ref={formElement}
      aria-busy={isSubmitting}
      onSubmit={handleSubmit(onFormSubmit, onFormError)}
      className="space-y-4 pb-24 sm:space-y-6 [&_:is(input,textarea,button,a,[contenteditable])]:scroll-my-24"
    >
      <div
        role="group"
        aria-label="Nội dung khóa học"
        className="grid w-full grid-cols-2 rounded-t-xl border-b border-neutral-200 bg-white"
      >
        <button
          type="button"
          onClick={() => setActiveTab("info")}
          aria-pressed={activeTab === "info"}
          className={tabClass}
        >
          <Info size={16} aria-hidden="true" className="hidden sm:block" />
          <span>Thông tin cơ bản</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("syllabus")}
          aria-pressed={activeTab === "syllabus"}
          className={tabClass}
        >
          <TreeStructure size={16} aria-hidden="true" className="hidden sm:block" />
          <span>Cấu trúc bài giảng ({chapters?.length || 0})</span>
        </button>
      </div>

      {(blocked || saveError) && (
        <div
          ref={notice}
          role="alert"
          tabIndex={-1}
          className={`flex scroll-my-24 items-start gap-3 rounded-xl border p-4 text-sm leading-[22px] text-neutral-900 outline-none ${blocked ? "border-amber-200 bg-warning-100" : "border-red-200 bg-error-100"}`}
        >
          <WarningCircle size={20} className={blocked ? "shrink-0 text-warning-700" : "shrink-0 text-error-700"} aria-hidden="true" />
          <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
            <p className="font-semibold">
              {blocked ? "Chưa đủ điều kiện xuất bản" : savedDraftId ? "Đã tạo bản nháp, chưa lưu xong đề cương" : "Chưa lưu xong khóa học"}
            </p>
            <p>{blocked || saveError}</p>
            <p className="text-neutral-700">
              {blocked
                ? "Bạn có thể tiếp tục chỉnh sửa hoặc lưu nháp."
                : savedDraftId
                ? "Khi bạn lưu lại, hệ thống sẽ tiếp tục trên bản nháp này."
                : "Nội dung bạn nhập vẫn còn trên trang này."}
            </p>
          </div>
        </div>
      )}

      {activeTab === "info" && (
        <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-12">
          <section className="min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 lg:col-span-8">
            <div>
              <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">Thông tin cơ bản</h2>
              <p className={hintClass}>Nội dung hiển thị cho học viên</p>
            </div>

            <div>
              <label htmlFor="course-title" className={labelClass}>
                Tên khóa học <span className="text-error-600">*</span>
              </label>
              <input
                id="course-title"
                type="text"
                {...register("title")}
                placeholder="Ví dụ: Nhập môn lập trình Python"
                className={inputClass}
                aria-invalid={!!errors.title}
                aria-describedby="course-title-hint"
              />
              <p id="course-title-hint" className={errors.title ? errorClass : hintClass}>
                {errors.title?.message || "Tên khóa học dài từ 5 đến 200 ký tự."}
              </p>
            </div>

            <div>
              <label htmlFor="course-summary" className={labelClass}>Mô tả ngắn</label>
              <input
                id="course-summary"
                type="text"
                {...register("shortDescription")}
                placeholder="Tóm tắt khóa học trong 1–2 câu"
                className={inputClass}
                aria-invalid={!!errors.shortDescription}
                aria-describedby="course-summary-hint"
              />
              <p id="course-summary-hint" className={errors.shortDescription ? errorClass : hintClass}>
                {errors.shortDescription?.message || "Tối đa 255 ký tự."}
              </p>
            </div>

            <div
              role="group"
              aria-labelledby="course-description-label"
              data-invalid={!!errors.description}
              tabIndex={-1}
              className="[&_.tiptap-content]:min-h-48 [&_.tiptap-content]:bg-white [&_.tiptap-content]:p-3 [&_.tiptap-content]:text-sm [&_.tiptap-content]:leading-[22px] [&_.tiptap-content]:[overflow-wrap:anywhere] [&_.text-red-500]:text-xs [&_.text-red-500]:leading-[18px] [&_.text-red-500]:text-error-700 [&_.rounded-xl]:rounded-lg [&_.rounded-xl:focus-within]:border-primary-700 [&_.rounded-xl:focus-within]:ring-primary-300"
            >
              <span id="course-description-label" className={labelClass}>
                Mô tả chi tiết khóa học <span className="text-error-600">*</span>
              </span>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.description?.message}
                  />
                )}
              />
            </div>
          </section>

          <section className="min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6 lg:col-span-4">
            <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">Ảnh bìa &amp; phân loại</h2>

            <div>
              <span className={labelClass}>Ảnh bìa khóa học</span>
              <input
                type="file"
                ref={fileInputRef}
                onChange={event => {
                  chooseCover(event.target.files?.[0]);
                  event.target.value = "";
                }}
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                aria-label="Ảnh bìa khóa học"
              />

              {previewThumbnail ? (
                <div className="space-y-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewThumbnail}
                    alt="Ảnh bìa khóa học"
                    className="aspect-video w-full rounded-lg bg-primary-100 object-cover"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
                    >
                      <ArrowsClockwise size={16} aria-hidden="true" />
                      Đổi ảnh
                    </button>
                    {thumbnailFile && (
                      <button
                        type="button"
                        onClick={handleRemoveThumbnail}
                        className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-error-700 hover:bg-error-100"
                      >
                        <Trash size={16} aria-hidden="true" />
                        {initialValues?.thumbnailUrl ? "Giữ ảnh cũ" : "Xóa ảnh"}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                    chooseCover(e.dataTransfer.files?.[0]);
                  }}
                  className={`flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-center text-sm font-medium text-primary-800 focus-visible:outline-primary-700 ${
                    isDragging
                      ? "border-primary-700 bg-primary-100"
                      : "border-primary-400 bg-primary-50 hover:border-primary-700 hover:bg-primary-100"
                  }`}
                >
                  <UploadSimple size={24} aria-hidden="true" className="pointer-events-none" />
                  <span className="pointer-events-none">Chọn ảnh hoặc kéo thả vào đây</span>
                </button>
              )}
              {imageError && (
                <div role="alert" className="mt-2 flex items-start gap-2 rounded-lg bg-error-100 p-3 text-sm leading-[22px] text-error-700">
                  <WarningCircle size={20} className="shrink-0" aria-hidden="true" />
                  <span>{imageError}{previewThumbnail ? " Ảnh trước vẫn được giữ lại." : ""}</span>
                </div>
              )}
              <p className={hintClass}>JPG, PNG hoặc WebP, tối đa 5 MB. Khuyến nghị 1280 × 720 px (16:9).</p>
            </div>

            <div role="group" aria-labelledby="categoryId-label" data-invalid={!!errors.categoryId}>
              <span id="categoryId-label" className={labelClass}>
                Danh mục <span className="text-error-600">*</span>
              </span>
              <SelectDropdown
                title="Danh mục"
                className={`${selectClass} ${errors.categoryId ? "!border-error-600" : "!border-neutral-300"}`}
                dropdownClassName={menuClass}
                value={watch("categoryId") || ""}
                options={categories.map((c) => ({ label: c.name, value: c.id }))}
                placeholder="Chọn danh mục"
                onChange={(val) =>
                  setValue("categoryId", val, { shouldDirty: true, shouldValidate: true })
                }
                error={!!errors.categoryId}
                fullWidth
                size="lg"
              />
              {errors.categoryId && <p role="alert" className={errorClass}>{errors.categoryId.message}</p>}
              <Link
                href="/courses/categories"
                className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-medium text-primary-700 hover:underline"
              >
                <Plus size={16} aria-hidden="true" />
                Tạo danh mục
              </Link>
            </div>

            <div role="group" aria-labelledby="instructorId-label" data-invalid={!!errors.instructorId}>
              <span id="instructorId-label" className={labelClass}>
                Giảng viên phụ trách <span className="text-error-600">*</span>
              </span>
              <SelectDropdown
                title="Giảng viên phụ trách"
                className={`${selectClass} ${errors.instructorId ? "!border-error-600" : "!border-neutral-300"}`}
                dropdownClassName={menuClass}
                value={watch("instructorId") || ""}
                options={instructors.map((i) => ({
                  label: `${i.name} — ${i.title}`,
                  value: i.id,
                }))}
                placeholder="Chọn giảng viên"
                onChange={(val) =>
                  setValue("instructorId", val, { shouldDirty: true, shouldValidate: true })
                }
                error={!!errors.instructorId}
                fullWidth
                size="lg"
              />
              {errors.instructorId && <p role="alert" className={errorClass}>{errors.instructorId.message}</p>}
              <p className={hintClass}>Mỗi khóa học có một giảng viên chính phụ trách nội dung.</p>
            </div>

            <div>
              <label htmlFor="course-price" className={labelClass}>
                Giá bán (VNĐ) <span className="text-error-600">*</span>
              </label>
              <input
                id="course-price"
                type="number"
                {...register("priceVnd")}
                placeholder="0"
                className={`${inputClass} tabular-nums`}
                aria-invalid={!!errors.priceVnd}
                aria-describedby="course-price-hint"
              />
              <p id="course-price-hint" className={errors.priceVnd ? errorClass : hintClass}>
                {errors.priceVnd?.message || "Nhập 0 nếu khóa học miễn phí."}
              </p>
            </div>

            <div role="group" aria-labelledby="course-status-label">
              <span id="course-status-label" className={labelClass}>
                {!isEditMode ? "Trạng thái ban đầu" : "Trạng thái xuất bản"} <span className="text-error-600">*</span>
              </span>
              <SelectDropdown
                title={!isEditMode ? "Trạng thái ban đầu" : "Trạng thái xuất bản"}
                className={`${selectClass} !border-neutral-300 disabled:!bg-neutral-100 disabled:!opacity-100`}
                dropdownClassName={menuClass}
                placement="top"
                value={watch("status") || "DRAFT"}
                options={[
                  { label: "Bản nháp (Đang soạn thảo)", value: "DRAFT" },
                  {
                    label: "Công khai",
                    value: "PUBLISHED",
                  },
                  { label: "Lưu trữ / Ẩn", value: "ARCHIVED" },
                ]}
                onChange={(val) =>
                  setValue("status", val as "DRAFT" | "PUBLISHED" | "ARCHIVED", {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                disabled={!isEditMode}
                fullWidth
                size="lg"
              />

              {!isEditMode ? (
                <p className={hintClass}>Khóa học mới tạo mặc định ở trạng thái Bản nháp.</p>
              ) : (
                <>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs leading-[18px] text-neutral-600">
                    <span>Trạng thái đã chọn</span>
                    <span
                      className={`rounded-md px-2 py-1 font-medium ${
                        currentStatus === "PUBLISHED"
                          ? "bg-success-100 text-success-700"
                          : currentStatus === "DRAFT"
                          ? "bg-warning-100 text-warning-700"
                          : "bg-neutral-100 text-neutral-700"
                      }`}
                    >
                      {currentStatus === "PUBLISHED"
                        ? "Công khai"
                        : currentStatus === "DRAFT"
                        ? "Bản nháp"
                        : "Lưu trữ"}
                    </span>
                  </div>

                  {!blocked && unknownVideo && (
                    <p className={hintClass}>Máy chủ sẽ kiểm tra trạng thái video khi bạn lưu.</p>
                  )}
                </>
              )}
            </div>
          </section>
        </div>
      )}

      {activeTab === "syllabus" && (
        <SyllabusEditor
          chapters={chapters || []}
          errors={errors.chapters}
          onChange={items => setValue("chapters", items.map((chapter, order) => ({
            ...chapter,
            order,
            lessons: chapter.lessons.map((lesson, order) => ({ ...lesson, order })),
          })), { shouldDirty: true })}
        />
      )}

      <div className="fixed bottom-0 left-[var(--sidebar-width)] right-0 z-20 border-t border-neutral-200 bg-white px-[var(--page-pad)]">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 py-2 text-sm font-medium [&_button]:min-h-10 [&_button]:rounded-lg [&_button]:px-2 [&_button]:py-2 [&_button]:focus-visible:outline-primary-700 sm:[&_button]:px-4">
          <button
            type="button"
            onClick={handleCancelClick}
            className="shrink-0 text-neutral-700 hover:bg-neutral-100"
          >
            Hủy
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setValue("status", "DRAFT");
                handleSubmit(onFormSubmit, onFormError)();
              }}
              disabled={isSubmitting}
              className="shrink-0 border border-neutral-300 text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
            >
              Lưu nháp
            </button>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(blocked)}
              className="inline-flex items-center justify-center gap-2 bg-primary-700 text-white hover:bg-primary-800 active:bg-primary-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <CircleNotch size={16} aria-hidden="true" className="shrink-0 motion-safe:animate-spin" />
                  <span>{isEditMode ? "Đang cập nhật..." : "Đang tạo khóa học..."}</span>
                </>
              ) : savedDraftId ? (
                <span>Tiếp tục lưu</span>
              ) : isEditMode ? (
                <>
                  <Check size={16} aria-hidden="true" className="hidden sm:block" />
                  <span>Cập nhật thông tin</span>
                </>
              ) : (
                <>
                  <PlusCircle size={16} aria-hidden="true" className="hidden sm:block" />
                  <span>Tạo khóa học</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={showCancelModal}
        onClose={() => setShowCancelModal(false)}
        title="Thay đổi chưa được lưu"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg bg-warning-100 p-3 text-neutral-900">
            <Warning size={20} className="shrink-0 text-warning-700" aria-hidden="true" />
            <p className="text-sm leading-[22px]">
              {savedDraftId
                ? "Bản nháp trên máy chủ sẽ được giữ lại. Những thay đổi chưa lưu sẽ mất khi bạn rời trang."
                : isEditMode
                ? "Các thay đổi bạn vừa chỉnh sửa sẽ không được lưu nếu bạn rời đi mà không nhấn Cập nhật thông tin."
                : "Các thông tin bạn vừa nhập sẽ bị hủy bỏ nếu bạn rời đi mà không nhấn Tạo khóa học."}
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 [&_button]:h-10 [&_button]:rounded-lg">
            <Button variant="outlined" size="sm" className="border-neutral-300 text-neutral-700" onClick={() => setShowCancelModal(false)}>
              Tiếp tục chỉnh sửa
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => router.push("/courses")}
            >
              Rời đi không lưu
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
});
