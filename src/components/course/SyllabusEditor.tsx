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
import { DotsSixVertical, Trash, Plus, PencilSimple } from "@phosphor-icons/react";
import type { FieldErrors } from "react-hook-form";
import type { CourseFormSchemaType } from "@/lib/validations/course.schema";

const rowClass = "grid min-w-0 grid-cols-[2.5rem_minmax(0,1fr)_auto_2.5rem] items-center gap-1 border-b border-neutral-200 p-2 sm:grid-cols-[2.5rem_5.5rem_minmax(0,1fr)_5.5rem_2.5rem] sm:gap-2";
const titleClass = "col-span-full row-start-2 min-w-0 sm:col-[3/4] sm:row-start-1";
const detailClass = "col-start-3 row-start-1 justify-self-end text-xs leading-[18px] sm:col-start-4 sm:justify-self-center";
const handleClass = "col-start-1 row-start-1 grid size-10 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-neutral-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-primary-700 active:cursor-grabbing";
const deleteClass = "col-start-4 row-start-1 grid size-10 sm:col-start-5 shrink-0 place-items-center rounded-lg text-error-700 hover:bg-error-100 focus-visible:outline-error-700";
const modalActions = "flex flex-wrap justify-end gap-2 pt-2 [&_button]:h-10 [&_button]:rounded-lg";

type TitleFieldProps = Pick<React.ComponentProps<"textarea">,
  "id" | "aria-label" | "aria-invalid" | "aria-describedby" | "placeholder" | "autoFocus"
> & {
  value: string;
  onTitleChange: (title: string) => void;
  isChapter?: boolean;
};

function TitleField({ value, onTitleChange, isChapter, ...props }: TitleFieldProps) {
  const sizing = `min-h-10 whitespace-pre-wrap rounded-lg border py-2 pl-3 text-sm leading-[22px] [overflow-wrap:anywhere] ${isChapter ? "pr-8 font-medium" : "pr-3"}`;

  return (
    <div className="relative">
      {/* Đo chiều cao theo đúng độ rộng và kiểu chữ của ô nhập, kể cả khi đổi kích thước màn hình. */}
      <div aria-hidden="true" className={`invisible ${sizing}`}>{value || props.placeholder}</div>
      <textarea
        {...props}
        rows={1}
        value={value}
        onChange={(event) => onTitleChange(event.target.value.replace(/[\r\n]+/g, " "))}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault();
        }}
        className={`absolute inset-0 h-full w-full resize-none overflow-hidden border-neutral-300 bg-white text-neutral-900 hover:border-primary-400 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-600 ${sizing}`}
      />
      {isChapter && <PencilSimple size={16} aria-hidden="true" className="pointer-events-none absolute right-2 top-3 text-neutral-600" />}
    </div>
  );
}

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
  onEdit: () => void;
  onDelete: () => void;
}

