'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowsClockwise, Clock, Cloud, CloudArrowUp, Cpu, CreditCard, FileVideo, FloppyDisk,
  LinkSimple, Gear, ShieldCheck, Sliders, Sparkle, SquaresFour, Warning,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { SelectDropdown } from '@/components/ui/SelectDropdown';
import { useUpdateSettings } from '@/hooks/useSettings';
import { toast } from '@/hooks/useToast';
import { SETTING_FIELDS, type SettingField } from '@/lib/settingsFields';
import { cn } from '@/lib/utils';
import { buildSettingsSchema } from '@/lib/validations/settings.schema';
import { parseSettingsApiError } from '@/services/settings.service';
import type { SettingKey, SettingValue, SystemSettings } from '@/types/settings.types';

type FormValues = Record<string, SettingValue>;

type TabId = 'general' | 'ai';

const sections = [
  {
    tab: 'general', title: 'Thời hạn thanh toán', icon: CreditCard,
    description: 'Thời hạn tính từ lúc tạo đơn. Quá hạn, đơn chưa thanh toán sẽ hết hiệu lực.',
    keys: ['order_ttl_seconds'],
  },
  {
    tab: 'general', title: 'Tải lên và lưu trữ video', icon: Cloud,
    description: 'Hệ thống tự chia video thành các phần nhỏ để tải lên, sau đó ghép lại.',
    keys: ['storage_public_base_url', 'upload_max_part_bytes', 'upload_max_total_bytes'],
  },
  {
    tab: 'ai', title: 'Mô hình AI', icon: Cpu,
    description: 'Chỉ đổi tên AI khi có hướng dẫn từ đội kỹ thuật.',
    keys: ['llm_primary_model', 'llm_fallback_model'],
  },
  {
    tab: 'ai', title: 'Cách AI tìm nội dung bài giảng', icon: Sliders,
    description: 'AI tìm các đoạn bài giảng liên quan đến câu hỏi để soạn câu trả lời.',
    keys: ['retrieval_similarity_threshold', 'retrieval_top_k', 'chunk_size_tokens', 'chunk_overlap_tokens'],
  },
  {
    tab: 'ai', title: 'Ưu tiên nội dung đang xem', icon: FileVideo,
    description: 'Khi học viên đặt câu hỏi trong video, AI ưu tiên các đoạn gần thời điểm đang phát.',
    keys: ['retrieval_time_window_seconds', 'retrieval_time_weight'],
  },
  {
    tab: 'ai', title: 'Thông số kỹ thuật', icon: Gear,
    description: 'Chỉ thay đổi các giá trị này theo hướng dẫn của đội kỹ thuật.',
    keys: ['embedding_active_version', 'embedding_dim', 'chunk_config_version'],
  },
  {
    tab: 'ai', title: 'Số lượt dùng AI mỗi ngày', icon: ShieldCheck,
    description: 'Các giới hạn này áp dụng riêng cho từng học viên.',
    keys: ['ai_qa_daily_limit', 'ai_summary_daily_limit'],
  },
] satisfies { tab: TabId; title: string; icon: typeof Cpu; description: string; keys: SettingKey[] }[];

