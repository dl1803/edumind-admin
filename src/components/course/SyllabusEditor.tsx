"use client";

import React, { useState } from "react";
import { Chapter, Lesson } from "@/types/course.types";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { DotsSixVertical, Trash, Plus, PencilSimple } from "@phosphor-icons/react";
import type { FieldErrors } from "react-hook-form";
import type { CourseFormSchemaType } from "@/lib/validations/course.schema";

const handleClass = "grid size-10 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-neutral-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-primary-700 active:cursor-grabbing";
const deleteClass = "grid size-10 shrink-0 place-items-center rounded-lg text-error-700 hover:bg-error-100 focus-visible:outline-error-700";
const modalActions = "flex flex-wrap justify-end gap-2 pt-2 [&_button]:h-10 [&_button]:rounded-lg";

interface SyllabusEditorProps {
  errors?: FieldErrors<CourseFormSchemaType>["chapters"];
  chapters: Chapter[];
  onChange: (chapters: Chapter[]) => void;
}

interface SortableLessonItemProps {
  error?: string;
  lesson: Lesson;
  chapterIndex: number;
  index: number;
  onUpdateTitle: (title: string) => void;
  onDelete: () => void;
}

const SortableLessonItem: React.FC<SortableLessonItemProps> = ({
  lesson,
  error,
  chapterIndex,
  index,
  onUpdateTitle,
  onDelete,
}) => {
  const [title, setTitle] = useState(lesson.title);

  React.useEffect(() => {
    setTitle(lesson.title);
  }, [lesson.title]);

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: lesson.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex min-h-12 items-center border-b border-neutral-200 bg-white px-1 py-1 sm:gap-2 sm:pl-10 sm:pr-2"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className={handleClass}
          aria-label={`Sắp xếp bài giảng ${chapterIndex + 1}.${index + 1}`}
          title="Kéo thả sắp xếp thứ tự bài giảng"
        >
          <DotsSixVertical size={16} aria-hidden="true" />
        </button>
        <span className="shrink-0 text-sm tabular-nums text-neutral-600">
          {chapterIndex + 1}.{index + 1}
        </span>
        <div className="order-last min-w-0 basis-full sm:order-none sm:flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              onUpdateTitle(e.target.value);
            }}
            aria-label={`Tên bài giảng ${chapterIndex + 1}.${index + 1}`}
            aria-invalid={!!error}
            aria-describedby={error ? `lesson-error-${lesson.id}` : undefined}
            className="h-10 w-full rounded-lg border border-neutral-300 px-2 text-sm leading-[22px] text-neutral-900 hover:border-primary-400 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-600"
            placeholder="Nhập tên bài giảng..."
          />
          {error && <p id={`lesson-error-${lesson.id}`} className="mt-1 text-xs leading-[18px] text-error-700">{error}</p>}
        </div>
        {lesson.isPreview && (
          <span className="ml-auto shrink-0 rounded-md bg-primary-100 px-2 py-1 text-xs font-medium leading-[18px] text-primary-800">
            Học thử
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onDelete}
        className={deleteClass}
        title="Xóa bài giảng"
      >
        <Trash size={16} aria-hidden="true" />
      </button>
    </div>
  );
};

interface SortableChapterItemProps {
  error?: string;
  lessonErrors?: FieldErrors<Chapter>["lessons"];
  chapter: Chapter;
  chapterIndex: number;
  onUpdateTitle: (title: string) => void;
  onDeleteChapter: () => void;
  onAddLesson: (title: string, isPreview: boolean) => void;
  onUpdateLessonTitle: (lessonIndex: number, title: string) => void;
  onDeleteLesson: (lessonId: string) => void;
}

