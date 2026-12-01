import { useId, useState } from 'react';
import { useLocale } from '@/shared/locale';
import { Select } from '@/shared/ui';
import type { ProjectOverviewChart as Chart } from './api';
import styles from './projects.module.css';

const metrics = {
  created_tasks: 'createdTasks',
  completed_tasks: 'completedTasks',
  progress_percentage: 'progress',
} as const;

export function ProjectOverviewChart({ chart }: { chart: Chart }) {
  const { t, locale } = useLocale();
  const [metric, setMetric] = useState<keyof typeof metrics>('created_tasks');
  const gradient = useId();
  const axis = new Intl.NumberFormat(locale);
  const year = new Intl.NumberFormat(locale, { useGrouping: false });
  const months = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const shortMonth = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const formatValue =
    metric === 'progress_percentage'
      ? (value: number) => percent.format(value / 100)
      : (value: number) => axis.format(value);
  const rows = [...chart.data].sort(
    (a, b) => a.year - b.year || a.month_number - b.month_number,
  );
  const tick =
    metric === 'progress_percentage'
      ? 20
      : Math.max(
          1,
          Math.ceil(Math.max(0, ...rows.map((row) => row[metric])) / 5),
        );
  const points = rows.map((row, index) => ({
    ...row,
    x: ((index + 0.5) * 100) / rows.length,
    y: 49 - (row[metric] / (tick * 5)) * 48,
    monthLabel: months.format(
      new Date(Date.UTC(2000, row.month_number - 1, 1)).setUTCFullYear(
        row.year,
      ),
    ),
    shortLabel: shortMonth.format(Date.UTC(2000, row.month_number - 1, 1)),
  }));
  const path = points
    .map((row, index) =>
      row.is_future
        ? ''
        : `${index && !points[index - 1].is_future ? 'L' : 'M'}${row.x},${row.y}`,
    )
    .join(' ');
  return (
    <>
      <header className={styles.chartHeader}>
        <h2>{t('overview')}</h2>
        <div className={styles.chartFilters}>
          <Select
            label={t('chartMetric')}
            variant="compact"
            value={metric}
            onChange={(event) => {
              const key = event.currentTarget.value;
              if (
                key === 'created_tasks' ||
                key === 'completed_tasks' ||
                key === 'progress_percentage'
              )
                setMetric(key);
            }}
          >
            <option value="created_tasks">{t('createdTasks')}</option>
            <option value="completed_tasks">{t('completedTasks')}</option>
            <option value="progress_percentage">{t('progress')}</option>
          </Select>
          <span>{year.format(chart.year)}</span>
        </div>
      </header>
      {points.length === 0 ? (
        <p>{t('timelineEmpty')}</p>
      ) : (
        <figure className={styles.timeline}>
          <div className={styles.timelineAxis} aria-hidden="true">
            {[5, 4, 3, 2, 1, 0].map((step) => (
              <span key={step}>{formatValue(step * tick)}</span>
            ))}
          </div>
          <svg
            viewBox="0 0 100 50"
            preserveAspectRatio="none"
            role="img"
            aria-label={
              t(metrics[metric]) +
              ': ' +
              points
                .map(
                  (p) =>
                    p.monthLabel +
                    ' ' +
                    formatValue(p[metric]) +
                    (p.is_future ? ' (' + t('futurePeriod') + ')' : ''),
                )
                .join(', ')
            }
          >
            <defs>
              <linearGradient id={gradient} x2="0" y2="1">
                <stop stopColor="var(--color-primary-100)" stopOpacity="0.45" />
                <stop
                  offset="1"
                  stopColor="var(--color-white)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>
            {points
              .slice(1)
              .map(
                (p, i) =>
                  !p.is_future &&
                  !points[i].is_future && (
                    <polygon
                      key={i}
                      points={`${points[i].x},49 ${points[i].x},${points[i].y} ${p.x},${p.y} ${p.x},49`}
                      fill={`url(#${gradient})`}
                    />
                  ),
              )}
            <path
              d={path}
              fill="none"
              stroke="var(--color-primary-400)"
              vectorEffect="non-scaling-stroke"
            />
            {points.map((p, i) => (
              <path
                key={i}
                d={`M ${p.x} ${p.y} h 0`}
                strokeLinecap="round"
                strokeWidth={p.is_future ? 4 : 6}
                vectorEffect="non-scaling-stroke"
                stroke={
                  p.is_future
                    ? 'var(--color-secondary-300)'
                    : 'var(--color-primary-500)'
                }
              />
            ))}
          </svg>
          <figcaption aria-hidden="true">
            {points.map((p, i) => (
              <span key={i} title={p.monthLabel}>
                {p.shortLabel}
              </span>
            ))}
          </figcaption>
        </figure>
      )}
    </>
  );
}