const fieldInfo: Record<SettingKey, { label: string; unit?: string; hint?: string; icon?: typeof Clock }> = {
  llm_primary_model: { label: 'AI chính', hint: 'Trả lời câu hỏi của học viên.' },
  llm_fallback_model: { label: 'AI dự phòng', hint: 'Trả lời thay khi AI chính gặp lỗi.' },
  retrieval_similarity_threshold: {
    label: 'Mức liên quan tối thiểu',
    hint: 'Kéo sang phải để chỉ chọn những đoạn sát với câu hỏi hơn. AI có thể tìm được ít đoạn hơn.',
  },
  retrieval_top_k: {
    label: 'Số đoạn tham khảo tối đa',
    hint: 'Chọn số đoạn cho mỗi câu trả lời hoặc nhập số khác ở ô bên trên.',
  },
  chunk_size_tokens: {
    label: 'Độ dài mỗi đoạn bài giảng', unit: 'đơn vị',
    hint: 'AI chia lời giảng thành từng đoạn. Một đơn vị có thể là một từ, một phần của từ hoặc dấu câu.',
  },
  chunk_overlap_tokens: {
    label: 'Phần giữ lại giữa hai đoạn', unit: 'đơn vị',
    hint: 'AI lặp lại phần cuối của đoạn trước ở đầu đoạn sau để giữ mạch nội dung.',
  },
  retrieval_time_window_seconds: {
    label: 'Phạm vi ưu tiên khi xem video', unit: 'giây',
    hint: 'Ví dụ, nếu đặt 2 phút và học viên đang xem ở phút thứ 10, AI ưu tiên nội dung từ phút thứ 8 đến phút thứ 12.',
  },
  retrieval_time_weight: {
    label: 'Mức ưu tiên đoạn gần vị trí đang xem',
    hint: 'Số càng lớn, AI càng ưu tiên đoạn gần vị trí đang xem. Nhập 0 để tắt ưu tiên này.',
  },
  embedding_active_version: {
    label: 'Phiên bản công cụ tìm kiếm',
    hint: 'Công cụ này giúp AI tìm các đoạn có cùng ý với câu hỏi.',
  },
  embedding_dim: {
    label: 'Độ dài dãy số mô tả bài giảng',
    hint: 'AI dùng một dãy số cho mỗi đoạn để tìm các đoạn có cùng ý. Chỉ đổi khi đội kỹ thuật yêu cầu.',
  },
  chunk_config_version: {
    label: 'Phiên bản quy tắc chia bài giảng',
    hint: 'Giữ nguyên mã này trừ khi đội kỹ thuật cung cấp phiên bản mới.',
  },
  ai_qa_daily_limit: { label: 'Số câu hỏi tối đa', unit: 'câu/ngày' },
  ai_summary_daily_limit: { label: 'Số lần yêu cầu tóm tắt tối đa', unit: 'lượt/ngày' },
  storage_public_base_url: {
    label: 'Địa chỉ truy cập tài liệu và video', icon: LinkSimple,
    hint: 'Chỉ dùng địa chỉ do đội kỹ thuật cung cấp. Nếu nhập sai, học viên có thể không mở được bài giảng.',
  },
  upload_max_part_bytes: { label: 'Dung lượng tối đa của mỗi phần', unit: 'byte', icon: SquaresFour },
  upload_max_total_bytes: { label: 'Dung lượng tối đa của cả video', unit: 'byte', icon: FileVideo },
  order_ttl_seconds: { label: 'Thời gian chờ thanh toán', unit: 'giây', icon: Clock },
};

function displayUnit(key: SettingKey, original: SettingValue | undefined) {
  const unit = fieldInfo[key].unit;
  if (typeof original !== 'number') return { unit, factor: 1 };

  function fits(value: number, factor: number) {
    const scaled = value / factor;
    return scaled >= 1 && Number(scaled.toFixed(2)) === scaled && scaled * factor === value;
  }

  if ((key === 'retrieval_time_window_seconds' || key === 'order_ttl_seconds') && fits(original, 60)) {
    return { unit: 'phút', factor: 60 };
  }
  if (key === 'upload_max_total_bytes' || key === 'upload_max_part_bytes') {
    if (fits(original, 1024 ** 3)) return { unit: 'GB', factor: 1024 ** 3 };
    if (fits(original, 1024 ** 2)) return { unit: 'MB', factor: 1024 ** 2 };
  }
  return { unit, factor: 1 };
}

const caption = 'text-xs leading-[18px] text-neutral-600';
const labelStyle = 'text-sm font-medium leading-[22px] text-neutral-800';
const pill = 'rounded-md bg-primary-100 px-2 text-xs font-medium leading-[18px] tracking-[0.02em] text-primary-800';

