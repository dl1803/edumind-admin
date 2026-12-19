import React, { useCallback, useState } from "react";
import { ExtendedChapter, ExtendedLesson } from "@/hooks/useCourse";
import { CourseLessonDrawer } from "./CourseLessonDrawer";
import { StatusText } from "@/components/ui/StatusText";
import { CaretRight, Eye, FolderSimplePlus, Sparkle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

const columns = "lg:grid lg:grid-cols-[4rem_minmax(0,1fr)_6rem_6rem_12rem_1.5rem] lg:items-center lg:gap-3";
const statusLabels = {
  READY: "Vector Index Sẵn sàng",
  COMPLETED: "Hoàn tất",
  PROCESSING: "Đang xử lý AI",
  FAILED: "Xử lý thất bại",
};

interface CourseOutlineReadOnlyProps {
  chapters?: ExtendedChapter[];
  onAddChapter?: () => void;
}

export function CourseOutlineReadOnly({
  chapters = [],
  onAddChapter,
}: CourseOutlineReadOnlyProps) {
  const [selectedLesson, setSelectedLesson] = useState<{
    lesson: ExtendedLesson;
    chapterTitle: string;
    chapterOrder: number;
    lessonOrder: number;
  } | null>(null);

  const [expandedChapterIds, setExpandedChapterIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    chapters.forEach((c) => {
      initial[c.id] = true;
    });
    return initial;
  });

  const toggleChapter = (chapterId: string) => {
    setExpandedChapterIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };


  const closeLesson = useCallback(() => setSelectedLesson(null), []);

  if (chapters.length === 0) {
    return (
      <div className="space-y-3 rounded-xl border border-neutral-200 bg-white px-4 py-12 text-center">
        <FolderSimplePlus size={32} aria-hidden="true" className="mx-auto text-primary-700" />
        <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">Chưa có đề cương bài giảng</h2>
        <p className="text-sm leading-[22px] text-neutral-600">
          Khóa học này hiện chưa được thiết lập chương và bài học.
        </p>
        {onAddChapter && (
          <button
            type="button"
            onClick={onAddChapter}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800 active:bg-primary-900"
          >
            <FolderSimplePlus size={16} aria-hidden="true" />
            <span>Thêm chương học đầu tiên</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-[22px] text-neutral-900 [overflow-wrap:anywhere] sm:p-6">
      <h2 className="text-lg font-semibold leading-[26px]">Cấu trúc bài giảng</h2>
      {!onAddChapter && (
        <p className="text-xs leading-[18px] text-neutral-600">
          Chỉ xem. Chọn một bài học để xem chi tiết. Để thay đổi cấu trúc, chọn Chỉnh sửa thông tin.
        </p>
      )}
      <div className="divide-y divide-neutral-200 overflow-hidden rounded-lg border border-neutral-200">
        <div aria-hidden="true" className={cn(columns, "hidden bg-neutral-50 p-3 text-[13px] font-semibold leading-5 text-neutral-700")}>
          <span>Thứ tự</span>
          <span>Tên bài học</span>
          <span>Thời lượng</span>
          <span>Học thử</span>
          <span>Video &amp; đồng bộ AI</span>
        </div>
        {chapters.map((chapter, cIdx) => {
          const isExpanded = expandedChapterIds[chapter.id] ?? true;
          const lessonList = chapter.lessons || [];
          const chapterNumber = cIdx + 1;

          return (
            <div key={chapter.id} className="divide-y divide-neutral-200">
              <h3>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleChapter(chapter.id)}
                  className="flex min-h-12 w-full items-center gap-2 bg-neutral-50 p-3 text-left hover:bg-neutral-100 focus-visible:-outline-offset-2 focus-visible:outline-primary-700"
                >
                  <CaretRight
                    size={16}
                    aria-hidden="true"
                    className={cn("shrink-0 text-neutral-600 motion-safe:transition-transform", isExpanded && "rotate-90")}
                  />
                  <span className="font-medium">{chapter.title}</span>
                  <span className="shrink-0 text-xs leading-[18px] text-neutral-600">{lessonList.length} bài học</span>
                </button>
              </h3>
              {isExpanded && (lessonList.length === 0 ? (
                <p className="p-4 text-center text-neutral-600">Chưa có bài học nào trong chương này</p>
              ) : (
                lessonList.map((lesson, lIdx) => {
                  const lessonNumber = lIdx + 1;
                  const preview = lesson.isPreview ?? lesson.isFreeTrial;
                  const status = lesson.pipelineStatus;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        event.currentTarget.focus({ preventScroll: true });
                        setSelectedLesson({
                          lesson,
                          chapterTitle: chapter.title,
                          chapterOrder: chapterNumber,
                          lessonOrder: lessonNumber,
                        });
                      }}
                      className={cn(columns, "group flex min-h-12 w-full flex-wrap items-center gap-2 p-3 text-left hover:bg-primary-50 focus-visible:-outline-offset-2 focus-visible:outline-primary-700")}
                    >
                      <span className="tabular-nums text-neutral-600">{chapterNumber}.{lessonNumber}</span>
                      <span className="font-medium group-hover:text-primary-700 max-lg:basis-3/4">{lesson.title}</span>
                      <span className="font-mono text-[13px] leading-5 text-neutral-700">
                        <span className="sr-only">Thời lượng </span>
                        {lesson.durationSeconds != null
                          ? `${Math.floor(lesson.durationSeconds / 60)}:${String(lesson.durationSeconds % 60).padStart(2, "0")}`
                          : "—"}
                      </span>
                      <span>
                        {preview ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-primary-100 px-2 py-1 text-xs font-medium leading-[18px] text-primary-800">
                            <Sparkle size={16} aria-hidden="true" /> Học thử
                          </span>
                        ) : (
                          <span className="text-xs leading-[18px] text-neutral-600">
                            <span className="sr-only">Học thử </span>
                            {preview === false ? "Không" : "—"}
                          </span>
                        )}
                      </span>
                      <span>
                        <span className="sr-only">Video và đồng bộ AI </span>
                        {status ? (
                          <StatusText
                            status={status}
                            labelOverride={statusLabels[status]}
                            className={cn(
                              "gap-1 whitespace-normal rounded-md px-2 py-1 leading-[18px] [&_svg]:shrink-0 [&_svg]:text-current",
                              status === "FAILED" ? "bg-error-100 text-error-700"
                                : status === "PROCESSING" ? "bg-warning-100 text-warning-700"
                                : "bg-success-100 text-success-700"
                            )}
                          />
                        ) : (
                          <span className="text-xs leading-[18px] text-neutral-600">Chưa có trạng thái</span>
                        )}
                      </span>
                      <Eye size={20} aria-hidden="true" className="ml-auto text-neutral-600 group-hover:text-primary-700" />
                    </button>
                  );
                })
              ))}
            </div>
          );
        })}
      </div>

      {onAddChapter && (
        <button
          type="button"
          onClick={onAddChapter}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 text-sm font-medium text-primary-700 hover:bg-primary-50"
        >
          <FolderSimplePlus size={16} aria-hidden="true" />
          <span>+ Thêm chương học mới</span>
        </button>
      )}

      <CourseLessonDrawer
        open={Boolean(selectedLesson)}
        lesson={selectedLesson?.lesson || null}
        chapterTitle={selectedLesson?.chapterTitle}
        chapterOrder={selectedLesson?.chapterOrder}
        lessonOrder={selectedLesson?.lessonOrder}
        onClose={closeLesson}
      />
    </section>
  );
}
