import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

const tones = {
  purple: ['border-primary-200 from-primary-100', 'bg-primary-700'],
  blue: ['border-info-600/20 from-info-100', 'bg-info-600'],
  green: ['border-success-600/20 from-success-100', 'bg-success-700'],
  amber: ['border-warning-600/20 from-warning-100', 'bg-warning-700'],
  red: ['border-error-600/20 from-error-100', 'bg-error-600'],
};

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  icon: Icon;
  tone: keyof typeof tones;
  pressed?: boolean;
  onClick?: () => void;
}

export function MetricCard({ label, value, unit, icon: Icon, tone, pressed, onClick }: MetricCardProps) {
  const [surface, iconStyle] = tones[tone];
  const className = cn(
    'flex min-w-0 flex-col justify-between gap-2 rounded-xl border bg-white bg-gradient-to-bl to-white to-70% p-4 text-left [container-type:inline-size] 2xl:p-5',
    surface,
    onClick && 'transition-colors hover:border-primary-400 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-primary-700',
    pressed && 'border-primary-700 ring-1 ring-primary-700'
  );
  const content = (
    <>
      <span className="flex w-full items-center justify-between gap-2 text-sm font-semibold leading-[22px] text-neutral-800">
        {label}
        <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl text-white', iconStyle)}>
          <Icon size={24} weight="duotone" aria-hidden="true" />
        </span>
      </span>
      <span className="text-2xl font-bold leading-8 tabular-nums text-neutral-900 [overflow-wrap:anywhere] [@container(min-width:256px)]:text-[32px] [@container(min-width:256px)]:leading-10">
        {value}
        {unit && <span className="text-sm font-medium text-neutral-600"> {unit}</span>}
      </span>
    </>
  );
  return onClick ? (
    <button type="button" aria-pressed={pressed} onClick={onClick} className={className}>{content}</button>
  ) : (
    <div className={className}>{content}</div>
  );
}
