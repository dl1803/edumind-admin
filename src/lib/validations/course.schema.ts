import { z } from "zod";
import type { Chapter } from "@/types/course.types";

export function coverError(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Chọn ảnh JPG, PNG hoặc WebP.";
  }
  if (!file.size) return "Tệp ảnh trống. Vui lòng chọn ảnh khác.";
  if (file.size > 5 * 1024 * 1024) return "Ảnh vượt quá 5 MB. Vui lòng chọn ảnh nhỏ hơn.";
}

export function publicationIssue(chapters: Chapter[]) {
  const lessons = chapters.flatMap(chapter => chapter.lessons);
  if (!lessons.length) return "Khóa học cần ít nhất một chương có bài giảng.";
  const blocked = lessons.find(lesson =>
    lesson.id.startsWith("les-new-") ||
    (lesson.pipelineStatus && !["READY", "COMPLETED"].includes(lesson.pipelineStatus))
  );
  if (blocked) return `Video của bài “${blocked.title}” chưa sẵn sàng.`;
}


export const courseStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const courseFilterSchema = z.object({
  search: z.string().optional(),
  status: z.union([courseStatusSchema, z.literal("")]).optional(),
  categoryId: z.string().optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
  sortBy: z.string().optional(),
  sortDir: z.enum(["asc", "desc"]).optional(),
});

export type CourseFilterValues = z.infer<typeof courseFilterSchema>;

export const lessonSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, "Tiêu đề bài giảng không được để trống").min(2, "Tiêu đề cần ít nhất 2 ký tự").max(200, "Tiêu đề tối đa 200 ký tự"),
  description: z.string().trim().max(5000, "Mô tả bài giảng tối đa 5.000 ký tự").optional(),
  durationSeconds: z.number().optional(),
  videoUrl: z.string().optional(),
  pipelineStatus: z.enum(["READY", "COMPLETED", "PROCESSING", "FAILED"]).optional(),
  isPreview: z.boolean().optional(),
  order: z.number().default(0),
});

export const chapterSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, "Tên chương không được để trống").min(2, "Tên chương cần ít nhất 2 ký tự").max(255, "Tên chương tối đa 255 ký tự"),
  order: z.number().default(0),
  lessons: z.array(lessonSchema).default([]),
});

export const courseFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Tên khóa học phải có ít nhất 5 ký tự")
    .max(200, "Tên khóa học không vượt quá 200 ký tự"),
  shortDescription: z
    .string()
    .trim()
    .max(255, "Mô tả ngắn tối đa 255 ký tự")
    .optional()
    .default(""),
  description: z
    .string()
    .trim()
    .min(10, "Mô tả chi tiết khóa học phải có ít nhất 10 ký tự")
    .max(10000, "Mô tả chi tiết tối đa 10.000 ký tự"),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục khóa học"),
  instructorId: z.string().min(1, "Vui lòng chọn giảng viên phụ trách"),
  priceVnd: z.coerce
    .number({ invalid_type_error: "Giá bán phải là số nguyên ≥ 0" })
    .int("Giá bán phải là số nguyên")
    .min(0, "Giá bán không được âm (nhập 0 nếu miễn phí)"),
  thumbnailUrl: z.string().optional().default(""),
  status: courseStatusSchema.default("DRAFT"),
  chapters: z.array(chapterSchema).default([]),
});

export type CourseFormSchemaType = z.infer<typeof courseFormSchema>;
