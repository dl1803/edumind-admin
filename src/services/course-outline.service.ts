import { isAxiosError } from "axios";
import type { Chapter, Course, Lesson } from "@/types/course.types";
import { apiClient } from "./api-client";

// Chỉ tồn tại trong một lần mở form. ID đã nhận vẫn dùng được khi thử lại.
export interface CourseSaveSession {
  courseId?: string;
  baseline?: Course;
  ids: Map<string, string>;
  reorderPending?: boolean;
  creating?: boolean;
  uploaded?: File;
}

const multipart = { headers: { "Content-Type": "multipart/form-data" } };

function structure(chapters: Chapter[]) {
  return chapters.map(({ id, title, order, lessons }) => ({
    id, title, order, lessons: lessons.map(({ id, title, order }) => ({ id, title, order })),
  }));
}

function sameStructure(a: Chapter[], b: Chapter[]) {
  return JSON.stringify(structure(a)) === JSON.stringify(structure(b));
}

function sameMembers(a: Chapter[], b: Chapter[]) {
  const byId = (items: Chapter[]) => items.map(ch => ({
    id: ch.id, title: ch.title,
    lessons: ch.lessons.map(l => [l.id, l.title]).sort(),
  })).sort((left, right) => left.id.localeCompare(right.id));
  return JSON.stringify(byId(a)) === JSON.stringify(byId(b));
}

export function checkBaseline(base: Course, current: Course, reorderPending = false) {
  if (!base.chapters || !current.chapters || base.id !== current.id) {
    throw new Error("Không đọc được đầy đủ đề cương. Vui lòng kiểm tra lại trước khi lưu.");
  }
  const fields = ["title", "description", "status", "categoryId", "instructorId", "priceVnd"] as const;
  if (fields.some(key => current[key] !== base[key]) ||
      (base.updatedAt && current.updatedAt && base.updatedAt !== current.updatedAt) ||
      !(reorderPending
        ? sameMembers(base.chapters, current.chapters)
        : sameStructure(base.chapters, current.chapters))) {
    throw new Error("Khóa học đã thay đổi ở nơi khác. Hãy đối chiếu với bản mới trước khi lưu lại.");
  }
}

function positions(chapters: Chapter[]) {
  return chapters.map(({ id, lessons }, order) => ({
    id, order, lessons: lessons.map(({ id }, order) => ({ id, order })),
  }));
}

function resolveIds(chapters: Chapter[], ids: Map<string, string>) {
  return chapters.map((chapter, order) => ({
    ...chapter, order, id: ids.get(chapter.id) ?? chapter.id,
    lessons: chapter.lessons.map((lesson, order) => ({
      ...lesson, order, id: ids.get(lesson.id) ?? lesson.id,
    })),
  }));
}

async function createItem(url: string, body: FormData | { title: string; order: number }) {
  const { data } = await apiClient.post(url, body, body instanceof FormData ? multipart : undefined);
  const id = data?.id ?? data?.data?.id;
  if (!id || typeof id !== "string" || /^(chap|les)-/.test(id)) {
    throw new Error("Máy chủ chưa trả mã của mục vừa tạo. Hãy kiểm tra lại đề cương.");
  }
  return id;
}

function lessonData(lesson: Lesson, previous?: Lesson) {
  const body = new FormData();
  if (previous?.title !== lesson.title) body.set("title", lesson.title);
  if (!previous) body.set("order", String(lesson.order));
  const nextDesc = (lesson.description ?? "").trim();
  const prevDesc = (previous?.description ?? "").trim();
  if (nextDesc !== prevDesc) {
    body.set("description", nextDesc);
  }
  if (lesson.isPreview !== undefined && lesson.isPreview !== previous?.isPreview) {
    body.set("is_trial_allowed", String(lesson.isPreview));
  }
  return body;
}

export async function syncOutline(
  session: CourseSaveSession,
  current: Course,
  chapters: Chapter[],
  read: (id: string) => Promise<Course>
) {
  const operation = { step: "đồng bộ đề cương" };
  try {
    return await applyChanges(session, current, chapters, read, operation);
  } catch (error) {
    const message = isAxiosError(error) ? error.response?.data?.error?.message : undefined;
    const reason = message || (error instanceof Error ? error.message : "Vui lòng thử lại.");
    throw new Error(`Không thể ${operation.step}. ${reason}`);
  }
}

