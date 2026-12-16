'use client';

import { useState } from 'react';
import { ArrowsClockwise, ChartLineUp, ChartPolar, Eye, GraduationCap, Warning } from '@phosphor-icons/react';
import { AreaChart, Area, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@/components/ui/Card';
import { cn, formatNumber } from '@/lib/utils';
import type { LearningAnalytics } from '@/types/report.types';

const DROPOUT_HIGHLIGHT_THRESHOLD = 50;
const PANEL = 'min-w-0 overflow-hidden border-primary-100 shadow-[0_1px_3px_rgba(124,58,237,0.04)]';
const HEADING = 'flex items-center gap-2 px-5 py-4 text-xl font-semibold leading-7 text-neutral-900';
const ICON = 'grid h-8 w-8 shrink-0 place-items-center rounded-lg';
const TABLE_CLASS = cn(
  'w-full table-fixed text-center text-sm leading-[22px] text-neutral-900 [overflow-wrap:anywhere]',
  '[&_th]:sticky [&_th]:top-0 [&_th]:h-12 [&_th]:bg-neutral-50 [&_th]:px-2 [&_th]:py-0 [&_th]:text-center [&_th]:text-xs [&_th]:font-bold',
  '[&_th]:leading-[18px] [&_th]:tracking-[0.02em] [&_th]:text-neutral-700',
  '[&_td]:h-[52px] [&_td]:border-t [&_td]:border-neutral-100 [&_td]:px-2 [&_td]:py-1 [&_td]:text-center [&_td]:align-middle'
);
const LESSON_TABLE = cn(
  TABLE_CLASS,
  '[&_th:first-child]:w-[36%] [&_th:nth-child(2)]:w-[32%]',
  '[&_td:nth-child(-n+2)]:px-5 [&_td>span]:mx-auto [&_td>span]:max-w-72',
  '[&_td:nth-child(n+3)]:whitespace-nowrap'
);
const AXIS = {
  tick: { fill: '#737373', fontSize: 12, letterSpacing: '0.01em' },
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
};
const TOOLTIP = {
  contentStyle: {
    maxWidth: 256, borderRadius: 8, borderColor: '#E9D5FF', padding: 12,
    fontSize: 12, lineHeight: '18px', fontWeight: 500, letterSpacing: '0.02em',
  },
  itemStyle: { color: '#6B21A8', padding: 0 },
};

function studyDate(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  return match ? `${match[3]}/${match[2]}` : date;
}

function ReportName({ name }: { name: string }) {
  return <span className="block min-w-0 truncate" title={name || undefined}>{name || '—'}</span>;
}

interface CourseRow {
  title: string;
  rate?: number;
  minutes?: number;
}

function compareCourses({ completionRate, avgWatchDuration }: LearningAnalytics) {
  // The contract only exposes titles. Don't pair ambiguous or missing names.
  const rows: CourseRow[] = completionRate.map(({ courseTitle, rate }) => ({ title: courseTitle, rate }));
  const byTitle = new Map<string, CourseRow>();
  const ambiguous = new Set<string>();
  for (const row of rows) {
    if (byTitle.has(row.title)) ambiguous.add(row.title);
    byTitle.set(row.title, row);
  }
  const seen = new Set<string>();
  for (const { courseTitle } of avgWatchDuration) {
    if (seen.has(courseTitle)) ambiguous.add(courseTitle);
    seen.add(courseTitle);
  }
  for (const { courseTitle, minutes } of avgWatchDuration) {
    const match = byTitle.get(courseTitle);
    if (courseTitle && match && !ambiguous.has(courseTitle)) match.minutes = minutes;
    else rows.push({ title: courseTitle, minutes });
  }
  return { rows, ambiguous };
}

function StudyTrend({ days }: { days: LearningAnalytics['dailyStudyTime'] }) {
  return (
    <div className="min-w-0 px-4 pb-4 pt-2">
      <ResponsiveContainer width="100%" height={232}>
        <AreaChart data={days} margin={{ top: 12, right: 24, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="#E9D5FF" strokeDasharray="4 4" />
          <XAxis {...AXIS} dataKey="date" interval="preserveStartEnd" tickFormatter={studyDate} minTickGap={20} />
          <YAxis {...AXIS} width={64} tickFormatter={(value) => `${formatNumber(value)} giờ`} />
          <Tooltip {...TOOLTIP} labelFormatter={studyDate} cursor={{ stroke: '#C084FC', strokeDasharray: '4 4' }}
            formatter={(value) => `${formatNumber(Number(value))} giờ`} />
          <Area dataKey="hours" name="Thời gian học" type="monotone" fill="#F3E8FF" fillOpacity={0.25}
            stroke="#7C3AED" strokeWidth={3} isAnimationActive={false}
            dot={days.length <= 7 ? { r: 4, fill: '#FFFFFF', stroke: '#7C3AED' } : false}
            activeDot={{ r: 6, fill: '#7C3AED', stroke: '#FFFFFF', strokeWidth: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface LearningAnalyticsViewProps {
  data: LearningAnalytics;
  isCourseFiltered?: boolean;
}

export function LearningAnalyticsView({ data, isCourseFiltered = false }: LearningAnalyticsViewProps) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const { dailyStudyTime, topLessons, highDropoutLessons, retentionRate } = data;
  const { rows: courses, ambiguous } = compareCourses(data);
  if (retentionRate === null && !courses.length &&
      !dailyStudyTime.length && !topLessons.length && !highDropoutLessons.length) {
    return (
      <Card role="status" padding="none" className="flex flex-col items-center border-dashed border-primary-200 p-16 text-center shadow-none">
        <span className="mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-primary-100 bg-primary-50 text-primary-700">
          <ChartPolar size={24} aria-hidden="true" />
        </span>
        <h2 className="text-xl font-semibold leading-7 text-neutral-900">Chưa có dữ liệu phân tích</h2>
        <p className="mt-1 text-sm leading-[22px] text-neutral-500">Dữ liệu sẽ xuất hiện khi có học viên bắt đầu học.</p>
      </Card>
    );
  }

  const missing = [
    !dailyStudyTime.length && 'thời gian học theo ngày',
    retentionRate === null && 'tỷ lệ quay lại học',
    !data.completionRate.length && 'tỷ lệ hoàn thành',
    !data.avgWatchDuration.length && 'thời lượng xem trung bình',
    !topLessons.length && 'bài giảng được xem nhiều nhất',
    !highDropoutLessons.length && 'bài giảng có tỷ lệ bỏ dở cao',
  ].filter(Boolean);
  const mostViewed = [...topLessons].sort((a, b) => b.views - a.views);
  const dropouts = [...highDropoutLessons].sort((a, b) => b.dropoutRate - a.dropoutRate);
  const singleCourse = isCourseFiltered && courses.length === 1 ? courses[0] : null;
  const showCourseTable = courses.length > 0 && !singleCourse;

  function courseHighlight(title: string, warning = false) {
    const selected = !!title && !ambiguous.has(title) && highlighted === title;
    return {
      onMouseEnter: () => setHighlighted(title),
      onMouseLeave: () => setHighlighted(null),
      className: cn(
        'transition-colors motion-reduce:transition-none',
        warning
          ? selected ? 'bg-error-100 text-error-700' : 'bg-red-50 text-error-700'
          : selected ? 'bg-primary-100/60' : 'hover:bg-primary-50/40'
      ),
    };
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 motion-safe:animate-fade-in motion-safe:[animation-duration:300ms] xl:grid-cols-12">
      {(dailyStudyTime.length > 0 || singleCourse || retentionRate !== null) && (
        <Card padding="none" className={cn(
          PANEL, 'col-span-full',
          dailyStudyTime.length > 0 && singleCourse && 'xl:grid xl:grid-cols-[7fr_5fr]',
          dailyStudyTime.length > 0 && showCourseTable && 'xl:col-span-7'
        )}>
          {(dailyStudyTime.length > 0 || !singleCourse) && (
            <div className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                {dailyStudyTime.length > 0 && (
                  <h3 className="flex items-center gap-2 text-xl font-semibold leading-7 text-neutral-900">
                    <span className={cn(ICON, 'bg-primary-50 text-primary-700')}>
                      <ChartLineUp size={20} weight="bold" aria-hidden="true" />
                    </span>
                    Thời gian học theo ngày
                  </h3>
                )}
                {!singleCourse && retentionRate !== null && (
                  <p className="flex items-center gap-2 rounded-md bg-gradient-to-br from-primary-50 via-violet-50 to-pink-50 px-3 py-1 text-xs font-medium leading-[18px] tracking-[0.02em] text-primary-800">
                    <ArrowsClockwise size={20} weight="bold" aria-hidden="true" />
                    Tỷ lệ quay lại học
                    <span className="font-mono text-base font-semibold leading-6 tracking-normal text-primary-700 tabular-nums">
                      {formatNumber(retentionRate)}%
                    </span>
                  </p>
                )}
              </div>
              {dailyStudyTime.length > 0 && (
                <StudyTrend days={[...dailyStudyTime].sort((a, b) => a.date.localeCompare(b.date))} />
              )}
            </div>
          )}
          {singleCourse && (
            <div className="min-w-0 bg-gradient-to-br from-primary-50 via-violet-50 to-pink-50">
              <h3 className={HEADING}>
                <GraduationCap size={20} weight="bold" className="shrink-0 text-primary-700" aria-hidden="true" />
                <ReportName name={singleCourse.title || 'Kết quả theo khóa học'} />
              </h3>
              <dl className="divide-y divide-primary-100 px-5">
                {[
                  { label: 'Tỷ lệ hoàn thành', value: singleCourse.rate, unit: '%' },
                  { label: 'Thời lượng xem TB', value: singleCourse.minutes, unit: ' phút' },
                  { label: 'Tỷ lệ quay lại học', value: retentionRate, unit: '%' },
                ].map(({ label, value, unit }) => value != null && (
                  <div key={label} className="flex items-center justify-between gap-3 py-6">
                    <dt className="text-sm font-medium leading-[22px] text-neutral-700">{label}</dt>
                    <dd className="font-mono text-xl font-semibold leading-7 text-primary-700 tabular-nums">
                      {formatNumber(value)}{unit}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </Card>
      )}
      {showCourseTable && (
        <Card padding="none" className={cn(PANEL, 'col-span-full', dailyStudyTime.length && 'xl:col-span-5')}>
          <h3 className={HEADING}>
            <span className={cn(ICON, 'bg-info-100 text-info-600')}>
              <GraduationCap size={20} weight="bold" aria-hidden="true" />
            </span>
            Kết quả theo khóa học
          </h3>
          <div className="max-h-64 overflow-y-auto">
            <table className={TABLE_CLASS} aria-label="Kết quả theo khóa học">
              <thead>
                <tr>
                  <th scope="col">Khóa học</th>
                  {data.completionRate.length > 0 && <th scope="col">Tỷ lệ hoàn thành</th>}
                  {data.avgWatchDuration.length > 0 && <th scope="col">Thời lượng xem TB</th>}
                </tr>
              </thead>
              <tbody>
                {courses.map(({ title, rate, minutes }, index) => (
                  <tr key={index} {...courseHighlight(title)}>
                    <td><ReportName name={title} /></td>
                    {data.completionRate.length > 0 && (
                      <td className="font-mono font-medium text-primary-700 tabular-nums">
                        {rate === undefined ? '—' : `${formatNumber(rate)}%`}
                      </td>
                    )}
                    {data.avgWatchDuration.length > 0 && (
                      <td className="font-mono tabular-nums">
                        {minutes === undefined ? '—' : `${formatNumber(minutes)} phút`}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {mostViewed.length > 0 && (
        <Card padding="none" className={cn(PANEL, 'col-span-full')}>
          <h3 className={HEADING}>
            <span className={cn(ICON, 'bg-primary-50 text-primary-700')}>
              <Eye size={20} weight="bold" aria-hidden="true" />
            </span>
            Bài giảng được xem nhiều nhất
          </h3>
          <table className={LESSON_TABLE} aria-label="Bài giảng được xem nhiều nhất">
            <thead>
              <tr>
                <th scope="col">Bài giảng</th>
                <th scope="col">Khóa học</th>
                <th scope="col" aria-sort="descending">Lượt xem</th>
              </tr>
            </thead>
            <tbody>
              {mostViewed.map((lesson, index) => (
                <tr key={index} {...courseHighlight(lesson.courseTitle)}>
                  <td><ReportName name={lesson.lessonTitle} /></td>
                  <td><ReportName name={lesson.courseTitle} /></td>
                  <td className="font-mono text-primary-700 tabular-nums">{formatNumber(lesson.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {dropouts.length > 0 && (
        <Card padding="none" className={cn(PANEL, 'col-span-full')}>
          <h3 className={HEADING}>
            <span className={cn(ICON, 'bg-red-50 text-error-700')}>
              <Warning size={20} weight="bold" aria-hidden="true" />
            </span>
            Bài giảng có tỷ lệ bỏ dở cao
          </h3>
          <table className={LESSON_TABLE} aria-label="Bài giảng có tỷ lệ bỏ dở cao">
            <thead>
              <tr>
                <th scope="col">Bài giảng</th>
                <th scope="col">Khóa học</th>
                <th scope="col" aria-sort="descending">Tỷ lệ bỏ dở</th>
                <th scope="col">Tỷ lệ xem TB</th>
              </tr>
            </thead>
            <tbody>
              {dropouts.map((lesson, index) => (
                <tr key={lesson.lessonId || index}
                  {...courseHighlight(lesson.courseTitle, lesson.dropoutRate > DROPOUT_HIGHLIGHT_THRESHOLD)}>
                  <td><ReportName name={lesson.lessonTitle} /></td>
                  <td><ReportName name={lesson.courseTitle} /></td>
                  <td className="font-mono tabular-nums">{formatNumber(lesson.dropoutRate)}%</td>
                  <td className="font-mono tabular-nums">{formatNumber(lesson.avgWatchPercent)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {missing.length > 0 && (
        <p role="status" className="col-span-full text-center text-xs leading-[18px] tracking-[0.01em] text-neutral-500">
          Chưa có dữ liệu về {missing.join(', ')}.
        </p>
      )}
    </div>
  );
}
