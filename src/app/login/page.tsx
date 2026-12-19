'use client';

import React, { useState, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CaretRight, Eye, EyeSlash, Sparkle, WarningCircle } from '@phosphor-icons/react';
import { useLogin } from '@/hooks/useAuth';
import { loginSchema, type LoginFormData } from '@/lib/validators';

function LoginFormContent() {
  const loginMutation = useLogin();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/dashboard';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);

  const triggerShake = () => {
    setIsShaking(false);
    setTimeout(() => {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 250);
    }, 10);
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: {
      email: 'admin@edumind.edu.vn',
      password: '',
      rememberMe: true,
    },
  });

  const clearServerError = () => {
    if (serverError) setServerError(null);
  };

  const onError = () => {
    triggerShake();
  };

  const onSubmit = async (data: LoginFormData) => {
    try {
      setServerError(null);
      await loginMutation.mutateAsync(data);
      router.replace(redirectUrl);
    } catch (err: any) {
      triggerShake();
      if (
        err?.code === 'ERR_NETWORK' ||
        err?.message === 'Network Error' ||
        err?.message?.includes('network') ||
        err?.message?.includes('fetch') ||
        (!err?.response && err?.request) ||
        [502, 503, 504].includes(err?.response?.status)
      ) {
        setServerError('Mất kết nối máy chủ. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.');
      } else if (
        err?.response?.status === 401 ||
        err?.response?.data?.error?.code === 'INVALID_CREDENTIALS' ||
        err?.message?.includes('Email hoặc mật khẩu không chính xác') ||
        err?.message?.includes('Tài khoản hoặc mật khẩu không chính xác')
      ) {
        setServerError('Tài khoản hoặc mật khẩu không chính xác.');
      } else if (
        err?.response?.status === 403 ||
        err?.response?.data?.error?.code === 'FORBIDDEN' ||
        err?.message?.includes('không có quyền')
      ) {
        setServerError('Tài khoản không có quyền quản trị / đã bị khóa.');
      } else {
        const errorMsg =
          err?.response?.data?.error?.message ||
          err?.message ||
          'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.';
        setServerError(errorMsg);
      }
    }
  };

  const inputClass = 'h-10 w-full rounded-lg border bg-white px-3 text-sm leading-[22px] text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:opacity-60';
  const invalidClass = 'border-error-600 focus:border-error-700 focus:ring-error-100';
  const normalClass = 'border-neutral-300 hover:border-primary-300 focus:border-primary-700';

  return (
    <main className="flex min-h-screen gap-6 bg-white p-4 sm:p-6">
      <aside className="hidden w-[46%] shrink-0 flex-col justify-center gap-6 rounded-2xl bg-primary-950 p-6 text-white [@media(min-width:1280px)_and_(min-height:800px)]:p-12 [@media(min-width:1024px)_and_(min-height:720px)]:flex">
        <div className="mx-auto w-full max-w-[640px] space-y-3">
          <div className="flex w-fit items-center gap-2 rounded-lg bg-primary-900 px-3 py-2 text-xs leading-[18px]">
            <Sparkle size={16} aria-hidden="true" />
            Không gian vận hành EduMind
          </div>
          <h2 className="text-[32px] font-bold leading-10">
            Từ bài giảng số<br />đến trợ giảng AI
          </h2>
          <p className="text-base leading-6 text-primary-100">
            Tổ chức khóa học, theo dõi xử lý video và duyệt phụ đề trước khi đồng bộ nội dung cho trợ giảng AI.
          </p>
        </div>
        <Image
          src="/login-illustration.png"
          alt=""
          width={1280}
          height={960}
          sizes="(min-width: 1600px) 640px, 44vw"
          className="mx-auto h-auto max-h-[min(100vh-448px,480px)] w-auto max-w-full rounded-xl object-contain"
        />
        <div className="mx-auto w-full max-w-[640px] border-t border-primary-800 pt-4">
          <p className="text-xs leading-[18px] text-primary-200">Quy trình xử lý bài giảng</p>
          <ol className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium xl:gap-3">
            {['Video bài giảng', 'Duyệt phụ đề', 'Đồng bộ AI'].map((step, index) => (
              <li key={step} className="flex items-center gap-2">
                {index > 0 && <CaretRight size={16} aria-hidden="true" className="text-primary-300" />}
                <span className="text-xs leading-[18px] text-primary-300">0{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6">
        <div className="flex items-center gap-3 text-xl font-semibold">
          <Image src="/Logo_khongnen.png" alt="" width={64} height={64} className="size-14 object-contain" priority />
          EduMind
        </div>
        <section
          aria-labelledby="login-title"
          className={`w-full max-w-[456px] rounded-xl border p-5 sm:p-8 ${isShaking ? 'animate-shake motion-reduce:animate-none' : ''} ${serverError ? 'border-error-600' : 'border-neutral-200'}`}
        >
          <h1 id="login-title" className="text-[26px] font-bold leading-[34px] text-neutral-900">Quản trị hệ thống</h1>
          <p className="mt-1 text-sm leading-[22px] text-neutral-600">Đăng nhập bằng tài khoản quản trị viên để tiếp tục.</p>

          <form onSubmit={handleSubmit(onSubmit, onError)} className="mt-5">
            <div className="min-h-[88px]">
              <label htmlFor="email" className="mb-2 block text-[13px] font-medium leading-5">
                Email quản trị viên <span aria-hidden="true" className="text-error-700">*</span>
              </label>
              <input
                {...register('email', { onChange: clearServerError })}
                id="email"
                onFocus={clearServerError}
                type="email"
                placeholder="admin@edumind.edu.vn"
                disabled={isSubmitting}
                aria-required="true"
                aria-invalid={Boolean(errors.email || serverError)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                className={`${inputClass} ${errors.email || serverError ? invalidClass : normalClass}`}
              />
              {errors.email && (
                <p id="email-error" role="alert" className="mt-1 text-xs leading-[18px] text-error-700">{errors.email.message}</p>
              )}
            </div>

            <div className="min-h-[88px]">
              <label htmlFor="password" className="mb-2 block text-[13px] font-medium leading-5">
                Mật khẩu <span aria-hidden="true" className="text-error-700">*</span>
              </label>
              <div className="relative">
                <input
                  {...register('password', { onChange: clearServerError })}
                  id="password"
                  onFocus={clearServerError}
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Nhập mật khẩu"
                  disabled={isSubmitting}
                  aria-required="true"
                  aria-invalid={Boolean(errors.password || serverError)}
                  aria-describedby={errors.password || serverError ? 'password-error' : undefined}
                  className={`${inputClass} !pr-12 ${errors.password || serverError ? invalidClass : normalClass}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-0 grid size-10 place-items-center rounded-lg text-neutral-600 hover:text-primary-700 focus-visible:outline-primary-700"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <Eye size={20} /> : <EyeSlash size={20} />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" role="alert" className="mt-1 text-xs leading-[18px] text-error-700">
                  {errors.password.message}
                </p>
              )}
              {serverError && !errors.password && (
                <div id="password-error" role="alert" className="mb-4 mt-2 flex items-start gap-2 text-sm leading-[22px] text-error-700">
                  <WarningCircle size={20} weight="fill" className="shrink-0" />
                  <span className="break-words">{serverError}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-sm leading-[22px]">
              <label className="flex cursor-pointer items-center gap-2 text-neutral-700">
                <input
                  {...register('rememberMe')}
                  type="checkbox"
                  className="size-5 cursor-pointer rounded accent-primary-700"
                />
                Ghi nhớ đăng nhập
              </label>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                }}
                className="font-medium text-primary-700 hover:text-primary-900 hover:underline"
              >
                Quên mật khẩu?
              </a>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || loginMutation.isPending}
              aria-busy={isSubmitting || loginMutation.isPending}
              className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary-700 px-4 text-sm font-medium text-white hover:bg-primary-800 active:bg-primary-900 disabled:cursor-wait disabled:bg-primary-800"
            >
              {isSubmitting || loginMutation.isPending ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent motion-reduce:animate-none" />
                  Đang đăng nhập…
                </>
              ) : 'Đăng nhập'}
            </button>
          </form>
        </section>
        <footer className="text-center text-xs leading-[18px] text-neutral-600">
          EduMind Admin · Phiên bản 1.0.0 · © 2026 EduMind
        </footer>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormContent />
    </Suspense>
  );
}