function RetrievalControl({ field, pending, changed }: { field: SettingField; pending: boolean; changed: React.ReactNode }) {
  const { register, setValue, formState: { errors } } = useFormContext<FormValues>();
  const { key } = field;
  const { label, hint } = fieldInfo[key];
  const value = useWatch<FormValues>({ name: key });
  const threshold = key === 'retrieval_similarity_threshold';
  const number = typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  const options = [2, 3, 5];
  if (number && Number.isInteger(number) && number > 0 && !options.includes(number)) options.push(number);
  const update = (next: number) => setValue(key, next, { shouldDirty: true, shouldValidate: true });

  return (
    <div className="min-w-0 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className={labelStyle} htmlFor={key}>{label}{changed}</label>
        <input
          id={key} type="number" step={threshold ? 'any' : 1}
          readOnly={pending} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? key + '-error' : key + '-hint'}
          className={cn(
            'h-10 w-20 shrink-0 scroll-my-40 rounded-md border border-primary-200 bg-primary-50 px-1 text-center font-mono text-xs font-medium leading-[18px] text-primary-700 focus:outline-primary-600 [&::-webkit-inner-spin-button]:appearance-none',
            errors[key] && 'border-error-600 text-error-700'
          )}
          {...register(key, { valueAsNumber: true })}
        />
      </div>
      {threshold ? (
        <>
          <input
            aria-label={label} aria-describedby={key + '-hint'} type="range" min={0} max={1} step={0.01}
            value={number ?? 0} disabled={pending} onChange={(e) => update(e.target.valueAsNumber)}
            className="block h-5 w-full cursor-pointer accent-primary-600 focus-visible:outline-primary-600"
          />
          <div className={cn(caption, 'flex justify-between gap-1')}>
            <span>0 · Tìm rộng</span>
            <span className="font-medium text-primary-700">Mặc định 0,72</span>
            <span>1 · Lọc kỹ</span>
          </div>
        </>
      ) : (
        <SelectDropdown
          title={label} fullWidth disabled={pending} error={!!errors[key]} value={number ?? ''}
          className="!h-10 !rounded-lg !bg-white !px-4 !py-0 !text-sm !font-normal !leading-[22px] !text-neutral-950"
          dropdownClassName="[&_[role=option]]:text-sm [&_[role=option]]:leading-[22px]"
          options={options.map((n) => ({ value: n, label: n + ' đoạn trích' + (n === 5 ? ' (mặc định)' : '') }))}
          onChange={(next) => update(Number(next))} placeholder="Chọn số đoạn trích"
        />
      )}
      <p id={key + '-hint'} className={caption}>{hint}</p>
    </div>
  );
}

