"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { BookOpen, CaretRight, Check, UploadSimple, User, Warning } from "@phosphor-icons/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { PageHeader } from "@/components/layout/PageHeader";
import { formatDate } from "@/lib/utils";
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

const inputStyle = "mt-1 block w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm font-normal leading-[22px] text-neutral-900 outline-none focus:border-primary-700 focus:ring-2 focus:ring-primary-300 aria-[invalid=true]:border-error-700";
const card = "min-w-0 space-y-6 rounded-xl border border-neutral-200 bg-white p-4 text-sm leading-[22px] text-neutral-900 sm:p-6";
const mock = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export function InstructorForm({ id }: { id?: string }) {
  const { data, isError, refetch } = useInstructor(id);
  if (id && !data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Chỉnh sửa hồ sơ giảng viên" />
        <div className={card}>
          {isError ? (
            <p role="alert" className="flex flex-wrap items-center gap-3 text-error-700">
              Không thể tải hồ sơ giảng viên.
              <button className="h-10 rounded-lg border border-neutral-300 px-4 font-medium text-neutral-900 hover:bg-neutral-50" onClick={() => refetch()}>Thử lại</button>
            </p>
          ) : <p role="status">Đang tải hồ sơ giảng viên…</p>}
          <Link className="block font-medium text-primary-700 hover:underline" href="/instructors">Về danh sách giảng viên</Link>
        </div>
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
    <form id="instructor-profile" noValidate onSubmit={submit} className="mx-auto max-w-7xl space-y-4 text-sm leading-[22px] text-neutral-900 sm:space-y-6">
      <TopBarContent
        breadcrumb={
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm">
            <Link className="text-neutral-600 hover:text-primary-700" href="/instructors">Giảng viên</Link>
            <CaretRight size={16} className="text-neutral-500" aria-hidden="true" />
            <span aria-current="page" className="font-medium">{heading}</span>
          </nav>
        }
      />
      <PageHeader
        title={profile ? "Chỉnh sửa hồ sơ giảng viên" : heading}
        description={profile
          ? <span className="[overflow-wrap:anywhere]">{profile.name} · Thêm ngày {formatDate(profile.created_at)}</span>
          : "Tạo hồ sơ để phân công giảng viên cho khóa học."}
        actions={
          <>
            <button type="button" disabled={save.isPending} onClick={() => router.push("/instructors")}
              className="h-10 rounded-lg border border-neutral-300 bg-white px-4 font-medium leading-5 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50">
              Hủy
            </button>
            <button type="submit" form="instructor-profile"
              disabled={mock || save.isPending || Boolean(avatarError) || Boolean(profile && !isDirty && !avatar)}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary-700 px-4 font-medium leading-5 text-white enabled:hover:bg-primary-800 enabled:active:bg-primary-900 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-600">
              <Check size={16} aria-hidden="true" />
              {save.isPending ? "Đang lưu…" : "Lưu hồ sơ"}
            </button>
          </>
        }
      />
      {mock && (
        <div className="flex items-start gap-3 rounded-xl bg-warning-100 p-4" role="status">
          <Warning className="shrink-0 text-warning-700" size={20} aria-hidden="true" />
          <p>
            <strong className="font-semibold">Đang xem dữ liệu mẫu.</strong>{" "}
            Chức năng lưu hồ sơ chỉ khả dụng khi kết nối máy chủ.
          </p>
        </div>
      )}
      {save.isError && <p role="alert" className="rounded-lg bg-error-100 p-4 text-error-700 [overflow-wrap:anywhere]">
        {typeof message === "string" ? message : "Không thể lưu hồ sơ. Vui lòng kiểm tra thông tin và thử lại."}
      </p>}
      <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className={card}>
          <div>
            <h2 className="text-base font-semibold">Thông tin giảng viên</h2>
            <p className="mt-1 text-neutral-600">Thông tin hiển thị trên trang khóa học và hồ sơ giảng viên.</p>
          </div>
          <div className="grid gap-4 min-[769px]:grid-cols-2">
            {fields.map(({ key, label, max, type }) => (
              <div key={key} className="min-w-0">
                <label className="block text-[13px] font-medium leading-5">
                  {label}{(key === "name" || key === "title") && <span aria-hidden="true" className="text-error-700"> *</span>}
                  <input {...register(key)} type={type} maxLength={max} aria-invalid={!!errors[key]}
                    aria-required={key === "name" || key === "title"}
                    aria-describedby={errors[key] ? `error-${key}` : key === "email" ? "email-hint" : undefined}
                    className={inputStyle + " h-10"} />
                </label>
                {errors[key] && <span id={`error-${key}`} role="alert" className="mt-1 block text-xs leading-[18px] text-error-700">{errors[key]?.message}</span>}
                {key === "email" && <p id="email-hint" className="mt-1 text-xs leading-[18px] text-neutral-600">Chỉ dùng để liên hệ, không tạo tài khoản đăng nhập.</p>}
              </div>
            ))}
          </div>
          <div>
            <label className="block text-[13px] font-medium leading-5">
              Tiểu sử
              <textarea {...register("bio")} rows={6} maxLength={2000} className={inputStyle + " py-3"}
                aria-invalid={!!errors.bio} aria-describedby={errors.bio ? "error-bio" : "bio-count"} />
            </label>
            <p id="bio-count" className="mt-1 text-xs leading-[18px] tabular-nums text-neutral-600">{watch("bio").length}/2.000 ký tự</p>
            {errors.bio && <p id="error-bio" role="alert" className="text-error-700">{errors.bio.message}</p>}
          </div>
          {profile && !mock && (
            <section className="space-y-3 border-t border-neutral-200 pt-6">
              <h2 className="text-base font-semibold">Khóa học phụ trách</h2>
              {profile.courses?.length ? (
                <ul className="divide-y divide-neutral-100">
                  {profile.courses.map(course => (
                    <li key={course.id}>
                      <Link href={`/courses/${course.id}`} title={course.title}
                        className="flex items-center gap-3 rounded-lg py-3 hover:text-primary-700">
                        <BookOpen size={16} className="shrink-0 text-neutral-600" aria-hidden="true" />
                        <span className="[overflow-wrap:anywhere]">{course.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-neutral-600">Chưa có khóa học phụ trách.</p>}
            </section>
          )}
        </section>
        <section className={card}>
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="text-base font-semibold">Ảnh đại diện</h2>
            <label htmlFor="instructor-avatar" className="relative grid size-20 cursor-pointer place-items-center overflow-hidden rounded-full bg-primary-100 text-primary-700 ring-1 ring-primary-200 ring-offset-2 hover:ring-primary-400">
              {photo ? <Image src={photo} unoptimized fill alt="Ảnh đại diện" className="object-cover" /> : <User size={40} weight="duotone" aria-hidden="true" />}
            </label>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-primary-200 px-4 font-medium leading-5 text-primary-700 hover:bg-primary-50 focus-within:outline focus-within:outline-primary-700">
              <UploadSimple size={16} aria-hidden="true" />
              {photo ? "Đổi ảnh" : "Chọn ảnh"}
              <input id="instructor-avatar" type="file" aria-label="Chọn ảnh đại diện" accept="image/jpeg,image/png,image/webp" className="sr-only"
                aria-describedby="avatar-hint" aria-invalid={Boolean(avatarError)}
                onChange={event => { selectPhoto(event.target.files?.[0]); event.target.value = ""; }} />
            </label>
            <p id="avatar-hint" className="text-xs leading-[18px] text-neutral-600">JPG, PNG hoặc WebP, tối đa 3 MB</p>
            {avatarError && (
              <div role="alert" className="flex flex-col items-center gap-1 text-error-700">
                {avatarError}
                <button type="button" className="font-medium underline" onClick={() => setAvatarError("")}>
                  Bỏ qua ảnh này
                </button>
              </div>
            )}
          </div>
          <div className="space-y-2 border-t border-neutral-200 pt-4">
            <h2 className="text-[13px] font-medium leading-5">Trạng thái cộng tác</h2>
            <SelectDropdown fullWidth size="lg" title="Trạng thái cộng tác"
              className="h-10 !rounded-lg !border-neutral-300 !bg-white !px-3 !py-2 !text-sm focus:!border-primary-700 focus:!ring-primary-300"
              dropdownClassName="[&_[role=option]]:text-sm"
              value={String(watch("is_active"))}
              options={[{ value: "true", label: "Đang cộng tác" }, { value: "false", label: "Tạm ngưng" }]}
              onChange={value => setValue("is_active", value === "true", { shouldDirty: true })} />
            <p className="text-xs leading-[18px] text-neutral-600">Giảng viên tạm ngưng không được chọn cho khóa học mới.</p>
          </div>
        </section>
      </div>
    </form>
  );
}
