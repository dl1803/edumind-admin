import type { Icon } from '@phosphor-icons/react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/utils';

const tones = {
  purple: ['border-primary-200 from-primary-100', 'bg-primary-700'],
  blue: ['border-info-600/20 from-info-100', 'bg-info-600'],
  green: ['border-success-600/20 from-success-100', 'bg-success-700'],
  red: ['border-error-600/20 from-error-100', 'bg-error-600'],
};

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  icon: Icon;
  tone: keyof typeof tones;
}

export function MetricCard({ label, value, unit, icon: Icon, tone }: MetricCardProps) {
  const [surface, iconStyle] = tones[tone];
  return (
    <Card className={cn(
      'flex min-w-0 flex-col justify-between gap-2 rounded-xl bg-gradient-to-bl to-white to-70% shadow-none [container-type:inline-size]',
      surface
    )}>
      <div className="flex items-center justify-between gap-2 text-sm font-semibold leading-[22px] text-neutral-800">
        {label}
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl text-white', iconStyle)}>
          <Icon size={20} weight="duotone" aria-hidden="true" />
        </span>
      </div>
      <p className="text-2xl font-bold leading-8 tabular-nums text-neutral-900 [overflow-wrap:anywhere] [@container(min-width:256px)]:text-[30px] [@container(min-width:256px)]:leading-[38px]">
        {value}
        {unit && <span className="text-sm font-medium text-neutral-600"> {unit}</span>}
      </p>
    </Card>
  );
}