function SettingsField({ field, pending }: { field: SettingField; pending: boolean }) {
  const { control, formState: { errors, defaultValues, dirtyFields } } = useFormContext<FormValues>();
  const { key, kind } = field;
  const general = field.group === 'storage' || field.group === 'payment';
  const primary = key === 'llm_primary_model';
  const model = primary || key === 'llm_fallback_model';
  const ModelIcon = primary ? Sparkle : ArrowsClockwise;
  const numeric = kind === 'integer' || kind === 'decimal';
  const info = fieldInfo[key];
  const FieldIcon = info.icon;
  const { unit, factor } = displayUnit(key, defaultValues?.[key]);
  const error = errors[key]?.message;
  let message = error;
  if (kind === 'url' && errors[key]?.type === 'invalid_string') {
    message = 'Hãy nhập địa chỉ đầy đủ, ví dụ https://video.example.com.';
  } else if (factor > 1 && errors[key]?.type === 'invalid_type' && error === 'Phải là số nguyên') {
    message = `Giá trị này quá lẻ. Hãy thử nhập 1 ${unit} hoặc 1,5 ${unit}.`;
  }
  const changed = dirtyFields[key] && (
    <span aria-hidden="true" className="ml-2 inline-block rounded-md bg-primary-100 px-2 text-xs font-medium leading-[18px] text-primary-800">
      Đã thay đổi
    </span>
  );
  const retrieval = key === 'retrieval_similarity_threshold' || key === 'retrieval_top_k';

  return (
    <div className={cn(
      'relative min-w-0 focus-within:[&_label]:text-primary-700',
      general && 'md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-center md:gap-x-6 md:py-4',
      dirtyFields[key] && '[&_label]:text-primary-700 [&_input:not([type=range])]:border-primary-500',
      kind === 'url' && 'col-span-full',
      model && 'flex flex-col justify-between rounded-xl border border-neutral-200 p-4',
      primary && 'border-primary-200 bg-primary-50/50'
    )}>
      {retrieval ? (
        <RetrievalControl field={field} pending={pending} changed={changed} />
      ) : (
        <>
          {model ? (
            <div className="mb-3">
              <div className="flex items-center gap-2">
                <span className={cn('grid size-8 place-items-center rounded-lg bg-neutral-100 text-neutral-700',
                  primary && 'border border-primary-200 bg-white text-primary-700')}>
                  <ModelIcon size={20} weight="bold" aria-hidden="true" />
                </span>
                <label htmlFor={key} className="text-base font-semibold leading-6 text-neutral-900">
                  {info.label}{changed}
                </label>
                {primary && !changed && <span className={cn(pill, 'ml-auto hidden lg:inline')}>Mặc định</span>}
              </div>
              <p id={key + '-hint'} className={cn(caption, 'mt-2', primary && 'text-primary-900')}>
                {info.hint}
              </p>
            </div>
          ) : (
            <label htmlFor={key} className={cn(labelStyle, 'mb-2 block', general && 'md:mb-0')}>{info.label}{changed}</label>
          )}
          <div className={cn("group relative min-w-0", general && numeric && "md:max-w-64")}>
            {FieldIcon && (
              <FieldIcon
                size={20} aria-hidden="true"
                className={cn('pointer-events-none absolute left-3 top-1/2 z-[1] -translate-y-1/2 text-neutral-500 group-focus-within:text-primary-600',
                  error && 'text-error-600 group-focus-within:text-error-600')}
              />
            )}
            <Controller
              name={key}
              control={control}
              render={({ field: input }) => (
                <Input
                  {...input}
                  id={key}
                  type={numeric ? 'number' : kind === 'url' ? 'url' : 'text'}
                  step={numeric ? (kind === 'decimal' || factor > 1 ? 'any' : 1) : undefined}
                  value={numeric ? (Number.isFinite(input.value) ? Number(input.value) / factor : '') : input.value}
                  onChange={(event) => input.onChange(
                    numeric ? event.target.valueAsNumber * factor : event.target.value
                  )}
                  readOnly={pending}
                  aria-invalid={!!error}
                  aria-describedby={[
                    unit && key + '-unit',
                    info.hint && key + '-hint',
                    error && key + '-error',
                  ].filter(Boolean).join(' ') || undefined}
                  className={cn(
                    'h-10 scroll-my-40 border-neutral-200/80 bg-white px-4 text-sm leading-[22px] text-neutral-950 focus:border-2 focus:ring-[3px] focus:ring-primary-700/15',
                    FieldIcon && 'pl-11', unit && 'pr-20', error && 'border-2 border-error-600 focus:border-error-600'
                  )}
                />
              )}
            />
            {unit && (
              <span id={key + '-unit'} className={cn(caption, 'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2')}>
                {unit}
              </span>
            )}
          </div>
          {!model && info.hint && <p id={key + '-hint'} className={cn(caption, 'mt-1', general && 'md:col-start-2')}>{info.hint}</p>}
        </>
      )}
      {error && (
        <p id={key + '-error'} role="alert" className={cn(caption, 'mt-1 flex items-center gap-1 text-error-700', general && 'md:col-start-2')}>
          <Warning size={16} aria-hidden="true" />{message}
        </p>
      )}
    </div>
  );
}