const SortableChapterItem: React.FC<SortableChapterItemProps> = ({
  chapter,
  error,
  lessonErrors,
  chapterIndex,
  onUpdateTitle,
  onDeleteChapter,
  onAddLesson,
  onUpdateLessonTitle,
  onDeleteLesson,
}) => {
  const [title, setTitle] = useState(chapter.title);

  React.useEffect(() => {
    setTitle(chapter.title);
  }, [chapter.title]);

  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: chapter.id,
  });

  const [isAddingLesson, setIsAddingLesson] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [isPreview, setIsPreview] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleSaveLesson = () => {
    if (!newLessonTitle.trim()) return;
    onAddLesson(newLessonTitle.trim(), isPreview);
    setNewLessonTitle("");
    setIsPreview(false);
    setIsAddingLesson(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-neutral-200 bg-white"
    >
      <div className="flex min-h-12 items-center rounded-t-xl border-b border-neutral-200 bg-neutral-50 px-1 py-1 sm:gap-2 sm:px-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1 sm:flex-nowrap sm:gap-2">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className={handleClass}
            aria-label={`Sắp xếp chương ${chapterIndex + 1}`}
            title="Kéo thả sắp xếp thứ tự chương"
          >
            <DotsSixVertical size={16} aria-hidden="true" />
          </button>
          <span className="shrink-0 text-sm font-semibold leading-[22px] text-neutral-900">
            Chương {chapterIndex + 1}
          </span>
          <div className="relative order-last min-w-0 basis-full sm:order-none sm:flex-1">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                onUpdateTitle(e.target.value);
              }}
              aria-label={`Tên chương ${chapterIndex + 1}`}
              aria-invalid={!!error}
              aria-describedby={error ? `chapter-error-${chapter.id}` : undefined}
              className="h-10 w-full rounded-lg border border-neutral-300 bg-white pl-2 pr-8 text-sm font-medium leading-[22px] text-neutral-900 hover:border-primary-400 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-600"
              placeholder="Nhập tiêu đề chương học..."
            />
            <PencilSimple size={16} aria-hidden="true" className="pointer-events-none absolute right-2 top-3 text-neutral-600" />
            {error && <p id={`chapter-error-${chapter.id}`} className="mt-1 text-xs leading-[18px] text-error-700">{error}</p>}
          </div>
          <span className="ml-auto shrink-0 text-xs leading-[18px] text-neutral-600">{chapter.lessons.length} bài giảng</span>
        </div>
        <button
          type="button"
          onClick={onDeleteChapter}
          className={deleteClass}
          title="Xóa chương này"
        >
          <Trash size={16} />
        </button>
      </div>

      <div className="pb-1">
        {chapter.lessons.length === 0 ? (
          <p className="px-3 pt-3 text-sm leading-[22px] text-neutral-600 sm:pl-12">Chưa có bài giảng nào trong chương này.</p>
        ) : (
          <SortableContext
            items={chapter.lessons.map((l) => l.id)}
            strategy={verticalListSortingStrategy}
          >
            <div>
              {chapter.lessons.map((lesson, lIdx) => (
                <SortableLessonItem
                  key={lesson.id}
                  lesson={lesson}
                  chapterIndex={chapterIndex}
                  index={lIdx}
                  onUpdateTitle={(newTitle) => onUpdateLessonTitle(lIdx, newTitle)}
                  error={lesson.title.trim() ? undefined : lessonErrors?.[lIdx]?.title?.message}
                  onDelete={() => onDeleteLesson(lesson.id)}
                />
              ))}
            </div>
          </SortableContext>
        )}

        <button
          type="button"
          onClick={() => setIsAddingLesson(true)}
          className="mx-1 mt-1 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-primary-700 hover:bg-primary-50 focus-visible:outline-primary-700 sm:ml-10"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Thêm bài giảng vào chương</span>
        </button>
      </div>

      <Modal
        open={isAddingLesson}
        onClose={() => setIsAddingLesson(false)}
        title={`Thêm bài giảng vào Chương ${chapterIndex + 1}`}
      >
        <div className="space-y-4 py-2">
          <div>
            <label htmlFor={`lesson-title-${chapter.id}`} className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Tiêu đề bài giảng <span className="text-error-600">*</span>
            </label>
            <Input
              id={`lesson-title-${chapter.id}`}
              autoFocus
              className="h-10 border-neutral-300 text-sm leading-[22px] focus:border-primary-700 focus:ring-primary-300"
              value={newLessonTitle}
              onChange={(e) => setNewLessonTitle(e.target.value)}
              placeholder="Ví dụ: 1.1 Khởi tạo môi trường phát triển..."
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`preview-${chapter.id}`}
              checked={isPreview}
              onChange={(e) => setIsPreview(e.target.checked)}
              className="size-4 shrink-0 cursor-pointer accent-primary-700 focus-visible:outline-primary-700"
            />
            <label htmlFor={`preview-${chapter.id}`} className="cursor-pointer text-sm leading-[22px] text-neutral-700">
              Cho phép học sinh xem trước miễn phí (Học thử)
            </label>
          </div>
          <div className={modalActions}>
            <Button variant="outlined" size="sm" className="border-neutral-300 text-neutral-700" onClick={() => setIsAddingLesson(false)}>
              Hủy
            </Button>
            <Button size="sm" className="bg-none bg-primary-700 hover:bg-primary-800 active:bg-primary-900" onClick={handleSaveLesson}>
              Lưu bài giảng
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const SyllabusEditor: React.FC<SyllabusEditorProps> = ({ chapters, onChange, errors }) => {
  const [chapterToDelete, setChapterToDelete] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    // Kéo thả sắp xếp Chương
    const activeChapterIdx = chapters.findIndex((c) => c.id === active.id);
    const overChapterIdx = chapters.findIndex((c) => c.id === over.id);
    if (activeChapterIdx !== -1 && overChapterIdx !== -1) {
      onChange(arrayMove(chapters, activeChapterIdx, overChapterIdx));
      return;
    }

    // Kéo thả sắp xếp Bài giảng trong cùng một Chương
    for (let cIdx = 0; cIdx < chapters.length; cIdx++) {
      const lessons = chapters[cIdx].lessons;
      const activeLessonIdx = lessons.findIndex((l) => l.id === active.id);
      const overLessonIdx = lessons.findIndex((l) => l.id === over.id);
      if (activeLessonIdx !== -1 && overLessonIdx !== -1) {
        const updatedChapters = [...chapters];
        updatedChapters[cIdx] = {
          ...chapters[cIdx],
          lessons: arrayMove(lessons, activeLessonIdx, overLessonIdx),
        };
        onChange(updatedChapters);
        return;
      }
    }
  };

  const handleAddChapter = () => {
    const newChap: Chapter = {
      id: `chap-${Date.now()}`,
      title: "Tiêu đề chương mới",
      order: chapters.length + 1,
      lessons: [],
    };
    onChange([...chapters, newChap]);
  };

  const handleUpdateChapterTitle = (index: number, newTitle: string) => {
    const updated = chapters.map((c, i) =>
      i === index ? { ...c, title: newTitle } : c
    );
    onChange(updated);
  };

  const handleUpdateLessonTitle = (
    chapterIndex: number,
    lessonIndex: number,
    newTitle: string
  ) => {
    const updated = chapters.map((c, cIdx) => {
      if (cIdx !== chapterIndex) return c;
      return {
        ...c,
        lessons: c.lessons.map((l, lIdx) =>
          lIdx === lessonIndex ? { ...l, title: newTitle } : l
        ),
      };
    });
    onChange(updated);
  };

  const confirmDeleteChapter = () => {
    if (chapterToDelete !== null) {
      onChange(chapters.filter((_, i) => i !== chapterToDelete));
      setChapterToDelete(null);
    }
  };

  const handleAddLesson = (chapterIndex: number, title: string, isPreview: boolean) => {
    const updated = chapters.map((c, cIdx) => {
      if (cIdx !== chapterIndex) return c;
      const newLesson: Lesson = {
        id: `les-${Date.now()}`,
        title,
        isPreview,
        order: c.lessons.length + 1,
      };
      return {
        ...c,
        lessons: [...c.lessons, newLesson],
      };
    });
    onChange(updated);
  };

  const handleDeleteLesson = (chapterIndex: number, lessonId: string) => {
    const updated = chapters.map((c, cIdx) => {
      if (cIdx !== chapterIndex) return c;
      return {
        ...c,
        lessons: c.lessons.filter((l) => l.id !== lessonId),
      };
    });
    onChange(updated);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 rounded-xl border border-neutral-200 bg-white p-3 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">
            Đề cương khóa học ({chapters.length} chương)
          </h2>
          <p className="mt-1 text-xs leading-[18px] text-neutral-600">
            Kéo tay nắm để sắp xếp chương và bài giảng, hoặc dùng phím cách và các phím mũi tên.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddChapter}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50 focus-visible:outline-primary-700"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Thêm chương mới</span>
        </button>
      </div>

      {chapters.length === 0 ? (
        <div className="space-y-4 rounded-xl border border-dashed border-neutral-300 px-3 py-8 text-center">
          <p className="text-sm leading-[22px] text-neutral-600">Khóa học chưa có chương nào.</p>
          <Button variant="outlined" size="sm" className="h-auto min-h-10 rounded-lg border-primary-700 px-2" onClick={handleAddChapter}>
            + Bắt đầu thêm Chương 1
          </Button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={chapters.map((c) => c.id)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-4">
              {chapters.map((chapter, index) => (
                <SortableChapterItem
                  key={chapter.id}
                  error={chapter.title.trim() ? undefined : errors?.[index]?.title?.message}
                  lessonErrors={errors?.[index]?.lessons}
                  chapter={chapter}
                  chapterIndex={index}
                  onUpdateTitle={(title) => handleUpdateChapterTitle(index, title)}
                  onDeleteChapter={() => setChapterToDelete(index)}
                  onAddLesson={(title, isPrev) => handleAddLesson(index, title, isPrev)}
                  onUpdateLessonTitle={(lessonIndex, title) =>
                    handleUpdateLessonTitle(index, lessonIndex, title)
                  }
                  onDeleteLesson={(lessonId) => handleDeleteLesson(index, lessonId)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <Modal
        open={chapterToDelete !== null}
        onClose={() => setChapterToDelete(null)}
        title="Xác nhận xóa chương học"
      >
        <div className="space-y-3 text-sm leading-[22px]">
          <p className="text-neutral-700">
            Bạn có chắc chắn muốn xóa chương này cùng toàn bộ các bài giảng bên trong?
          </p>
          <p className="font-medium text-error-700">Hành động này không thể hoàn tác.</p>
          <div className={modalActions}>
            <Button variant="outlined" size="sm" className="border-neutral-300 text-neutral-700" onClick={() => setChapterToDelete(null)}>
              Hủy
            </Button>
            <Button variant="destructive" size="sm" onClick={confirmDeleteChapter}>
              Xóa chương
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
