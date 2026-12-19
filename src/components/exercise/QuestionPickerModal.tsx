"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowClockwise, CheckCircle, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import { QuestionLessonFilter } from "@/components/question/QuestionLessonFilter";
import { QuestionLessonLabel } from "@/components/question/QuestionLessonLabel";
import { DifficultyBadge, QuestionTypeBadge } from "@/components/question/QuestionBadges";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useQuestions } from "@/hooks/useQuestions";
import { cn } from "@/lib/utils";
import { ExerciseQuestionSummary } from "@/types/exercise.types";
import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  Difficulty,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  Question,
  QuestionType,
  isDifficulty,
  isQuestionType,
} from "@/types/question.types";

const PICKER_PAGE_SIZE = 5;
const SEARCH_DEBOUNCE_MS = 300;

interface QuestionPickerModalProps {
  open: boolean;
  selectedIds: string[];
  allowedTypes: readonly QuestionType[];
  onClose: () => void;
  onConfirm: (questions: ExerciseQuestionSummary[]) => void;
}

function toSummary(question: Question): ExerciseQuestionSummary {
  return {
    id: question.id,
    type: question.type,
    content: question.content,
    difficulty: question.difficulty,
    courseId: question.courseId,
    lessonId: question.lessonId,
    lessonTitle: question.lessonTitle,
  };
}

function QuestionPickerDialog({
  selectedIds,
  allowedTypes,
  onClose,
  onConfirm,
}: Omit<QuestionPickerModalProps, "open">) {
  const [trigger] = useState(() => typeof document === "undefined" ? null : document.activeElement);
  useEffect(() => () => {
    if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
  }, [trigger]);

  const [searchInput, setSearchInput] = useState("");
  const [type, setType] = useState<QuestionType | "">("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [courseId, setCourseId] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<Map<string, ExerciseQuestionSummary>>(() => new Map());
  const debouncedSearch = useDebounce(searchInput, SEARCH_DEBOUNCE_MS);

  const { data, isLoading, isError, refetch } = useQuestions({
    page,
    pageSize: PICKER_PAGE_SIZE,
    type,
    difficulty,
    lessonId,
    search: debouncedSearch,
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    if (data && page > totalPages) setPage(totalPages);
  }, [data, page, totalPages]);

  const handleToggle = (question: Question) => {
    setPicked((current) => {
      const next = new Map(current);
      if (next.has(question.id)) {
        next.delete(question.id);
      } else {
        next.set(question.id, toSummary(question));
      }
      return next;
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Chọn câu hỏi từ Ngân hàng"
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <span aria-live="polite" className="text-sm font-medium text-neutral-600">
            Đã chọn: <strong className="tabular-nums text-purple-700">{picked.size}</strong> câu hỏi mới
          </span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              variant="outlined"
              size="sm"
              onClick={onClose}
              className="min-h-10 whitespace-nowrap rounded-lg px-3 text-sm font-medium"
            >
              Hủy bỏ
            </Button>
            <Button
              size="sm"
              onClick={() => onConfirm(Array.from(picked.values()))}
              disabled={picked.size === 0}
              className="min-h-10 whitespace-nowrap rounded-lg bg-primary-700 bg-none px-3 text-sm font-medium hover:bg-primary-800"
            >
              Thêm vào bài tập
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-neutral-600">
          {allowedTypes.includes("essay")
            ? "Chọn một hoặc nhiều câu hỏi để thêm vào bài tập."
            : "Quiz giữa video chỉ nhận câu hỏi đơn lựa chọn và đúng / sai."}
        </p>

        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_9rem]">
            <div className="relative col-span-2 min-w-0 sm:col-span-1">
              <MagnifyingGlass
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                autoFocus
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm câu hỏi theo từ khóa..."
                aria-label="Tìm câu hỏi theo từ khóa"
                className="h-10 w-full rounded-lg border border-neutral-300 bg-white py-2 pl-8 pr-3 text-sm text-neutral-800 transition placeholder:text-neutral-400 hover:border-purple-300 focus:border-purple-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
            <SelectDropdown
              fullWidth
              className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
              value={type}
              options={[
                { label: "Tất cả loại", value: "" },
                ...QUESTION_TYPES.map((value) => ({ label: QUESTION_TYPE_LABELS[value], value })),
              ]}
              onChange={(value) => {
                setType(isQuestionType(value) ? value : "");
                setPage(1);
              }}
              placeholder="Tất cả loại"
            />
            <SelectDropdown
              fullWidth
              className="h-10 !rounded-lg !border-neutral-300 !bg-white !text-sm"
              value={difficulty}
              options={[
                { label: "Tất cả độ khó", value: "" },
                ...DIFFICULTIES.map((value) => ({ label: DIFFICULTY_LABELS[value], value })),
              ]}
              onChange={(value) => {
                setDifficulty(isDifficulty(value) ? value : "");
                setPage(1);
              }}
              placeholder="Tất cả độ khó"
            />
          </div>
          <QuestionLessonFilter
            courseId={courseId}
            lessonId={lessonId}
            onChange={(next) => {
              setCourseId(next.courseId);
              setLessonId(next.lessonId);
              setPage(1);
            }}
          />
        </div>

        {isError ? (
          <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <span>Không thể tải danh sách câu hỏi. Vui lòng thử lại.</span>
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
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: PICKER_PAGE_SIZE }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-8 text-center text-xs text-neutral-500">
            Không tìm thấy câu hỏi phù hợp
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200">
            {items.map((question) => {
              const isAdded = selectedSet.has(question.id);
              const isAllowed = allowedTypes.includes(question.type);
              const isChecked = isAdded || picked.has(question.id);
              const isDisabled = isAdded || !isAllowed;

              return (
                <label
                  key={question.id}
                  className={cn(
                    "grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 p-3 text-sm transition focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-400 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center",
                    isDisabled
                      ? "cursor-not-allowed bg-neutral-50 text-neutral-600"
                      : isChecked
                      ? "cursor-pointer bg-primary-50"
                      : "cursor-pointer bg-white hover:bg-neutral-50"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isDisabled}
                    onChange={() => handleToggle(question)}
                    className="size-5 shrink-0 cursor-pointer rounded accent-purple-600 disabled:cursor-not-allowed"
                    aria-label={`Chọn câu hỏi: ${question.content}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p title={question.content} className="line-clamp-2 font-medium [overflow-wrap:anywhere]">
                      {question.content}
                    </p>
                    <QuestionLessonLabel question={question} className="mt-1 block truncate text-xs text-neutral-600" />
                    {isAdded && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-green-700">
                        <CheckCircle size={16} aria-hidden="true" />
                        Đã thêm vào bài tập
                      </p>
                    )}
                    {!isAdded && !isAllowed && (
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-yellow-800">
                        <WarningCircle size={13} weight="fill" className="shrink-0 text-yellow-700" />
                        <span>Không tương thích với quiz giữa video</span>
                      </p>
                    )}
                  </div>
                  <div className="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-3 sm:grid sm:grid-cols-[7rem_6rem] sm:justify-items-center">
                    <QuestionTypeBadge type={question.type} />
                    <DifficultyBadge difficulty={question.difficulty} />
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <div className="flex justify-end">
          <Pagination page={page} pageCount={totalPages} onPageChange={setPage} hideOnSinglePage />
        </div>
      </div>
    </Modal>
  );
}

export function QuestionPickerModal({ open, ...rest }: QuestionPickerModalProps) {
  if (!open) return null;
  return <QuestionPickerDialog {...rest} />;
}
