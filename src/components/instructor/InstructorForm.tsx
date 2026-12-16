"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, CaretRight, User } from "@phosphor-icons/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { TopBarContent } from "@/context/TopBarContext";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { useInstructor, useSaveInstructor } from "@/hooks/useInstructors";
import type { InstructorDetail } from "@/types/instructor.types";

const schema = z.object({
  name: z.string().trim().min(2, "Nhập ít nhất 2 ký tự cho họ tên.").max(100, "Họ tên tối đa 100 ký tự."),
  title: z.string().trim().min(2, "Vui lòng nhập học vị hoặc chuyên môn.").max(150, "Tối đa 150 ký tự."),
  email: z.string().trim().email("Email không hợp lệ.").or(z.literal("")),
  phone: z.string().trim().regex(/^(?:(?:0|\+84)[35789]\d{8})?$/, "Nhập số điện thoại Việt Nam hợp lệ."),
  bio: z.string().trim().max(2000, "Tiểu sử tối đa 2.000 ký tự."),
  is_active: z.boolean(),
});

const fields = [
  { key: "name", label: "Họ và tên", type: "text", max: 100 },
  { key: "title", label: "Học vị / Chuyên môn", type: "text", max: 150 },
  { key: "email", label: "Email liên hệ", type: "email", max: 254 },
  { key: "phone", label: "Số điện thoại", type: "tel", max: 20 },
] as const;

const inputStyle = "mt-2 w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm font-normal leading-[22px] text-neutral-900 outline-none focus:border-primary-600 focus:ring-[3px] focus:ring-primary-700/15";
const card = "space-y-5 rounded-xl border border-neutral-200 bg-white p-6";
const mock = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export function InstructorForm({ id }: { id?: string }) {
  const { data, isError, refetch } = useInstructor(id);
  if (id && !data) {
    return (
      <div className={card}>
        {isError ? (
          <p role="alert">
            Không thể tải hồ sơ giảng viên.
            <button className="ml-2 font-medium text-primary-700" onClick={() => refetch()}>Thử lại</button>
          </p>
        ) : <p role="status">Đang tải hồ sơ giảng viên…</p>}
        <Link className="block font-medium text-primary-700" href="/instructors">Về danh sách giảng viên</Link>
      </div>
    );
  }
  return <ProfileEditor key={id} profile={data} />;
}

