"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  CaretRight,
  FileText,
  GraduationCap,
  PencilSimple,
  Plus,
  Video,
  WarningCircle,
} from "@phosphor-icons/react";
import { DataTable } from "@/components/data-table/DataTable";
import { DataTableColumn } from "@/components/data-table/types";
import { Button } from "@/components/ui/Button";
import { StatusText } from "@/components/ui/StatusText";
import { TopBarContent } from "@/context/TopBarContext";
import { useCourses } from "@/hooks/useCourses";
import { useDebounce } from "@/hooks/useDebounce";
import { useExercises } from "@/hooks/useExercises";
import { APP_CONFIG } from "@/lib/constants";
import {
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  EXERCISE_STATUSES,
  EXERCISE_STATUS_LABELS,
  ExamType,
  Exercise,
  ExerciseListParams,
  ExerciseStatus,
  isExamType,
  isExerciseStatus,
} from "@/types/exercise.types";

const DEFAULT_PAGE_SIZE = APP_CONFIG.DEFAULT_PAGE_SIZE;
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
const SEARCH_DEBOUNCE_MS = 300;

const EXAM_TYPE_TEXT_CLASSES: Record<ExamType, string> = {
  in_video_quiz: "text-blue-700",
  end_lesson_exam: "text-teal-700",
  end_course_exam: "text-purple-700",
};

interface ExercisePageParams {
  page: number;
  pageSize: number;
  search: string;
  examType: ExamType | "";
  courseId: string;
  status: ExerciseStatus | "";
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function formatTimestamp(seconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function parseParams(source: { get(name: string): string | null }): ExercisePageParams {
  const examType = source.get("examType") ?? "";
  const status = source.get("status") ?? "";
  const pageSize = parsePositiveInt(source.get("pageSize"), DEFAULT_PAGE_SIZE);

  return {
    page: parsePositiveInt(source.get("page"), 1),
    pageSize: PAGE_SIZE_OPTIONS.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    search: source.get("search") ?? "",
    examType: isExamType(examType) ? examType : "",
    courseId: source.get("courseId") ?? "",
    status: isExerciseStatus(status) ? status : "",
  };
}

function ExercisesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo(() => parseParams(searchParams), [searchParams]);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const updateParams = useCallback(
    (patch: Partial<ExercisePageParams>) => {
      const next = { ...paramsRef.current, ...patch };
      paramsRef.current = next;
      const query = new URLSearchParams();
      if (next.page > 1) query.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) query.set("pageSize", String(next.pageSize));
      if (next.search) query.set("search", next.search);
      if (next.examType) query.set("examType", next.examType);
      if (next.courseId) query.set("courseId", next.courseId);
      if (next.status) query.set("status", next.status);
      const queryString = query.toString();
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
    },
    [pathname, router]
  );
  const updateParamsRef = useRef(updateParams);
  updateParamsRef.current = updateParams;

  const [searchInput, setSearchInput] = useState(params.search);
  const emittedSearchRef = useRef(params.search);
  const debouncedSearch = useDebounce(searchInput, SEARCH_DEBOUNCE_MS);

  useEffect(() => {
    if (params.search !== emittedSearchRef.current) {
      emittedSearchRef.current = params.search;
      setSearchInput(params.search);
    }
  }, [params.search]);

  useEffect(() => {
    if (debouncedSearch !== emittedSearchRef.current) {
      emittedSearchRef.current = debouncedSearch;
      updateParamsRef.current({ search: debouncedSearch, page: 1 });
    }
  }, [debouncedSearch]);

  const listParams = useMemo<ExerciseListParams>(
    () => ({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      examType: params.examType,
      courseId: params.courseId,
      status: params.status,
    }),
    [params.page, params.pageSize, params.search, params.examType, params.courseId, params.status]
  );

  const { data, isLoading, isError, refetch } = useExercises(listParams);