async function applyChanges(
  session: CourseSaveSession,
  current: Course,
  chapters: Chapter[],
  read: (id: string) => Promise<Course>,
  operation: { step: string }
) {
  const desired = resolveIds(chapters, session.ids);
  const existing = current.chapters!;
  const reordered = session.reorderPending ||
    JSON.stringify(positions(existing)) !== JSON.stringify(positions(desired));
  if (!reordered) {
    // Một số khóa cũ đánh số từ 1. Đổi tên không được đánh số lại.
    desired.forEach((chapter, i) => {
      chapter.order = existing[i].order;
      chapter.lessons.forEach((lesson, j) => { lesson.order = existing[i].lessons[j].order; });
    });
    if (sameStructure(existing, desired)) return current;
  }

  // Chỉ ghi nhận thao tác đã được máy chủ xác nhận để có thể lưu tiếp sau lỗi.
  const progress = existing.map(ch => ({ ...ch, lessons: [...ch.lessons] }));
  const checkpoint = { ...current, chapters: progress };
  const record = () => {
    checkpoint.updatedAt = "";
    session.baseline = checkpoint;
    if (reordered) session.reorderPending = true;
  };

  for (const chapter of desired) {
    let saved = progress.find(item => item.id === chapter.id);
    if (!saved) {
      if (!chapter.id.startsWith("chap-")) throw new Error("Không tìm thấy chương trong bản gốc.");
      operation.step = "tạo chương";
      const id = await createItem(`/admin/courses/${current.id}/chapters`, {
        title: chapter.title, order: chapter.order,
      });
      session.ids.set(chapter.id, id);
      chapter.id = id;
      saved = { ...chapter, lessons: [] };
      progress.push(saved);
      record();
    } else if (saved.title !== chapter.title) {
      operation.step = "sửa tên chương";
      await apiClient.put(`/admin/chapters/${chapter.id}`, { title: chapter.title });
      saved.title = chapter.title;
      record();
    }

    for (const lesson of chapter.lessons) {
      const index = saved.lessons.findIndex(item => item.id === lesson.id);
      const previous = saved.lessons[index];
      const body = lessonData(lesson, previous);
      if (!previous) {
        if (!lesson.id.startsWith("les-")) throw new Error("Không tìm thấy bài giảng trong bản gốc.");
        operation.step = "tạo bài giảng";
        const id = await createItem(`/admin/chapters/${chapter.id}/lessons`, body);
        session.ids.set(lesson.id, id);
        lesson.id = id;
        saved.lessons.push(lesson);
        record();
      } else if (body.has("title") || body.has("description") || body.has("is_trial_allowed")) {
        operation.step = "sửa bài giảng";
        await apiClient.put(`/admin/lessons/${lesson.id}`, body, multipart);
        saved.lessons[index] = { ...lesson, order: previous.order };
        record();
      }
    }
  }

  for (const original of existing) {
    const chapter = desired.find(item => item.id === original.id);
    if (!chapter) {
      operation.step = "xóa chương";
      await apiClient.delete(`/admin/chapters/${original.id}`);
      progress.splice(progress.findIndex(item => item.id === original.id), 1);
      record();
      continue;
    }
    for (const lesson of original.lessons) {
      if (chapter.lessons.some(item => item.id === lesson.id)) continue;
      operation.step = "xóa bài giảng";
      await apiClient.delete(`/admin/lessons/${lesson.id}`);
      const saved = progress.find(item => item.id === original.id)!;
      saved.lessons = saved.lessons.filter(item => item.id !== lesson.id);
      record();
    }
  }

  if (desired.length && reordered) {
    operation.step = "lưu thứ tự chương và bài";
    session.reorderPending = true;
    await apiClient.put(`/admin/courses/${current.id}/reorder`, { chapters: positions(desired) });
  }
  session.baseline = { ...current, chapters: desired, updatedAt: "" };
  operation.step = "kiểm tra đề cương";
  const verified = await read(current.id);
  if (!verified.chapters || !sameStructure(verified.chapters, desired)) {
    throw new Error("Đề cương trên máy chủ chưa khớp với bản vừa lưu. Hãy kiểm tra lại thứ tự chương và bài.");
  }
  checkBaseline(session.baseline, verified);
  session.reorderPending = false;
  session.baseline = verified;
  return verified;
}
