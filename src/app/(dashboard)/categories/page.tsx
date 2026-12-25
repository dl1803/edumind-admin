"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { useCategoriesList, useSaveCategory, useDeleteCategory } from "@/hooks/useCategories";
import {
  CategoryTable,
  CategorySortKey,
  CategorySortDirection,
} from "@/components/category/CategoryTable";
import { CategorySortDropdown } from "@/components/category/CategorySortDropdown";
import { CategoryFormModal } from "@/components/category/CategoryFormModal";
import { DeleteCategoryModal } from "@/components/category/DeleteCategoryModal";
import { Category, CategoryFormValues } from "@/types/category.types";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/layout/PageHeader";

export default function CategoriesPage() {
  const { data: categories = [], isLoading, isError, refetch } = useCategoriesList();
  const saveMutation = useSaveCategory();
  const deleteMutation = useDeleteCategory();

  const [searchTerm, setSearchTerm] = useState("");
  const showDates = categories.some(category => category.createdAt);
  const [selectedSort, setSelectedSort] = useState<CategorySortKey>("createdAt");
  const [selectedDir, setSelectedDir] = useState<CategorySortDirection>("desc");
  const fallback = !showDates && selectedSort === "createdAt";
  const sortKey = fallback ? "name" : selectedSort;
  const sortDir = fallback ? "asc" : selectedDir;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

  const filteredAndSortedCategories = useMemo(() => {
    let result = categories;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      result = categories.filter(
        (cat) =>
          cat.name.toLowerCase().includes(term) ||
          cat.slug?.toLowerCase().includes(term) ||
          (cat.description && cat.description.toLowerCase().includes(term))
      );
    }

    return [...result].sort((a, b) => {
      if (sortKey === "name") {
        const comp = a.name.localeCompare(b.name, "vi");
        return sortDir === "asc" ? comp : -comp;
      }
      if (sortKey === "courseCount") {
        return sortDir === "asc"
          ? a.courseCount - b.courseCount
          : b.courseCount - a.courseCount;
      }
      if (sortKey === "createdAt") {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return sortDir === "asc" ? timeA - timeB : timeB - timeA;
      }
      return 0;
    });
  }, [categories, searchTerm, sortKey, sortDir]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (cat: Category) => {
    setEditingCategory(cat);
    setIsFormOpen(true);
  };

  const handleOpenDelete = (cat: Category) => {
    setDeletingCategory(cat);
  };

  const handleSave = (values: CategoryFormValues) => {
    saveMutation.mutate(
      { id: editingCategory?.id, values },
      {
        onSuccess: () => {
          setIsFormOpen(false);
          setEditingCategory(null);
        },
      }
    );
  };

  const handleDeleteConfirm = (cat: Category) => {
    deleteMutation.mutate(cat.id, {
      onSuccess: () => {
        setDeletingCategory(null);
      },
    });
  };

  const handleSortChange = (key: CategorySortKey) => {
    if (sortKey === key) {
      setSelectedSort(key);
      setSelectedDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSelectedSort(key);
      setSelectedDir(key === "name" ? "asc" : "desc");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Quản lý danh mục"
        description="Phân loại khóa học để học viên dễ tìm theo chủ đề."
        actions={
          <>
            <Link
              href="/courses"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Danh sách khóa học
            </Link>
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              Thêm danh mục
            </button>
          </>
        }
      />

      <section aria-label="Danh sách danh mục" className="rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 p-4">
          <div className="relative w-full sm:max-w-sm sm:flex-1">
            <MagnifyingGlass size={20} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input
              id="category-search"
              name="categorySearch"
              type="search"
              aria-label="Tìm kiếm danh mục"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm danh mục theo tên..."
              className="h-10 w-full rounded-lg border border-neutral-200 pl-10 pr-3 text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <CategorySortDropdown
            showDates={showDates}
            sortKey={sortKey}
            sortDir={sortDir}
            onSelect={(key, dir) => {
              setSelectedSort(key);
              setSelectedDir(dir);
            }}
          />
        </div>

        {isError ? (
          <div role="alert" className="p-6 text-center">
            Không thể tải danh mục.
            <button onClick={() => refetch()} className="ml-2 font-medium text-primary-700">Thử lại</button>
          </div>
        ) : isLoading ? (
          <div className="p-4 space-y-4">
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : (
          <CategoryTable
            categories={filteredAndSortedCategories}
            onEdit={handleOpenEdit}
            onDelete={handleOpenDelete}
            sortKey={sortKey}
            sortDir={sortDir}
            onSort={handleSortChange}
            isSearching={Boolean(searchTerm.trim())}
            onResetSearch={() => setSearchTerm("")}
          />
        )}
      </section>

      {/* Form Modal (Create / Edit) */}
      <CategoryFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingCategory(null);
        }}
        onSubmit={handleSave}
        initialData={editingCategory}
        isSubmitting={saveMutation.isPending}
      />

      {/* Delete Confirmation Modal */}
      <DeleteCategoryModal
        category={deletingCategory}
        isOpen={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}
