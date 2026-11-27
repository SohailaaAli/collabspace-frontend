import { useState } from 'react';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  meetingPeriod,
  meetingPeriods,
  scheduleMeeting,
  useMeetings,
} from './api';
import styles from './meetings.module.css';

export function Meetings() {
  const { t } = useLocale();
  const [filters, setFilters] = useState<{
    project?: number;
    period?: (typeof meetingPeriods)[number];
  }>({});
  const query = useMeetings(filters.project, filters.period);
  return (
    <section className={styles.workspace}>
      <header className={styles.header}>
        <h1>{t('Meetings')}</h1>
        <ResourceMutation
          title={t('addMeeting')}
          action={scheduleMeeting}
          invalidate={[
            ['meetings'],
            ['projects'],
            ['notifications'],
            ['dashboard'],
          ]}
          validationMessage={t('meetingValidation')}
          fields={
            <>
              <Input name="title" label={t('meetingSubject')} required />
              <ProjectPicker required />
              <div className={styles.schedule}>
                <Input
                  name="meeting_date"
                  label={t('meetingDate')}
                  type="date"
                  required
                />
                <Input
                  name="start_time"
                  label={t('meetingStart')}
                  type="time"
                  required
                />
                <Input
                  name="end_time"
                  label={t('meetingEnd')}
                  type="time"
                  required
                />
              </div>
              <Input
                name="meeting_link"
                label={t('meetingLink')}
                type="url"
                dir="ltr"
              />
              <Input name="description" label={t('description')} />
            </>
          }
        />
      </header>
      <form
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setFilters({
            project: resourceId.safeParse(data.get('project_id')).data,
            period: meetingPeriod.safeParse(data.get('period')).data,
          });
        }}
      >
        <ProjectPicker />
        <Select name="period" label={t('meetingPeriod')}>
          <option value="">{t('allMeetings')}</option>
          {meetingPeriods.map((period) => (
            <option key={period} value={period}>
              {t(
                period === 'today'
                  ? 'meetingsToday'
                  : period === 'past'
                    ? 'meetingsPast'
                    : 'meetingsUpcoming',
              )}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline">
          {t('apply')}
        </Button>
      </form>
      <Card className={styles.agenda}>
        <ResourceFeedback query={query} unavailable="meetingsUnavailable" />
      </Card>
    </section>
  );
}