export function SettingsForm({ settings: initial, readFailed = false }: { settings: SystemSettings; readFailed?: boolean }) {
  const [settings, setSettings] = useState(initial);
  const saving = useRef(false);
  const fields = useMemo(() => SETTING_FIELDS.filter(({ key }) => key in settings), [settings]);
  const resolver = useMemo(
    () => zodResolver(buildSettingsSchema(fields.map(({ key }) => key))),
    [fields]
  );
  const visibleSections = sections.map((section) => ({
    ...section,
    fields: section.keys.flatMap((name) => fields.filter(({ key }) => key === name)),
  })).filter((section) => section.fields.length);
  const general = visibleSections.filter(({ tab }) => tab === 'general');
  const hasPayment = 'order_ttl_seconds' in settings;
  const tabs = [
    {
      id: 'general',
      title: general.length === 2 ? 'Thanh toán và video' : hasPayment ? 'Thanh toán' : 'Video và lưu trữ',
      icon: general.length === 2 ? Sliders : hasPayment ? CreditCard : CloudArrowUp,
    },
    { id: 'ai', title: 'Trợ giảng AI', icon: Sparkle },
  ] as const;
  const available = tabs.filter(({ id }) => visibleSections.some(({ tab }) => tab === id));
  const [selected, setSelected] = useState<TabId>('ai');
  const active = available.find(({ id }) => id === selected)?.id ?? available[0]?.id;
  const [formError, setFormError] = useState('');
  const mutation = useUpdateSettings();
  const form = useForm<FormValues>({
    resolver, defaultValues: settings, mode: 'onChange', shouldFocusError: false,
  });
  const { handleSubmit, reset, setError, setFocus, formState: { dirtyFields, isDirty } } = form;

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const previousReadFailed = useRef(readFailed);
  useEffect(() => {
    const recovered = previousReadFailed.current && !readFailed;
    previousReadFailed.current = readFailed;
    if (!recovered) return;
    const draft = form.getValues();
    const dirty = Object.keys(dirtyFields) as SettingKey[];
    const baseline = { ...initial };
    for (const key of dirty) {
      if (!(key in baseline)) baseline[key] = settings[key];
    }
    setSettings(baseline);
    reset(baseline);
    for (const key of dirty) {
      if (draft[key] !== baseline[key]) {
        form.setValue(key, draft[key], { shouldDirty: true });
      }
    }
    setFormError('');
  }, [initial, readFailed, dirtyFields, form, reset, settings]);

  function switchTab(id: TabId) {
    setSelected(id);
    window.scrollTo(0, 0);
  }

  function focusError(errors: Record<string, unknown>) {
    for (const section of visibleSections) {
      const field = section.fields.find(({ key }) => errors[key]);
      if (!field) continue;
      setSelected(section.tab);
      requestAnimationFrame(() => {
        setFocus(field.key);
        document.getElementById(field.key)?.scrollIntoView?.({ block: 'center' });
      });
      break;
    }
  }

  function onSubmit(values: FormValues) {
    if (readFailed || !isDirty || saving.current || mutation.isPending) return;
    const changed: SystemSettings = {};
    for (const { key } of fields) {
      if (dirtyFields[key] && values[key] !== settings[key]) changed[key] = values[key];
    }
    if (!Object.keys(changed).length) {
      reset(settings);
      return;
    }

    setFormError('');
    saving.current = true;
    mutation.mutate(changed, {
      onSettled: () => { saving.current = false; },
      onSuccess: ({ updatedKeys, current }) => {
        if (!current) {
          setFormError('Chưa đọc lại được cấu hình. Hãy kiểm tra trước khi lưu lại.');
          return;
        }
        const keys = Object.keys(changed) as SettingKey[];
        const unverified = keys.filter(key => current[key] !== changed[key]);
        const confirmed = keys.filter(key => updatedKeys.includes(key) && current[key] === changed[key]);
        const baseline = { ...current };
        for (const key of unverified) {
          if (!(key in current)) baseline[key] = settings[key];
        }
        setSettings(baseline);
        reset(baseline);
        for (const key of unverified) {
          form.setValue(key, values[key], { shouldDirty: true });
        }
        if (unverified.length) {
          setFormError(`Chưa xác nhận được ${unverified.length}/${keys.length} thay đổi. Đã giữ nội dung chưa lưu.`);
          focusError(Object.fromEntries(unverified.map(key => [key, true])));
        } else if (confirmed.length !== keys.length) {
          toast.info('Giá trị hiện tại đã khớp. Máy chủ không xác nhận cập nhật tất cả các mục.');
        } else {
          toast.success('Đã lưu cài đặt hệ thống.');
        }
      },
      onError: (error) => {
        const { status, code, details } = parseSettingsApiError(error);
        if (status === 403) {
          toast.error('Bạn không có quyền thực hiện');
        } else if (code === 'INVALID_SETTING_KEY') {
          setFormError('Có mục không còn được hỗ trợ. Hãy tải lại trang.');
        } else if (code === 'INVALID_SETTING_VALUE') {
          const mapped: Record<string, string> = {};
          for (const { key } of fields) {
            const message = details?.[key];
            if (typeof message !== 'string' || !message.trim()) continue;
            setError(key, { type: 'server', message });
            mapped[key] = message;
          }
          if (Object.keys(mapped).length) focusError(mapped);
          else setFormError('Có giá trị chưa hợp lệ. Hãy kiểm tra lại các mục vừa sửa.');
        } else {
          toast.error('Không thể lưu cài đặt. Vui lòng thử lại.');
        }
      },
    });
  }

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={handleSubmit(onSubmit, focusError)} onChange={() => setFormError('')} className="space-y-5 pb-40 sm:pb-28">
        <div
          role="tablist" aria-label="Nhóm cài đặt"
          className="flex min-h-12 border-b border-neutral-200"
        >
          {available.map(({ id, title, icon: Icon }, index) => (
            <button
              key={id} id={'tab-' + id} type="button" role="tab"
              aria-selected={active === id} aria-controls={'panel-' + id} tabIndex={active === id ? 0 : -1}
              onClick={() => switchTab(id)}
              onKeyDown={(event) => {
                const last = available.length - 1;
                const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index ? index - 1 : last, Home: 0, End: last };
                if (!(event.key in next)) return;
                event.preventDefault();
                const target = available[next[event.key as keyof typeof next]].id;
                switchTab(target);
                document.getElementById('tab-' + target)?.focus();
              }}
              className={cn(
                labelStyle, 'flex min-w-0 flex-1 items-center justify-center gap-2 border-b-2 px-2 py-2 text-center focus-visible:outline-primary-600 sm:px-4',
                active === id ? 'border-primary-700 text-primary-700' : 'border-transparent text-neutral-600 hover:bg-primary-50 hover:text-primary-700'
              )}
            >
              <Icon className="hidden shrink-0 sm:block" size={20} weight={active === id ? 'fill' : 'bold'} aria-hidden="true" />
              {title}
            </button>
          ))}
        </div>
        {available.map(({ id }) => (
          <div
            key={id} role="tabpanel" id={'panel-' + id} aria-labelledby={'tab-' + id} hidden={id !== active}
            className="space-y-5"
          >
            {visibleSections.filter(({ tab }) => tab === id).map(({ title, icon: Icon, description, fields: group }) => (
              <Card key={title} className="rounded-xl border-neutral-200 shadow-none sm:p-6">
                <div className="mb-4 grid grid-cols-[auto_1fr] items-start gap-x-3 border-b border-neutral-100 pb-4">
                  <span className={cn('row-span-2 grid size-10 place-items-center rounded-xl',
                    Icon === Cloud || Icon === FileVideo ? 'bg-info-100 text-info-600' : 'bg-primary-100 text-primary-700')}>
                    <Icon size={24} weight="duotone" aria-hidden="true" />
                  </span>
                  <h2 className="text-lg font-semibold leading-[26px] text-neutral-900">{title}</h2>
                  <p className="text-sm leading-[22px] text-neutral-600">{description}</p>
                </div>
                <div className={cn(
                  'grid grid-cols-1 gap-5',
                  id === 'general' ? 'md:-my-3 md:divide-y md:divide-neutral-100 md:gap-0' : 'md:grid-cols-2',
                  Icon === Gear && 'xl:grid-cols-3',
                  group.length === 1 && 'md:[&>*]:col-span-full'
                )}>
                  {group.map((field) => <SettingsField key={field.key} field={field} pending={mutation.isPending} />)}
                </div>
              </Card>
            ))}
          </div>
        ))}
        <footer className="fixed bottom-0 left-[var(--sidebar-width)] right-0 z-10 flex min-h-16 flex-wrap items-center justify-end gap-2 border-t border-neutral-200 bg-white px-[var(--page-pad)] py-3 max-sm:[&_button]:grow max-sm:[&_button]:px-2 sm:gap-3">
          {formError ? (
            <p role="alert" className="mr-auto text-sm leading-[22px] text-error-700 max-sm:basis-full">{formError}</p>
          ) : (
            <p role="status" className="mr-auto hidden text-sm leading-[22px] text-neutral-600 sm:block">
              {isDirty ? 'Có thay đổi chưa lưu' : 'Chưa có thay đổi'}
            </p>
          )}
          <Button
            variant="outlined" disabled={!isDirty || mutation.isPending}
            onClick={() => { reset(settings); setFormError(''); }}
            className="h-10 shrink-0 rounded-lg border-neutral-200 text-neutral-700 leading-[22px] enabled:hover:bg-neutral-50"
          >
            Hoàn tác thay đổi
          </Button>
          <Button
            type="submit" disabled={!isDirty || readFailed} loading={mutation.isPending}
            leftIcon={<FloppyDisk size={20} weight="bold" aria-hidden="true" />}
            className={cn(
              'h-10 shrink-0 rounded-lg leading-[22px] disabled:opacity-100 max-sm:[&_span:has(svg)]:hidden',
              isDirty ? 'grad-nebula grad-nebula-hover shadow-nebula' : 'bg-neutral-200 bg-none text-neutral-400 hover:brightness-100',
              mutation.isPending && 'pointer-events-none [&_svg]:m-0 [&_svg]:size-5'
            )}
          >
            <span className={mutation.isPending ? 'sr-only' : undefined}>Lưu thay đổi</span>
          </Button>
        </footer>
      </form>
    </FormProvider>
  );
}
