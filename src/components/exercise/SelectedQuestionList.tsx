"use client";

import React from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DotsSixVertical, Plus, WarningCircle, X } from "@phosphor-icons/react";
import { QuestionLessonLabel } from "@/components/question/QuestionLessonLabel";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DIFFICULTY_TONES } from "@/lib/exercise";
import { cn } from "@/lib/utils";
import { ExerciseQuestionSummary } from "@/types/exercise.types";
import { DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, QuestionType } from "@/types/question.types";

interface SortableQuestionRowProps {
  question: ExerciseQuestionSummary;
  index: number;
  isAllowed: boolean;
  onRemove: (id: string) => void;
}

function SortableQuestionRow({ question, index, isAllowed, onRemove }: SortableQuestionRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: question.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-white p-3 text-xs",
        isAllowed ? "border-neutral-200" : "border-error-600",
        isDragging && "relative z-10 shadow-lg"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Kéo để đổi thứ tự câu hỏi"
        title="Kéo để đổi thứ tự câu hỏi"
        className="shrink-0 cursor-grab touch-none text-neutral-400 transition hover:text-neutral-600 active:cursor-grabbing"
      >
        <DotsSixVertical size={18} />
      </button>
      <span className="w-6 shrink-0 text-center font-mono text-[11px] font-semibold tabular-nums text-neutral-400">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1">
        <p title={question.content} className="line-clamp-2 font-medium text-neutral-900">
          {question.content}
        </p>
        <QuestionLessonLabel question={question} className="mt-0.5 block truncate text-[11px] text-neutral-500" />
        {!isAllowed && (
          <p role="alert" className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-error-600">
            <WarningCircle size={13} weight="fill" className="shrink-0 text-error-600" />
            <span>Không dùng được cho quiz giữa video</span>
          </p>
        )}
      </div>
      <span className="w-24 shrink-0 text-center font-medium text-neutral-700">
        {QUESTION_TYPE_LABELS[question.type]}
      </span>
      <Badge tone={DIFFICULTY_TONES[question.difficulty]} className="w-20 shrink-0 text-center text-xs">
        {DIFFICULTY_LABELS[question.difficulty]}
      </Badge>
      <button
        type="button"
        onClick={() => onRemove(question.id)}
        aria-label="Gỡ câu hỏi khỏi bài tập"
        title="Gỡ câu hỏi khỏi bài tập"
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600"
      >
        <X size={16} />
      </button>
    </div>
  );
}

interface SelectedQuestionListProps {
  questions: ExerciseQuestionSummary[];
  allowedTypes: readonly QuestionType[];
  passingScore: number;
  errorMessage?: string;
  onChange: (next: ExerciseQuestionSummary[]) => void;
  onOpenPicker: () => void;
}

export function SelectedQuestionList({
  questions,
  allowedTypes,
  passingScore,
  errorMessage,
  onChange,
  onOpenPicker,
}: SelectedQuestionListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = questions.findIndex((question) => question.id === active.id);
    const to = questions.findIndex((question) => question.id === over.id);
    if (from === -1 || to === -1) return;
    onChange(arrayMove(questions, from, to));
  };

  const handleRemove = (id: string) => {
    onChange(questions.filter((question) => question.id !== id));
  };

  const essayCount = questions.filter((question) => question.type === "essay").length;
  const choiceCount = questions.length - essayCount;

  return (
    <div className="space-y-4 rounded-2xl border border-purple-100 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-100 pb-3">
        <h2 className="text-sm font-bold text-neutral-900">2. Danh sách câu hỏi trong bài tập</h2>
        <Button
          variant="outlined"
          size="sm"
          onClick={onOpenPicker}
          leftIcon={<Plus size={14} weight="bold" />}
          className="h-9 whitespace-nowrap rounded-xl px-4 text-xs font-semibold"
        >
          Chọn câu hỏi từ Ngân hàng
        </Button>
      </div>

      {questions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-purple-200 bg-purple-50/20 px-6 py-10 text-center">
          <p className="text-sm font-bold text-neutral-800">Bài tập chưa có câu hỏi nào</p>
          <p className="max-w-md text-xs text-neutral-500">
            Nhấn nút &ldquo;Chọn câu hỏi từ Ngân hàng&rdquo; ở góc trên bên phải để bắt đầu thêm câu hỏi vào bài tập này.
          </p>
        </div>
      ) : (
        <>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext
              items={questions.map((question) => question.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2">
                {questions.map((question, index) => (
                  <SortableQuestionRow
                    key={question.id}
                    question={question}
                    index={index}
                    isAllowed={allowedTypes.includes(question.type)}
                    onRemove={handleRemove}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-100 bg-purple-50/50 px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <span className="font-medium text-neutral-600">Tổng cộng:</span>
                <span className="inline-flex items-center justify-center rounded-md bg-primary-700 px-2 py-0.5 font-mono text-xs font-bold text-white tabular-nums shadow-xs">
                  {questions.length}
                </span>
                <span className="font-medium text-neutral-600">câu hỏi</span>
              </div>

              <span className="text-neutral-300">|</span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 bg-white px-2.5 py-1 text-xs text-neutral-700 shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-600" />
                  <span>Trắc nghiệm:</span>
                  <strong className="font-mono font-bold text-primary-700 tabular-nums">{choiceCount}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs text-neutral-700 shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                  <span>Tự luận:</span>
                  <strong className="font-mono font-bold text-sky-700 tabular-nums">{essayCount}</strong>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-medium text-neutral-500">Điểm đạt yêu cầu:</span>
              <span className="font-mono text-xs font-bold text-primary-700 tabular-nums">
                {Number.isFinite(passingScore) ? `${passingScore}%` : "—"}
              </span>
            </div>
          </div>
        </>
      )}

      {errorMessage && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-error-600">
          <WarningCircle size={14} weight="fill" className="shrink-0 text-error-600" />
          <span>{errorMessage}</span>
        </p>
      )}
    </div>
  );
}
