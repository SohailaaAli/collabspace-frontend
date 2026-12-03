import { useLocale } from '@/shared/locale';
import { Card, Select } from '@/shared/ui';
import { MonthlyPlot } from '@/shared/ui/MonthlyPlot';
import type { PersonalProductivity } from './productivity';
import styles from './reports.module.css';

export function ProductivityReport({
  report,
}: {
  report: PersonalProductivity;
}) {
  const { t, locale } = useLocale();
  const [series, setSeries] = useState<'completed_tasks' | 'created_tasks'>(
    'completed_tasks',
  );
  const seriesTitle = t(
    series === 'completed_tasks' ? 'completedTasks' : 'createdTasks',
  );
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const rate = (value: number) => percent.format(value / 100);
  const month = new Intl.DateTimeFormat(locale, {
    month: 'short',
    timeZone: 'UTC',
  });
  const fullMonth = new Intl.DateTimeFormat(locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const points = [...report.chart.data]
    .sort((a, b) => a.year - b.year || a.month_number - b.month_number)
    .map((row) => {
      const date = new Date(Date.UTC(2000, row.month_number - 1, 1));
      date.setUTCFullYear(row.year);
      return {
        label: month.format(date),
        detail: fullMonth.format(date),
        value: row[series],
        future: row.is_future,
      };
    });
  const level = report.productivity.performance_level;
  return (
    <Card className={styles.chart}>
      <h2>{t('reportPersonalProductivity')}</h2>
      <p className={styles.scope}>
        <bdi>{report.user.name}</bdi>
      </p>
      <dl className={styles.productivity}>
        <div>
          <dt>{t('reportScore')}</dt>
          <dd>
            <bdi>
              {number.format(report.productivity.score)} / {number.format(100)}
            </bdi>{' '}
            · <bdi>{level === 'Good' ? t('reportGood') : level}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t('reportTaskRate')}</dt>
          <dd>{rate(report.tasks.completion_rate)}</dd>
          <dd>
            {number.format(report.tasks.completed)} /{' '}
            {number.format(report.tasks.total_assigned)}
          </dd>
        </div>
        <div>
          <dt>{t('reportOnTime')}</dt>
          <dd>{rate(report.tasks.on_time_rate)}</dd>
        </div>
        <div>
          <dt>{t('reportAttendance')}</dt>
          <dd>{rate(report.meetings.attendance_rate)}</dd>
          <dd>
            {number.format(report.meetings.attended)} /{' '}
            {number.format(report.meetings.total_invited)}
          </dd>
        </div>
        <div>
          <dt>{t('reportFiles')}</dt>
          <dd>
            {number.format(report.files.uploaded_count)} ·{' '}
            <bdi>{report.files.formatted_size}</bdi>
          </dd>
        </div>
      </dl>
      {(report.tasks.total_assigned === 0 ||
        report.meetings.total_invited === 0) && (
        <p className={styles.scope}>{t('reportZeroBase')}</p>
      )}
      {points.length ? (
        <>
          <div className={styles.seriesFilter}>
            <Select
              variant="compact"
              label={t('reportPersonalScope')}
              value={series}
              onChange={(event) =>
                setSeries(
                  event.currentTarget.value === 'created_tasks'
                    ? 'created_tasks'
                    : 'completed_tasks',
                )
              }
            >
              <option value="completed_tasks">{t('completedTasks')}</option>
              <option value="created_tasks">{t('createdTasks')}</option>
            </Select>
          </div>
          <MonthlyPlot
            points={points}
            title={seriesTitle}
            format={number.format}
            futureLabel={t('futurePeriod')}
          />
        </>
      ) : (
        <p>{t('noEntries')}</p>
      )}
    </Card>
  );
}
import { useState } from 'react';
