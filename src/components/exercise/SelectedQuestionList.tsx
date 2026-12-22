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
import { DifficultyBadge, QuestionTypeBadge } from "@/components/question/QuestionBadges";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { ExerciseQuestionSummary } from "@/types/exercise.types";
import { QuestionType } from "@/types/question.types";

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
        "grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-white p-2 text-sm sm:p-3 md:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto]",
        isAllowed ? "border-neutral-200" : "border-error-600",
        isDragging && "relative z-10 shadow-lg"
      )}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Kéo để đổi thứ tự câu hỏi ${index + 1}`}
        title="Kéo để đổi thứ tự câu hỏi"
        className="grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-neutral-500 hover:bg-neutral-100 transition hover:text-neutral-600 active:cursor-grabbing"
      >
        <DotsSixVertical size={18} />
      </button>
      <span className="shrink-0 text-center font-mono text-sm tabular-nums text-neutral-600">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1">
        <p title={question.content} className="line-clamp-2 [overflow-wrap:anywhere] font-medium text-neutral-900">
          {question.content}
        </p>
        <QuestionLessonLabel question={question} className="mt-1 block truncate text-xs text-neutral-500" />
        {!isAllowed && (
          <p role="alert" className="mt-0.5 flex items-center gap-1 text-xs font-medium text-error-600">
            <WarningCircle size={13} weight="fill" className="shrink-0 text-error-600" />
            <span>Không dùng được cho quiz giữa video</span>
          </p>
        )}
      </div>
      <div className="col-span-3 row-start-2 flex flex-wrap gap-2 md:col-span-1 md:row-auto md:grid md:grid-cols-[8rem_6rem] md:justify-items-center">
        <QuestionTypeBadge type={question.type} showIcon={false} />
        {question.difficulty && <DifficultyBadge difficulty={question.difficulty} showIcon={false} />}
      </div>
      <button
        type="button"
        onClick={() => onRemove(question.id)}
        aria-label={`Gỡ câu hỏi ${index + 1} khỏi bài tập`}
        title="Gỡ câu hỏi khỏi bài tập"
        className="col-start-4 row-start-1 flex size-9 md:col-start-5 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-500 transition hover:bg-rose-50 hover:text-rose-600"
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
    <div className="min-w-0 space-y-4 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <h2 className="text-base font-semibold text-neutral-900">2. Danh sách câu hỏi</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-neutral-600">
            <span className="font-semibold text-neutral-900">Tổng cộng: {questions.length} câu</span>
            <span>Trắc nghiệm: {choiceCount}</span>
            <span>Tự luận: {essayCount}</span>
            <span>Điểm đạt: {Number.isFinite(passingScore) ? `${passingScore}%` : "—"}</span>
          </div>
        </div>
        <Button
          variant="outlined"
          size="sm"
          onClick={onOpenPicker}
          leftIcon={<Plus size={14} weight="bold" />}
          className="min-h-10 whitespace-nowrap rounded-lg px-3 text-sm font-medium"
        >
          Chọn câu hỏi từ Ngân hàng
        </Button>
      </div>

      {!allowedTypes.includes("essay") && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          Quiz giữa video chỉ nhận câu hỏi đơn lựa chọn và đúng / sai.
        </p>
      )}

      {questions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-neutral-300 bg-neutral-50 px-6 py-10 text-center">
          <p className="text-sm font-semibold text-neutral-800">Bài tập chưa có câu hỏi nào</p>
          <p className="max-w-md text-xs text-neutral-500">
            Chọn câu hỏi từ ngân hàng để bắt đầu tạo bài tập.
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
          <p className="text-xs leading-5 text-neutral-600">
            Kéo tay nắm để sắp xếp hoặc nhấn phím cách, dùng phím mũi tên rồi nhấn phím cách để thả.
          </p>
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
