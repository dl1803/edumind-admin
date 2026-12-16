"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowClockwise, MagnifyingGlass, WarningCircle } from "@phosphor-icons/react";
import { QuestionLessonFilter } from "@/components/question/QuestionLessonFilter";
import { QuestionLessonLabel } from "@/components/question/QuestionLessonLabel";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useQuestions } from "@/hooks/useQuestions";
import { DIFFICULTY_TONES } from "@/lib/exercise";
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
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-xs font-medium text-neutral-600">
            Đã chọn: <strong className="tabular-nums text-purple-700">{picked.size}</strong> câu hỏi mới
          </span>
          <div className="flex items-center gap-3">
            <Button
              variant="outlined"
              size="sm"
              onClick={onClose}
              className="h-9 whitespace-nowrap rounded-xl px-4 text-xs font-semibold"
            >
              Hủy bỏ
            </Button>
            <Button
              size="sm"
              onClick={() => onConfirm(Array.from(picked.values()))}
              disabled={picked.size === 0}
              className="h-9 whitespace-nowrap rounded-xl px-4 text-xs font-semibold"
            >
              Thêm vào bài tập
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-xs text-neutral-500">
          Lựa chọn các câu hỏi từ ngân hàng để bổ sung vào bài tập.
        </p>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <MagnifyingGlass
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm câu hỏi theo từ khóa..."
                aria-label="Tìm câu hỏi theo từ khóa"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pl-8 pr-3 text-xs font-medium text-neutral-800 transition placeholder:text-neutral-400 hover:border-purple-300 focus:border-purple-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>
            <SelectDropdown
              value={type}
              options={[
                { label: "Tất cả loại câu hỏi", value: "" },
                ...QUESTION_TYPES.map((value) => ({ label: QUESTION_TYPE_LABELS[value], value })),
              ]}
              onChange={(value) => {
                setType(isQuestionType(value) ? value : "");
                setPage(1);
              }}
              placeholder="Tất cả loại câu hỏi"
            />
            <SelectDropdown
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
              <Skeleton key={index} className="h-[62px] w-full rounded-xl" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-8 text-center text-xs text-neutral-500">
            Không tìm thấy câu hỏi phù hợp
          </p>
        ) : (
          <div className="space-y-2">
            {items.map((question) => {
              const isAdded = selectedSet.has(question.id);
              const isAllowed = allowedTypes.includes(question.type);
              const isChecked = isAdded || picked.has(question.id);
              const isDisabled = isAdded || !isAllowed;

              return (
                <label
                  key={question.id}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3 text-xs transition",
                    isDisabled
                      ? "cursor-not-allowed border-neutral-100 bg-neutral-50 opacity-70"
                      : isChecked
                      ? "cursor-pointer border-purple-300 bg-purple-50/50"
                      : "cursor-pointer border-neutral-200 bg-white hover:border-purple-200"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isDisabled}
                    onChange={() => handleToggle(question)}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-purple-600 disabled:cursor-not-allowed"
                    aria-label={`Chọn câu hỏi: ${question.content}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p title={question.content} className="line-clamp-2 font-medium text-neutral-900">
                      {question.content}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-neutral-500">
                      <Badge tone={DIFFICULTY_TONES[question.difficulty]} className="text-[11px]">
                        {DIFFICULTY_LABELS[question.difficulty]}
                      </Badge>
                      <span>|</span>
                      <span>{QUESTION_TYPE_LABELS[question.type]}</span>
                      <span>|</span>
                      <QuestionLessonLabel question={question} className="truncate" />
                    </div>
                    {isAdded && (
                      <p className="mt-0.5 text-[11px] font-medium text-purple-700">Đã thêm vào bài tập</p>
                    )}
                    {!isAdded && !isAllowed && (
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-error-600">
                        <WarningCircle size={13} weight="fill" className="shrink-0 text-error-600" />
                        <span>Không dùng được cho quiz giữa video</span>
                      </p>
                    )}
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