  useEffect(() => {
    if (!isLoading && data) {
      const maxPage = Math.max(1, data.totalPages);
      if (params.page > maxPage) {
        updateParamsRef.current({ page: maxPage });
      }
    }
  }, [isLoading, data, params.page]);

  const items = useMemo(() => data?.items ?? [], [data]);

  const coursesQuery = useCourses({ pageSize: 100 });
  const courseOptions = useMemo(
    () => (coursesQuery.data?.items ?? []).map((course) => ({ label: course.title, value: course.id })),
    [coursesQuery.data]
  );

  const handleFilterChange = (key: string, value: string) => {
    if (key === "examType") {
      updateParams({ examType: isExamType(value) ? value : "", page: 1 });
    } else if (key === "courseId") {
      updateParams({ courseId: value, page: 1 });
    } else if (key === "status") {
      updateParams({ status: isExerciseStatus(value) ? value : "", page: 1 });
    }
  };

  const handleResetFilters = () => {
    updateParams({ search: "", examType: "", courseId: "", status: "", page: 1 });
  };

  const isFiltered = Boolean(searchInput.trim() || params.examType || params.courseId || params.status);

  const columns: DataTableColumn<Exercise>[] = [
    {
      key: "title",
      header: "Tên bài tập",
      headerAlign: "center",
      width: "26%",
      cell: (row) => {
        const typeLabel =
          row.examType === "in_video_quiz" && row.triggerTimestamp !== null
            ? `${EXAM_TYPE_LABELS[row.examType]} (${formatTimestamp(row.triggerTimestamp)})`
            : EXAM_TYPE_LABELS[row.examType];

        return (
          <div className="text-left">
            <p title={row.title} className="line-clamp-2 text-xs font-medium text-neutral-900">
              {row.title}
            </p>
            <p className={`mt-0.5 text-[11px] font-semibold ${EXAM_TYPE_TEXT_CLASSES[row.examType]}`}>
              {typeLabel}
            </p>
          </div>
        );
      },
    },
    {
      key: "position",
      header: "Bài giảng / Khóa học",
      headerAlign: "center",
      width: "25%",
      cell: (row) => {
        if (row.examType === "end_course_exam") {
          return (
            <div className="flex items-center gap-1.5 text-left text-xs font-medium text-neutral-800">
              <GraduationCap size={14} className="shrink-0 text-purple-600" />
              <span title={row.courseTitle} className="truncate">
                {row.courseTitle}
              </span>
            </div>
          );
        }

        const primaryLabel = row.lessonTitle ?? row.courseTitle;

        return (
          <div className="text-left">
            <div className="flex items-center gap-1.5 text-xs font-medium text-neutral-800">
              {row.examType === "in_video_quiz" ? (
                <Video size={14} className="shrink-0 text-blue-600" />
              ) : (
                <FileText size={14} className="shrink-0 text-teal-600" />
              )}
              <span title={primaryLabel} className="truncate">
                {primaryLabel}
              </span>
            </div>
            <p title={row.courseTitle} className="mt-0.5 truncate pl-5 text-[11px] text-neutral-500">
              {row.courseTitle}
            </p>
          </div>
        );
      },
    },
    {
      key: "questionCount",
      header: "Số câu hỏi",
      headerAlign: "center",
      align: "center",
      width: "9%",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums text-neutral-700">{row.questionCount}</span>
      ),
    },
    {
      key: "duration",
      header: "Thời gian",
      headerAlign: "center",
      align: "center",
      width: "12%",
      cell: (row) => (
        <span className="whitespace-nowrap text-xs font-medium text-neutral-700">
          {row.durationMinutes === 0 ? "Không giới hạn" : `${row.durationMinutes} phút`}
        </span>
      ),
    },
    {
      key: "passingScore",
      header: "Điểm đạt",
      headerAlign: "center",
      align: "center",
      width: "8%",
      cell: (row) => (
        <span className="text-xs font-medium tabular-nums text-neutral-700">{row.passingScore}%</span>
      ),
    },
    {
      key: "status",
      header: "Trạng thái",
      headerAlign: "center",
      align: "center",
      width: "11%",
      cell: (row) => (
        <StatusText
          status={row.status}
          labelOverride={EXERCISE_STATUS_LABELS[row.status]}
          className="justify-center"
        />
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      headerAlign: "center",
      align: "center",
      width: "9%",
      cell: (row) => (
        <Link
          href={`/exercises/${row.id}/edit`}
          className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-purple-50 hover:text-purple-700"
          title="Sửa bài tập"
          aria-label="Sửa bài tập"
        >
          <PencilSimple size={16} />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <TopBarContent
        breadcrumb={
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-neutral-500">Bài tập & Kiểm tra</span>
            <CaretRight size={10} className="text-neutral-400" />
            <h1 className="text-sm font-bold text-neutral-900">Danh sách bài tập & bài kiểm tra</h1>
          </div>
        }
        actions={
          <Link
            href="/exercises/new"
            className="grad-nebula shadow-nebula inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
          >
            <Plus size={16} weight="bold" />
            <span>Tạo bài tập mới</span>
          </Link>
        }
      />

      {isError && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-red-600" />
            <span>Hiện chưa thể hiển thị danh sách bài tập. Vui lòng thử lại sau.</span>
          </div>
          <Button
            variant="outlined"
            size="sm"
            onClick={() => refetch()}
            leftIcon={<ArrowClockwise size={14} />}
            className="text-xs"
          >
            Thử lại
          </Button>
        </div>
      )}

      {(!isError || items.length > 0) && (
        <DataTable<Exercise>
          data={items}
          columns={columns}
          rowKey={(row) => row.id}
          mode="server"
          isLoading={isLoading}
          searchable
          searchPlaceholder="Tìm bài tập theo tên..."
          searchQuery={searchInput}
          onSearchChange={setSearchInput}
          filters={[
            { key: "courseId", label: "Tất cả khóa học", options: courseOptions },
            {
              key: "examType",
              label: "Tất cả loại bài tập",
              options: EXAM_TYPES.map((value) => ({ label: EXAM_TYPE_LABELS[value], value })),
            },
            {
              key: "status",
              label: "Tất cả trạng thái",
              options: EXERCISE_STATUSES.map((value) => ({
                label: EXERCISE_STATUS_LABELS[value],
                value,
              })),
            },
          ]}
          filterValues={{
            courseId: params.courseId,
            examType: params.examType,
            status: params.status,
          }}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          entityName="bài tập"
          page={params.page}
          pageSize={params.pageSize}
          total={data?.total ?? 0}
          onPageChange={(page) => updateParams({ page })}
          onPageSizeChange={(pageSize) => updateParams({ pageSize, page: 1 })}
          emptyState={
            isFiltered
              ? {
                  title: "Không tìm thấy bài tập phù hợp",
                  description: "Không tìm thấy bài tập nào khớp với điều kiện tìm kiếm hoặc bộ lọc hiện tại.",
                }
              : {
                  title: "Chưa có bài tập nào được tạo",
                  description:
                    "Thiết lập các bài tập trắc nghiệm củng cố sau mỗi bài học hoặc bài kiểm tra tổng hợp để kiểm tra kiến thức của học viên.",
                  action: (
                    <Link
                      href="/exercises/new"
                      className="grad-nebula shadow-nebula inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
                    >
                      <Plus size={14} weight="bold" />
                      <span>Tạo bài tập mới</span>
                    </Link>
                  ),
                }
          }
        />
      )}
    </div>
  );
}

function ExercisesLoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-96 rounded-xl border border-purple-100 bg-white" />
    </div>
  );
}

export default function ExercisesPage() {
  return (
    <Suspense fallback={<ExercisesLoadingSkeleton />}>
      <ExercisesContent />
    </Suspense>
  );
}
