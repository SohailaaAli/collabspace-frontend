import projectIcon from '@/assets/dashboard/project-violet.svg';
import projectFileIcon from '@/assets/project-file.svg';
import searchIcon from '@/assets/search.svg';
import { Link, useSearchParams, useNavigate } from 'react-router';
import { usePermission } from '@/features/authorization/usePermission';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Avatar, Button, Card, Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  createProject,
  priorities,
  projectTeamIdentity,
  statuses,
  useProjects,
} from './api';
import type { ProjectRow } from './api';
import styles from './projects.module.css';

export function Projects() {
  const [params, update] = useSearchParams();
  const { t, locale } = useLocale();
  const allowed = usePermission('createProject');
  const page = resourceId.safeParse(params.get('page') ?? '1');
  const current = page.success ? page.data : 1;
  const search = params.get('search') ?? '';
  const status = statuses.find((value) => value === params.get('status')) ?? '';
  const priority =
    priorities.find((value) => value === params.get('priority')) ?? '';
  const query = useProjects({ page: current, search, status, priority });
  const pageData = query.isError ? undefined : query.data;
  const rows = pageData?.data;
  const meta = pageData?.meta;
  const number = new Intl.NumberFormat(locale);

  function goToPage(value: number) {
    update((old) => {
      const next = new URLSearchParams(old);
      if (value === 1) next.delete('page');
      else next.set('page', String(value));
      return next;
    });
  }

  return (
    <section className={`${styles.stack} ${styles.listPage}`}>
      <header className={`${styles.heading} ${styles.listHeading}`}>
        <h1>{t('allProjects')}</h1>
        {allowed && (
          <ResourceMutation
            title={t('addProject')}
            submitLabel={t('addProject')}
            wide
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
                  <option value="">{t('selectStatus')}</option>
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
                priority: data.get('priority'),
                status: statuses.find((value) => value === data.get('status')),
              })
            }
          />
        )}
      </header>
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
          labelStyle="search"
          startIcon={<img src={searchIcon} alt="" />}
          defaultValue={search}
        />
        <Select
          variant="compact"
          label={t('status')}
          name="status"
          defaultValue={status}
        >
          <option value="">{t('allStatuses')}</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {t(value)}
            </option>
          ))}
        </Select>
        <Select
          variant="compact"
          label={t('priority')}
          name="priority"
          defaultValue={priority}
        >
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
      {rows?.length ? (
        <div
          className={styles.table}
          role="region"
          tabIndex={0}
          aria-label={t('allProjects')}
        >
          <table>
            <thead>
              <tr>
                {(
                  [
                    'projectName',
                    'startDate',
                    'deadline',
                    'status',
                    'progress',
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
            <tbody>
              {rows.map((row) => (
                <ProjectTableRow key={row.id} project={row} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Card>
          <ResourceFeedback query={{ ...query, data: 'empty' }} />
        </Card>
      )}
      {(meta || query.isPending) && (
        <div className={styles.heading}>
          <Button
            variant="outline"
            disabled={!meta || meta.current_page <= 1 || query.isFetching}
            onClick={() => {
              if (meta)
                goToPage(Math.min(meta.current_page - 1, meta.last_page));
            }}
          >
            {t('previous')}
          </Button>
          <span>
            {t('pageNumber')} {number.format(meta?.current_page ?? current)}
            {meta && <> / {number.format(meta.last_page)}</>}
          </span>
          <Button
            variant="outline"
            disabled={
              !meta || query.isFetching || meta.current_page >= meta.last_page
            }
            onClick={() => {
              if (meta) goToPage(meta.current_page + 1);
            }}
          >
            {t('next')}
          </Button>
        </div>
      )}
    </section>
  );
}

function ProjectTableRow({ project }: { project: ProjectRow }) {
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  const path = '/projects/' + project.id;
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const status = statuses.find((value) => value === project.status);
  const priority = priorities.find((value) => value === project.priority);
  const teams = project.teams.flatMap((entry) => {
    const team = projectTeamIdentity.safeParse(entry);
    return team.success ? [team.data] : [];
  });
  const visibleTeams = teams.slice(0, 4);
  const remainingTeams = project.teams.length - visibleTeams.length;

  function displayDate(value?: string | null) {
    return value ? (
      <time dateTime={value}>{date.format(new Date(value))}</time>
    ) : (
      t('unspecified')
    );
  }

  return (
    <tr
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest('a') &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          !window.getSelection()?.toString()
        )
          void navigate(path);
      }}
    >
      <th scope="row">
        <Link to={path} className={styles.projectLink}>
          <span className={styles.projectMark}>
            <img src={projectIcon} alt="" />
          </span>
          <bdi>{project.name}</bdi>
        </Link>
      </th>
      <td>{displayDate(project.start_date)}</td>
      <td>{displayDate(project.deadline)}</td>
      <td>
        <span className={styles.statusText} data-status={project.status}>
          {project.status === 'Pending'
            ? t('Pending')
            : status
              ? t(status)
              : project.status || t('unspecified')}
        </span>
      </td>
      <td>{percent.format(project.progress_percentage / 100)}</td>
      <td>
        <span className={styles.fileCount}>
          <img src={projectFileIcon} alt="" width={20} height={20} />
          {number.format(project.files_count)} {t('projectFiles')}
        </span>
      </td>
      <td>
        <div className={styles.teamStack}>
          {visibleTeams.map((team) => (
            <span key={team.id} title={team.name}>
              <Avatar name={team.name} size="small" />
            </span>
          ))}
          {(remainingTeams > 0 || visibleTeams.length === 0) && (
            <bdi
              aria-label={
                t('projectTeams') + ': ' + number.format(project.teams.length)
              }
            >
              {visibleTeams.length > 0 ? '+' : ''}
              {number.format(remainingTeams)}
            </bdi>
          )}
        </div>
      </td>
      <td>
        <span className={styles.priorityText} data-priority={priority}>
          {priority ? t(priority) : project.priority || t('unspecified')}
        </span>
      </td>
    </tr>
  );
}
