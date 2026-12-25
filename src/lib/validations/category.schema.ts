import { z } from "zod";

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên danh mục không được để trống")
    .min(2, "Tên danh mục phải có ít nhất 2 ký tự")
    .max(150, "Tên danh mục không vượt quá 150 ký tự"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug đường dẫn không được để trống")
    .min(2, "Slug đường dẫn phải có ít nhất 2 ký tự")
    .max(150, "Đường dẫn tối đa 150 ký tự")
    .regex(/^[a-z0-9-]+$/, "Slug chỉ chứa chữ thường, số và dấu gạch ngang (-)"),
  description: z.string().trim().max(1000, "Mô tả tối đa 1000 ký tự").optional(),
  status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});

export const categoryRenameSchema = categoryFormSchema.extend({
  slug: z.literal(""),
});

export type CategoryFormSchemaType = z.infer<typeof categoryFormSchema>;
