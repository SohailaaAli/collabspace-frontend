import { Link, NavLink, useParams } from 'react-router';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Card, StateMessage } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { useProject } from './api';
import { ProjectTeams } from '@/features/teams/ProjectTeams';
import { ProjectFiles } from '@/features/files/ProjectFiles';
import styles from './projects.module.css';

export const tabs = [
  'overview',
  'projectTasks',
  'projectTeams',
  'projectFiles',
] as const;
const paths = ['', '/tasks', '/teams', '/files'];

export function ProjectDetail({
  tab = 'overview',
}: {
  tab?: (typeof tabs)[number];
}) {
  const { t, locale } = useLocale();
  const id = resourceId.safeParse(useParams().projectId);
  const project = useProject(
    id.success ? id.data : 0,
    id.success && tab === 'overview',
  );
  if (!id.success)
    return <StateMessage kind="error" title={t('invalidProject')} />;
  const path = '/projects/' + id.data;
  return (
    <section className={styles.stack}>
      <nav aria-label={t('allProjects')}>
        <Link to="/projects">{t('allProjects')}</Link>
      </nav>
      <h1>
        {t('projectId')} {new Intl.NumberFormat(locale).format(id.data)}
      </h1>
      <nav className={styles.tabs} aria-label={t('overview')}>
        {tabs.map((key, i) => (
          <NavLink key={key} to={path + paths[i]} end>
            {t(key)}
          </NavLink>
        ))}
      </nav>
      {tab === 'overview' && (
        <div className={styles.overview}>
          <Card>
            <h2>{t('description')}</h2>
            <ResourceFeedback query={project} />
          </Card>
          <Card>
            <h2>{t('progress')}</h2>
            <p>{t('fieldsPending')}</p>
          </Card>
        </div>
      )}
      {tab === 'projectTasks' && (
        <Card>
          <StateMessage kind="empty" title={t('tasksPending')} />
        </Card>
      )}
      {tab === 'projectTeams' && <ProjectTeams id={id.data} />}
      {tab === 'projectFiles' && <ProjectFiles id={id.data} />}
    </section>
  );
}