const SortableLessonItem: React.FC<SortableLessonItemProps> = ({
  lesson,
  error,
  chapterIndex,
  index,
  onUpdateTitle,
  onEdit,
  onDelete,
}) => {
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
      className={`${rowClass} bg-white`}
    >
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
      <span className="col-start-2 row-start-1 text-sm tabular-nums sm:pl-4 text-neutral-600">
        {chapterIndex + 1}.{index + 1}
      </span>
      <div className={titleClass}>
        <TitleField
          value={lesson.title}
          onTitleChange={onUpdateTitle}
          aria-label={`Tên bài giảng ${chapterIndex + 1}.${index + 1}`}
          aria-invalid={!!error}
          aria-describedby={error ? `lesson-error-${lesson.id}` : undefined}
          placeholder="Nhập tên bài giảng..."
        />
        {error && <p id={`lesson-error-${lesson.id}`} className="mt-1 text-xs leading-[18px] text-error-700">{error}</p>}
      </div>
      {lesson.isPreview && (
        <span className={`${detailClass} rounded-md bg-primary-100 px-2 py-1 font-medium text-primary-800`}>
          Học thử
        </span>
      )}
      <div className="col-start-4 row-start-1 flex shrink-0 items-center sm:col-start-5">
        <button
          type="button"
          onClick={onEdit}
          className="grid size-9 place-items-center rounded-lg text-neutral-600 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-primary-700"
          aria-label={`Sửa chi tiết bài giảng ${chapterIndex + 1}.${index + 1}`}
          title="Sửa mô tả và thiết lập học thử"
        >
          <PencilSimple size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="grid size-9 place-items-center rounded-lg text-error-700 hover:bg-error-100 focus-visible:outline-error-700"
          aria-label={`Xóa bài giảng ${chapterIndex + 1}.${index + 1}`}
          title="Xóa bài giảng"
        >
          <Trash size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

interface LessonDetailsUpdate {
  title: string;
  description: string;
  isPreview: boolean;
}

interface SortableChapterItemProps {
  error?: string;
  lessonErrors?: FieldErrors<Chapter>["lessons"];
  chapter: Chapter;
  chapterIndex: number;
  onUpdateTitle: (title: string) => void;
  onDeleteChapter: () => void;
  onAddLesson: (title: string, isPreview: boolean, description: string) => void;
  onUpdateLessonTitle: (lessonIndex: number, title: string) => void;
  onUpdateLessonDetails: (lessonIndex: number, details: LessonDetailsUpdate) => void;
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
  onUpdateLessonDetails,
  onDeleteLesson,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: chapter.id,
  });

  const [isAddingLesson, setIsAddingLesson] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [newLessonDescription, setNewLessonDescription] = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const [editingLessonIndex, setEditingLessonIndex] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editIsPreview, setEditIsPreview] = useState(false);

  const openEditLesson = (lessonIndex: number) => {
    const target = chapter.lessons[lessonIndex];
    if (!target) return;
    setEditingLessonIndex(lessonIndex);
    setEditTitle(target.title);
    setEditDescription(target.description ?? "");
    setEditIsPreview(Boolean(target.isPreview));
  };

  const handleSaveLessonEdit = () => {
    if (editingLessonIndex === null || !editTitle.trim()) return;
    onUpdateLessonDetails(editingLessonIndex, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      isPreview: editIsPreview,
    });
    setEditingLessonIndex(null);
  };

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleSaveLesson = () => {
    if (!newLessonTitle.trim()) return;
    onAddLesson(newLessonTitle.trim(), isPreview, newLessonDescription.trim());
    setNewLessonTitle("");
    setNewLessonDescription("");
    setIsPreview(false);
    setIsAddingLesson(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="rounded-xl border border-neutral-200 bg-white"
    >
      <div className={`${rowClass} rounded-t-xl bg-neutral-50`}>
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
        <span className="col-start-2 row-start-1 text-sm font-semibold leading-[22px] text-neutral-900">
          Chương {chapterIndex + 1}
        </span>
        <div className={titleClass}>
          <TitleField
            isChapter
            value={chapter.title}
            onTitleChange={onUpdateTitle}
            aria-label={`Tên chương ${chapterIndex + 1}`}
            aria-invalid={!!error}
            aria-describedby={error ? `chapter-error-${chapter.id}` : undefined}
            placeholder="Nhập tiêu đề chương học..."
          />
          {error && <p id={`chapter-error-${chapter.id}`} className="mt-1 text-xs leading-[18px] text-error-700">{error}</p>}
        </div>
        <span className={`${detailClass} text-neutral-600`}>{chapter.lessons.length} bài giảng</span>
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
                  onEdit={() => openEditLesson(lIdx)}
                  error={lessonErrors?.[lIdx]?.title?.message}
                  onDelete={() => onDeleteLesson(lesson.id)}
                />
              ))}
            </div>
          </SortableContext>
        )}

        <button
          type="button"
          onClick={() => setIsAddingLesson(true)}
          className="mx-1 mt-1 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-left text-sm font-medium text-primary-700 hover:bg-primary-50 focus-visible:outline-primary-700 sm:ml-12"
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
            <TitleField
              id={`lesson-title-${chapter.id}`}
              autoFocus
              value={newLessonTitle}
              onTitleChange={setNewLessonTitle}
              placeholder="Ví dụ: 1.1 Khởi tạo môi trường phát triển..."
            />
          </div>
          <div>
            <label htmlFor={`lesson-description-${chapter.id}`} className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Mô tả bài học (tùy chọn)
            </label>
            <textarea
              id={`lesson-description-${chapter.id}`}
              rows={3}
              maxLength={5000}
              value={newLessonDescription}
              onChange={(e) => setNewLessonDescription(e.target.value)}
              placeholder="Tóm tắt ngắn nội dung bài học..."
              className="block w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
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

      <Modal
        open={editingLessonIndex !== null}
        onClose={() => setEditingLessonIndex(null)}
        title={
          editingLessonIndex !== null
            ? `Chỉnh sửa bài giảng ${chapterIndex + 1}.${editingLessonIndex + 1}`
            : "Chỉnh sửa bài giảng"
        }
      >
        <div className="space-y-4 py-2">
          <div>
            <label htmlFor={`edit-lesson-title-${chapter.id}`} className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Tiêu đề bài giảng <span className="text-error-600">*</span>
            </label>
            <TitleField
              id={`edit-lesson-title-${chapter.id}`}
              autoFocus
              value={editTitle}
              onTitleChange={setEditTitle}
              placeholder="Nhập tiêu đề bài giảng..."
            />
          </div>
          <div>
            <label htmlFor={`edit-lesson-description-${chapter.id}`} className="mb-2 block text-[13px] font-medium leading-5 text-neutral-700">
              Mô tả bài học (tùy chọn)
            </label>
            <textarea
              id={`edit-lesson-description-${chapter.id}`}
              rows={4}
              maxLength={5000}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Nhập nội dung giới thiệu chung cho bài học..."
              className="block w-full resize-y rounded-lg border border-neutral-300 px-3 py-2 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 focus:border-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-300"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`edit-preview-${chapter.id}`}
              checked={editIsPreview}
              onChange={(e) => setEditIsPreview(e.target.checked)}
              className="size-4 shrink-0 cursor-pointer accent-primary-700 focus-visible:outline-primary-700"
            />
            <label htmlFor={`edit-preview-${chapter.id}`} className="cursor-pointer text-sm leading-[22px] text-neutral-700">
              Cho phép học sinh xem trước miễn phí (Học thử)
            </label>
          </div>
          <div className={modalActions}>
            <Button variant="outlined" size="sm" className="border-neutral-300 text-neutral-700" onClick={() => setEditingLessonIndex(null)}>
              Hủy
            </Button>
            <Button size="sm" className="bg-none bg-primary-700 hover:bg-primary-800 active:bg-primary-900" onClick={handleSaveLessonEdit}>
              Lưu thay đổi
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
      id: `chap-new-${crypto.randomUUID()}`,
      title: "Tiêu đề chương mới",
      order: chapters.length,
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

  const handleUpdateLessonDetails = (
    chapterIndex: number,
    lessonIndex: number,
    details: LessonDetailsUpdate
  ) => {
    const updated = chapters.map((c, cIdx) => {
      if (cIdx !== chapterIndex) return c;
      return {
        ...c,
        lessons: c.lessons.map((l, lIdx) =>
          lIdx === lessonIndex
            ? {
                ...l,
                title: details.title,
                description: details.description,
                isPreview: details.isPreview,
              }
            : l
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

  const handleAddLesson = (chapterIndex: number, title: string, isPreview: boolean, description: string) => {
    const updated = chapters.map((c, cIdx) => {
      if (cIdx !== chapterIndex) return c;
      const newLesson: Lesson = {
        id: `les-new-${crypto.randomUUID()}`,
        title,
        description,
        isPreview,
        order: c.lessons.length,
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
    <div className="w-full min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 sm:p-6">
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
                  error={errors?.[index]?.title?.message}
                  lessonErrors={errors?.[index]?.lessons}
                  chapter={chapter}
                  chapterIndex={index}
                  onUpdateTitle={(title) => handleUpdateChapterTitle(index, title)}
                  onDeleteChapter={() => setChapterToDelete(index)}
                  onAddLesson={(title, isPrev, desc) => handleAddLesson(index, title, isPrev, desc)}
                  onUpdateLessonTitle={(lessonIndex, title) =>
                    handleUpdateLessonTitle(index, lessonIndex, title)
                  }
                  onUpdateLessonDetails={(lessonIndex, details) =>
                    handleUpdateLessonDetails(index, lessonIndex, details)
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
