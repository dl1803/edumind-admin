"use client";

import { Modal } from "@/components/ui/Modal";
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Tag, X } from "@phosphor-icons/react";
import { categoryFormSchema, categoryRenameSchema, CategoryFormSchemaType } from "@/lib/validations/category.schema";
import { Category, CategoryFormValues } from "@/types/category.types";

interface CategoryFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (values: CategoryFormValues) => void;
  initialData?: Category | null;
  isSubmitting?: boolean;
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function CategoryFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}: CategoryFormModalProps) {
  const isEditMode = Boolean(initialData);
  const renameOnly = initialData != null && initialData.slug == null;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CategoryFormSchemaType>({
    resolver: zodResolver(renameOnly ? categoryRenameSchema : categoryFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        slug: initialData.slug ?? "",
        description: initialData.description || "",
        status: initialData.status,
      });
    } else {
      reset({
        name: "",
        slug: "",
        description: "",
        status: "ACTIVE",
      });
    }
  }, [initialData, reset, isOpen]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setValue("name", val, { shouldValidate: true });
    if (!isEditMode) {
      setValue("slug", generateSlug(val), { shouldValidate: true });
    }
  };

  if (!isOpen) return null;

  return (
    <Modal open={isOpen} onClose={onClose} hideHeader title={isEditMode ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}>
      <div className="break-words">
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center shrink-0 text-xl">
              <Tag size={20} weight="bold" />
            </div>
            <div>
              <h3 className="text-lg font-semibold leading-[26px] text-neutral-900">
                {isEditMode ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
              </h3>
              <p className="text-xs leading-[18px] text-neutral-600 mt-1">
                {renameOnly ? "Chỉ thay đổi tên. Đường dẫn và mô tả được giữ nguyên." : "Phân loại khóa học trong hệ thống EduMind"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="size-8 shrink-0 rounded-lg text-neutral-600 hover:text-neutral-600 hover:bg-neutral-100 flex items-center justify-center transition cursor-pointer"
            title="Đóng"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit(onSubmit)} className="pt-4 space-y-4 text-sm">
          {/* Tên danh mục */}
          <div>
            <label htmlFor="category-name" className="block font-medium text-neutral-700 mb-1 text-[13px] leading-5">
              Tên danh mục <span className="text-error-700">*</span>
            </label>
            <input
              type="text"
              placeholder="Nhập tên danh mục (ví dụ: Lập trình Python)"
              id="category-name"
              {...register("name")}
              onChange={handleNameChange}
              className={`w-full px-3 py-2 leading-[22px] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-700 text-neutral-900 text-sm transition ${
                errors.name ? "border-red-500" : "border-neutral-200"
              }`}
            />
            {errors.name && (
              <p className="text-error-700 text-xs leading-[18px] mt-1">{errors.name.message}</p>
            )}
          </div>

          {!renameOnly && (
            <>
              <div>
                <label htmlFor="category-slug" className="block font-medium text-neutral-700 mb-1 text-[13px] leading-5">
                  Đường dẫn <span className="text-error-700">*</span>
                </label>
                <input
                  type="text"
                  placeholder="lap-trinh-python"
                  id="category-slug"
                  {...register("slug")}
                  className={`w-full px-3 py-2 leading-[22px] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-700 font-mono text-neutral-800 text-[13px] transition ${
                    errors.slug ? "border-red-500" : "border-neutral-200"
                  }`}
                />
                {errors.slug && (
                  <p className="text-error-700 text-xs leading-[18px] mt-1">{errors.slug.message}</p>
                )}
              </div>

              {/* Mô tả */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="category-description" className="block font-medium text-neutral-700 text-[13px] leading-5">Mô tả</label>
                  <span className="text-xs leading-[18px] text-neutral-600 font-normal">Tùy chọn</span>
                </div>
                <textarea
                  rows={3}
                  placeholder="Nhập mô tả danh mục (tùy chọn)..."
                  id="category-description"
                  {...register("description")}
                  className={`w-full px-3 py-2 leading-[22px] bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-700 text-neutral-700 text-sm resize-y transition ${
                    errors.description ? "border-red-500" : "border-neutral-200"
                  }`}
                />
                {errors.description && (
                  <p className="text-error-700 text-xs leading-[18px] mt-1">{errors.description.message}</p>
                )}
              </div>
            </>
          )}

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-10 min-w-20 px-4 rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:text-neutral-800 text-sm font-medium transition cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-10 min-w-20 px-4 rounded-lg bg-primary-700 hover:bg-primary-800 text-white text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? "Đang lưu..." : isEditMode ? "Cập nhật" : "Lưu danh mục"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
