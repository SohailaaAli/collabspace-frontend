import { useSearchParams, useNavigate } from 'react-router';
import { useSession } from '@/features/auth/session-context';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { createProject, priorities, statuses, useProjects } from './api';
import styles from './projects.module.css';

export function Projects() {
  const [params, update] = useSearchParams();
  const navigate = useNavigate();
  const { t, locale } = useLocale();
  const { profile } = useSession();
  const allowed = profile?.user.roles.some(
    (role) => role === 'Administrator' || role === 'Project Manager',
  );
  const page = resourceId.safeParse(params.get('page') ?? '1');
  const current = page.success ? page.data : 1;
  const search = params.get('search') ?? '';
  const status = statuses.find((value) => value === params.get('status')) ?? '';
  const priority =
    priorities.find((value) => value === params.get('priority')) ?? '';
  const query = useProjects({ page: current, search, status, priority });

  return (
    <section className={styles.stack}>
      <header className={styles.heading}>
        <h1>{t('allProjects')}</h1>
        {allowed && (
          <ResourceMutation
            title={t('addProject')}
            invalidate={[['projects'], ['dashboard']]}
            fields={
              <div className={styles.form}>
                <Input
                  label={t('projectName')}
                  name="name"
                  required
                  maxLength={255}
                />
                <Select label={t('priority')} name="priority" required>
                  {priorities.map((value) => (
                    <option key={value} value={value}>
                      {t(value)}
                    </option>
                  ))}
                </Select>
                <Input label={t('description')} name="description" />
                <Select label={t('status')} name="status">
                  <option value="">{t('unspecified')}</option>
                  {statuses.map((value) => (
                    <option key={value} value={value}>
                      {t(value)}
                    </option>
                  ))}
                </Select>
                <Input label={t('startDate')} name="start_date" type="date" />
                <Input label={t('deadline')} name="deadline" type="date" />
              </div>
            }
            action={(data) =>
              createProject({
                name: String(data.get('name') ?? ''),
                description: String(data.get('description') ?? '') || undefined,
                start_date: String(data.get('start_date') ?? '') || undefined,
                deadline: String(data.get('deadline') ?? '') || undefined,
                priority: priorities.find(
                  (value) => value === data.get('priority'),
                )!,
                status: statuses.find((value) => value === data.get('status')),
              })
            }
          />
        )}
      </header>
      {!allowed && <p className={styles.note}>{t('creationAccess')}</p>}
      <form
        key={search + ':' + status + ':' + priority}
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const next = new URLSearchParams();
          for (const field of ['search', 'status', 'priority']) {
            const value = String(data.get(field) ?? '').trim();
            if (value) next.set(field, value);
          }
          update(next);
        }}
      >
        <Input
          label={t('searchProjects')}
          name="search"
          type="search"
          defaultValue={search}
        />
        <Select label={t('status')} name="status" defaultValue={status}>
          <option value="">{t('allStatuses')}</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </Select>
        <Select label={t('priority')} name="priority" defaultValue={priority}>
          <option value="">{t('allPriorities')}</option>
          {priorities.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline">
          {t('apply')}
        </Button>
      </form>
      <div className={styles.table} tabIndex={0} aria-label={t('allProjects')}>
        <table>
          <thead>
            <tr>
              {(
                [
                  'projectName',
                  'startDate',
                  'deadline',
                  'status',
                  'projectFiles',
                  'projectTeams',
                  'priority',
                ] as const
              ).map((key) => (
                <th key={key} scope="col">
                  {t(key)}
                </th>
              ))}
            </tr>
          </thead>
        </table>
      </div>
      <Card>
        <ResourceFeedback query={query} />
      </Card>
      <div className={styles.heading}>
        <Button
          variant="outline"
          disabled={current <= 1 || query.isFetching}
          onClick={() =>
            update((old) => {
              const next = new URLSearchParams(old);
              next.set('page', String(current - 1));
              return next;
            })
          }
        >
          {t('previous')}
        </Button>
        <span>
          {t('pageNumber')} {new Intl.NumberFormat(locale).format(current)}
        </span>
        <Button
          variant="outline"
          disabled={
            query.isFetching ||
            query.isError ||
            query.data === 'empty' ||
            current === Number.MAX_SAFE_INTEGER
          }
          onClick={() =>
            update((old) => {
              const next = new URLSearchParams(old);
              next.set('page', String(current + 1));
              return next;
            })
          }
        >
          {t('next')}
        </Button>
      </div>
      <form
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault();
          const id = resourceId.safeParse(
            new FormData(event.currentTarget).get('id'),
          );
          if (id.success) void navigate('/projects/' + id.data);
        }}
      >
        <Input
          label={t('projectId')}
          name="id"
          inputMode="numeric"
          required
          pattern="[1-9][0-9]*"
        />
        <Button type="submit" variant="outline">
          {t('openProject')}
        </Button>
      </form>
    </section>
  );
}
