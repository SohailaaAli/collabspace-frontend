import { MonthlyPlot } from '@/shared/ui/MonthlyPlot';
import { useState } from 'react';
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
  const axis = new Intl.NumberFormat(locale);
  const year = new Intl.NumberFormat(locale, { useGrouping: false });
  const months = new Intl.DateTimeFormat(locale, {
    month: 'long',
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
  const points = rows.map((row) => ({
    label: shortMonth.format(Date.UTC(2000, row.month_number - 1, 1)),
    detail: months.format(
      new Date(Date.UTC(2000, row.month_number - 1, 1)).setUTCFullYear(
        row.year,
      ),
    ),
    value: row[metric],
    future: row.is_future,
  }));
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
        <MonthlyPlot
          points={points}
          title={t(metrics[metric])}
          format={formatValue}
          futureLabel={t('futurePeriod')}
          maxValue={metric === 'progress_percentage' ? 100 : undefined}
        />
      )}
    </>
  );
}
