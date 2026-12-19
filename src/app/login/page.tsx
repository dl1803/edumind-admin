'use client';

import React, { useState, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeSlash, GraduationCap, WarningCircle } from '@phosphor-icons/react';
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
      <aside className="relative isolate hidden w-[46%] shrink-0 flex-col items-center justify-center gap-6 overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 via-primary-950 to-primary-950 p-6 text-white xl:px-12 [@media(min-width:1024px)_and_(min-height:720px)]:flex">
        <svg aria-hidden="true" viewBox="0 0 640 852" preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 -z-10 size-full text-primary-300">
          <g fill="none" stroke="currentColor" strokeOpacity=".2">
            {[200, 240, 280, 320].map(radius => (
              <g key={radius}>
                <circle cx="592" cy="-200" r={radius} />
                <circle cx="48" cy="1052" r={radius} />
              </g>
            ))}
          </g>
          <g fill="currentColor">
            <circle cx="424" cy="24" r="4" />
            <circle cx="240" cy="796" r="4" />
          </g>
        </svg>
        <div className="w-full max-w-[640px] space-y-3">
          <h2 className="text-[32px] font-bold leading-10">
            Chào mừng bạn đến với<br />
            <span className="text-primary-200">EduMind</span>
          </h2>
          <p className="text-pretty text-base leading-6 text-primary-100">
            Tại đây, bạn có thể quản lý khóa học, theo dõi tiến độ của học viên và xem báo cáo doanh thu.
          </p>
        </div>
        <Image
          src="/login-illustration.png"
          alt=""
          width={1280}
          height={960}
          sizes="(min-width: 1600px) 640px, 44vw"
          className="h-auto max-h-[calc(100vh-448px)] w-auto max-w-[min(100%,640px)] object-contain [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent),linear-gradient(transparent,black_10%,black_88%,transparent)] [mask-composite:intersect]"
        />
        <p className="flex w-full max-w-[640px] items-center justify-center gap-3 border-t border-primary-300/25 pt-5 text-base font-semibold leading-6">
          <GraduationCap size={24} weight="duotone" aria-hidden="true" className="shrink-0 text-primary-200" />
          <span className="text-balance">Mỗi ngày một bài học, mỗi ngày một bước tiến.</span>
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-6">
        <div className="flex items-center justify-center gap-2">
          <Image src="/Logo_khongnen.png" alt="" width={48} height={48} className="size-12 object-contain" priority />
          <span className="bg-gradient-to-r from-info-600 via-primary-700 to-pink-600 bg-clip-text text-[26px] font-bold leading-[34px] text-transparent">
            EduMind
          </span>
        </div>
        <section
          aria-labelledby="login-title"
          className={`w-full max-w-[456px] rounded-xl border p-5 sm:p-8 ${isShaking ? 'animate-shake motion-reduce:animate-none' : ''} ${serverError ? 'border-error-600' : 'border-neutral-200'}`}
        >
          <h1 id="login-title" className="text-center text-[26px] font-bold leading-[34px] text-neutral-900">Quản trị hệ thống</h1>
          <p className="mt-1 text-balance text-center text-sm leading-[22px] text-neutral-600">Đăng nhập bằng tài khoản quản trị viên để tiếp tục.</p>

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
          Phiên bản 1.0.0 · © 2026 EduMind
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