function ProfileEditor({ profile }: { profile?: InstructorDetail }) {
  const router = useRouter();
  const save = useSaveInstructor(profile?.id);
  const [avatar, setAvatar] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [avatarError, setAvatarError] = useState("");
  const { register, handleSubmit, watch, setValue, formState: { errors, dirtyFields, isDirty } } =
    useForm<z.infer<typeof schema>>({
      resolver: zodResolver(schema),
      defaultValues: {
        name: profile?.name ?? "",
        title: profile?.title ?? "",
        email: profile?.email ?? "",
        phone: profile?.phone ?? "",
        bio: profile?.bio ?? "",
        is_active: profile?.is_active ?? true,
      },
    });

  useEffect(() => {
    if (!avatar) return;
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const selectPhoto = (file?: File) => {
    if (!file) return;
    const error = !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      ? "Vui lòng chọn ảnh JPG, PNG hoặc WebP."
      : file.size > 3 * 1024 * 1024 ? "Ảnh vượt quá 3 MB." : "";
    setAvatarError(error);
    setAvatar(error ? undefined : file);
    setPreview(undefined);
  };

  const submit = handleSubmit(values => {
    if (mock || save.isPending || avatarError) return;
    const form = new FormData();
    for (const key of Object.keys(values) as (keyof typeof values)[]) {
      if (profile ? dirtyFields[key] : values[key] !== "") form.set(key, String(values[key]));
    }
    if (avatar) form.set("avatar", avatar);
    save.mutate(form, { onSuccess: () => router.push("/instructors") });
  });

  const photo = preview || profile?.avatar_url;
  const message = isAxiosError(save.error) && save.error.response?.data?.error?.message;
  const heading = profile ? "Chỉnh sửa hồ sơ" : "Thêm giảng viên mới";

  return (
    <form id="instructor-profile" noValidate onSubmit={submit} className="mx-auto max-w-5xl space-y-6 text-sm leading-[22px] text-neutral-900">
      <TopBarContent
        breadcrumb={
          <>
            <Link className="text-neutral-500 hover:text-primary-700" href="/instructors">Giảng viên</Link>
            <CaretRight size={16} className="text-neutral-400" />
            <h1 className="truncate text-xl font-semibold leading-7">{heading}</h1>
          </>
        }
        actions={
          <div className="flex items-center gap-3 text-sm font-medium leading-[22px]">
            <button type="button" disabled={save.isPending} onClick={() => router.push("/instructors")}
              className="h-10 rounded-lg border border-neutral-200 px-4 hover:bg-neutral-50">Hủy</button>
            <button type="submit" form="instructor-profile"
              disabled={mock || save.isPending || Boolean(avatarError) || Boolean(profile && !isDirty && !avatar)}
              className="grad-nebula h-10 rounded-lg px-5 text-white disabled:opacity-50">
              {save.isPending ? "Đang lưu…" : "Lưu hồ sơ"}
            </button>
          </div>
        }
      />
      {mock && <p role="status">Đang xem dữ liệu mẫu. Chức năng lưu hồ sơ chỉ khả dụng khi kết nối máy chủ.</p>}
      {save.isError && <p role="alert" className="rounded-lg bg-error-100 p-4 text-error-700">
        {typeof message === "string" ? message : "Không thể lưu hồ sơ. Vui lòng kiểm tra thông tin và thử lại."}
      </p>}
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <section className={card}>
          <h2 className="text-base font-semibold">Ảnh đại diện</h2>
          <label className="group relative mx-auto grid size-[120px] cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-dashed border-neutral-300 bg-neutral-50 focus-within:ring-2 focus-within:ring-primary-600">
            {photo ? <Image src={photo} unoptimized fill alt="Ảnh đại diện" className="object-cover" /> : <User size={48} className="text-neutral-400" />}
            <span className="absolute inset-0 grid place-items-center bg-neutral-900/50 text-white opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
              <Camera size={28} />
            </span>
            <input type="file" aria-label="Chọn ảnh đại diện" accept="image/jpeg,image/png,image/webp" className="sr-only"
              onChange={event => { selectPhoto(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          <p className="text-center text-xs leading-[18px] text-neutral-500">JPG, PNG hoặc WebP, tối đa 3 MB</p>
          {avatarError && (
            <div role="alert" className="text-error-700">
              {avatarError}
              <button type="button" className="ml-2 font-medium underline" onClick={() => setAvatarError("")}>
                Bỏ qua ảnh này
              </button>
            </div>
          )}
          <div className="space-y-2 border-t border-neutral-200 pt-5">
            <p className="font-medium">Trạng thái cộng tác</p>
            <SelectDropdown fullWidth size="lg" title="Trạng thái cộng tác"
              value={String(watch("is_active"))}
              options={[{ value: "true", label: "Đang cộng tác" }, { value: "false", label: "Tạm ngưng" }]}
              onChange={value => setValue("is_active", value === "true", { shouldDirty: true })} />
          </div>
        </section>
        <section className={card + " lg:col-span-2"}>
          <h2 className="text-base font-semibold">Thông tin giảng viên</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map(({ key, label, max, type }) => (
              <label key={key} className="font-medium">
                {label}{(key === "name" || key === "title") && <span className="text-error-600"> *</span>}
                <input {...register(key)} type={type} maxLength={max} aria-invalid={!!errors[key]} className={inputStyle + " h-11"} />
                {errors[key] && <span role="alert" className="mt-1 block text-xs leading-[18px] text-error-700">{errors[key]?.message}</span>}
              </label>
            ))}
          </div>
          <label className="block font-medium">
            Tiểu sử
            <textarea {...register("bio")} rows={6} maxLength={2000} className={inputStyle + " py-3"} />
          </label>
          {errors.bio && <p role="alert" className="text-error-700">{errors.bio.message}</p>}
        </section>
      </div>
      {profile && !mock && (
        <section className={card}>
          <h2 className="text-base font-semibold">Khóa học phụ trách</h2>
          {profile.courses?.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {profile.courses.map(course => (
                <Link key={course.id} href={`/courses/${course.id}`} title={course.title}
                  className="truncate rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-medium hover:text-primary-700">
                  {course.title}
                </Link>
              ))}
            </div>
          ) : <p className="text-neutral-500">Chưa có khóa học phụ trách.</p>}
        </section>
      )}
    </form>
  );
}
