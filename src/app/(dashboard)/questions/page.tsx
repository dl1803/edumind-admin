"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowClockwise,
  PencilSimple,
  Plus,
  Trash,
  Warning,
  WarningCircle,
} from "@phosphor-icons/react";
import { DifficultyBadge, QuestionTypeBadge } from "@/components/question/QuestionBadges";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DataTable } from "@/components/data-table/DataTable";
import { DataTableColumn } from "@/components/data-table/types";
import { QuestionLessonFilter } from "@/components/question/QuestionLessonFilter";
import { QuestionLessonLabel } from "@/components/question/QuestionLessonLabel";
import styles from "@/components/question/BankTable.module.css";
import { BankListSkeleton } from "@/components/question/BankListSkeleton";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDebounce } from "@/hooks/useDebounce";
import { useDeleteQuestion, useQuestions } from "@/hooks/useQuestions";
import { APP_CONFIG } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { parseQuestionApiError } from "@/services/question.service";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  Difficulty,
  Question,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  QuestionListParams,
  QuestionType,
  isDifficulty,
  isQuestionType,
} from "@/types/question.types";

const DEFAULT_PAGE_SIZE = APP_CONFIG.DEFAULT_PAGE_SIZE;
const PAGE_SIZE_OPTIONS = [5, 10, 20, 50];
const SEARCH_DEBOUNCE_MS = 300;
const IN_USE_FALLBACK_MESSAGE = "Câu hỏi đang được sử dụng trong bộ đề nên không thể xóa.";

interface QuestionPageParams {
  page: number;
  pageSize: number;
  search: string;
  type: QuestionType | "";
  difficulty: Difficulty | "";
  courseId: string;
  lessonId: string;
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isNaN(parsed) || parsed < 1 ? fallback : parsed;
}

function parseParams(source: { get(name: string): string | null }): QuestionPageParams {
  const type = source.get("type") ?? "";
  const difficulty = source.get("difficulty") ?? "";
  const pageSize = parsePositiveInt(source.get("pageSize"), DEFAULT_PAGE_SIZE);

  return {
    page: parsePositiveInt(source.get("page"), 1),
    pageSize: PAGE_SIZE_OPTIONS.includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    search: source.get("search") ?? "",
    type: isQuestionType(type) ? type : "",
    difficulty: isDifficulty(difficulty) ? difficulty : "",
    courseId: source.get("courseId") ?? "",
    lessonId: source.get("lessonId") ?? "",
  };
}

function QuestionsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const params = useMemo(() => parseParams(searchParams), [searchParams]);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  const updateParams = useCallback(
    (patch: Partial<QuestionPageParams>) => {
      const next = { ...paramsRef.current, ...patch };
      paramsRef.current = next;
      const query = new URLSearchParams();
      if (next.page > 1) query.set("page", String(next.page));
      if (next.pageSize !== DEFAULT_PAGE_SIZE) query.set("pageSize", String(next.pageSize));
      if (next.search) query.set("search", next.search);
      if (next.type) query.set("type", next.type);
      if (next.difficulty) query.set("difficulty", next.difficulty);
      if (next.courseId) query.set("courseId", next.courseId);
      if (next.lessonId) query.set("lessonId", next.lessonId);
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

  const listParams = useMemo<QuestionListParams>(
    () => ({
      page: params.page,
      pageSize: params.pageSize,
      type: params.type,
      difficulty: params.difficulty,
      lessonId: params.lessonId,
      search: params.search,
    }),
    [params.page, params.pageSize, params.type, params.difficulty, params.lessonId, params.search]
  );

  const { data, isLoading, isError, refetch } = useQuestions(listParams);

  useEffect(() => {
    if (!isLoading && data) {
      const maxPage = Math.max(1, data.totalPages);
      if (params.page > maxPage) {
        updateParamsRef.current({ page: maxPage });
      }
    }
  }, [isLoading, data, params.page]);
  const deleteMutation = useDeleteQuestion();
  const items = useMemo(() => data?.items ?? [], [data]);

  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

  const handleConfirmDelete = () => {
    if (!questionToDelete) return;
    deleteMutation.mutate(questionToDelete.id, {
      onSuccess: () => {
        setQuestionToDelete(null);
        if (items.length === 1 && params.page > 1) {
          updateParams({ page: params.page - 1 });
        }
      },
      onError: (error) => {
        const info = parseQuestionApiError(error);
        setQuestionToDelete(null);
        if (info.code === "QUESTION_IN_USE") {
          setBlockedMessage(info.message || IN_USE_FALLBACK_MESSAGE);
        }
      },
    });
  };

  const handleFilterChange = (key: string, value: string) => {
    if (key === "type") {
      updateParams({ type: isQuestionType(value) ? value : "", page: 1 });
    } else if (key === "difficulty") {
      updateParams({ difficulty: isDifficulty(value) ? value : "", page: 1 });
    } else if (key === "lessonId") {
      updateParams({ lessonId: value, page: 1 });
    }
  };

  const handleResetFilters = () => {
    updateParams({ type: "", difficulty: "", courseId: "", lessonId: "", search: "", page: 1 });
  };

  const isFiltered = Boolean(
    searchInput.trim() || params.type || params.difficulty || params.lessonId
  );

  const columns: DataTableColumn<Question>[] = [
    {
      key: "content",
      header: "Nội dung câu hỏi",
      headerAlign: "left",
      className: "pl-4 py-3",
      width: "31%",
      cell: (row) => (
        <p
          tabIndex={0}
          title={row.content}
          className="line-clamp-2 text-left text-sm leading-[22px] text-neutral-900 [overflow-wrap:anywhere] focus:line-clamp-none"
        >
          {row.content}
        </p>
      ),
    },
    {
      key: "type",
      header: "Loại câu hỏi",
      headerAlign: "center",
      align: "center",
      width: "14%",
      cell: (row) => <QuestionTypeBadge type={row.type} showIcon={false} />,
    },
    {
      key: "difficulty",
      header: "Độ khó",
      headerAlign: "center",
      align: "center",
      width: "12%",
      cell: (row) => <DifficultyBadge difficulty={row.difficulty} showIcon={false} />,
    },
    {
      key: "lesson",
      className: styles.lesson,
      header: "Bài giảng liên quan",
      headerAlign: "left",
      width: "20%",
      cell: (row) => (
        <QuestionLessonLabel question={row} emptyLabel="—" className="line-clamp-2 text-sm text-neutral-600" />
      ),
    },
    {
      key: "createdAt",
      className: styles.date,
      header: "Ngày tạo",
      headerAlign: "center",
      align: "center",
      width: "12%",
      cell: (row) => (
        <span className="whitespace-nowrap text-sm tabular-nums text-neutral-700">
          {formatDate(row.createdAt ?? undefined)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Thao tác",
      headerAlign: "center",
      align: "center",
      width: "11%",
      cell: (row) => (
        <div className="flex items-center justify-center gap-1">
          <Link
            href={`/questions/${row.id}/edit`}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-700 transition hover:bg-purple-50 hover:text-purple-700"
            title="Sửa câu hỏi"
            aria-label="Sửa câu hỏi"
          >
            <PencilSimple size={16} />
          </Link>
          <button
            type="button"
            onClick={() => setQuestionToDelete(row)}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-red-600 transition hover:bg-rose-50 hover:text-rose-600"
            title="Xóa câu hỏi"
            aria-label="Xóa câu hỏi"
          >
            <Trash size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ngân hàng câu hỏi"
        description="Quản lý câu hỏi dùng cho bài tập và bài kiểm tra."
        actions={
          <Link
            href="/questions/new"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white transition hover:bg-primary-800"
          >
            <Plus size={16} weight="bold" />
            <span>Thêm câu hỏi</span>
          </Link>
        }
      />

      {isError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="text-red-600" />
            <span>Không thể tải danh sách câu hỏi. Vui lòng thử lại.</span>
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
        <DataTable<Question>
          data={items}
          columns={columns}
          rowKey={(row) => row.id}
          mode="server"
          integrated
          className={`${styles.bank} sm:[&>div:first-child>div:last-child]:col-span-2 xl:[&>div:first-child>div:last-child]:w-[400px] lg:max-xl:[&>div:first-child>div]:!w-full lg:max-xl:[&>div:first-child>div]:!flex-auto`}
          isLoading={isLoading}
          searchable
          searchPlaceholder="Tìm trong nội dung câu hỏi..."
          searchQuery={searchInput}
          onSearchChange={setSearchInput}
          filters={[
            {
              key: "type",
              label: "Tất cả loại câu hỏi",
              options: QUESTION_TYPES.map((value) => ({
                label: QUESTION_TYPE_LABELS[value],
                value,
              })),
            },
            {
              key: "difficulty",
              label: "Tất cả độ khó",
              options: DIFFICULTIES.map((value) => ({
                label: DIFFICULTY_LABELS[value],
                value,
              })),
            },
          ]}
          filterValues={{
            type: params.type,
            difficulty: params.difficulty,
            lessonId: params.lessonId,
          }}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          toolbar={
            <QuestionLessonFilter
              courseId={params.courseId}
              lessonId={params.lessonId}
              onChange={({ courseId, lessonId }) => updateParams({ courseId, lessonId, page: 1 })}
            />
          }
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          entityName="câu hỏi"
          page={params.page}
          pageSize={params.pageSize}
          total={data?.total ?? 0}
          onPageChange={(page) => updateParams({ page })}
          onPageSizeChange={(pageSize) => updateParams({ pageSize, page: 1 })}
          emptyState={
            isFiltered
              ? {
                  title: "Không tìm thấy câu hỏi phù hợp",
                  description:
                    "Không tìm thấy câu hỏi nào khớp với điều kiện tìm kiếm hoặc bộ lọc hiện tại.",
                }
              : {
                  title: "Chưa có câu hỏi nào",
                  description: "Tạo câu hỏi đầu tiên!",
                  action: (
                    <Link
                      href="/questions/new"
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white transition hover:bg-primary-800"
                    >
                      <Plus size={14} weight="bold" />
                      <span>Tạo câu hỏi đầu tiên</span>
                    </Link>
                  ),
                }
          }
        />
      )}

      <Modal
        open={Boolean(questionToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setQuestionToDelete(null);
          }
        }}
        closeOnOverlayClick={!deleteMutation.isPending}
        title="Xác nhận xóa câu hỏi"
        size="md"
        footer={
          <>
            <Button
              variant="outlined"
              size="sm"
              onClick={() => setQuestionToDelete(null)}
              disabled={deleteMutation.isPending}
              className="min-h-10 rounded-lg px-4 text-sm font-medium whitespace-nowrap"
            >
              Quay lại
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              loading={deleteMutation.isPending}
              className="min-h-10 rounded-lg px-4 text-sm font-medium whitespace-nowrap"
            >
              Xóa câu hỏi
            </Button>
          </>
        }
      >
        {questionToDelete && (
          <div className="space-y-3">
            <p className="text-sm text-neutral-600">
              Bạn sắp xóa câu hỏi sau khỏi ngân hàng câu hỏi:
            </p>
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="max-h-40 overflow-y-auto text-sm font-medium leading-relaxed [overflow-wrap:anywhere] text-neutral-900">
                {questionToDelete.content}
              </p>
            </div>
            <p className="text-sm text-red-700">Hành động này không thể hoàn tác.</p>
          </div>
        )}
      </Modal>

      <Modal
        open={blockedMessage !== null}
        onClose={() => setBlockedMessage(null)}
        title="Không thể xóa câu hỏi"
        size="sm"
        footer={
          <Button
            size="sm"
            onClick={() => setBlockedMessage(null)}
            className="min-h-10 rounded-lg bg-primary-700 bg-none px-4 text-sm font-medium hover:bg-primary-800"
          >
            Đã hiểu
          </Button>
        }
      >
        <div className="flex items-start gap-3 rounded-lg bg-yellow-50 p-4 [overflow-wrap:anywhere]">
          <Warning size={22} weight="bold" className="shrink-0 text-amber-600" />
          <p className="text-sm leading-relaxed text-neutral-700">{blockedMessage}</p>
        </div>
      </Modal>
    </div>
  );
}

export default function QuestionsPage() {
  return (
    <Suspense fallback={<BankListSkeleton filters={5} />}>
      <QuestionsContent />
    </Suspense>
  );
}
