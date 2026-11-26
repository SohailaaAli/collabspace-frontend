import { Link } from 'react-router';
import { useLocale } from '@/shared/locale';
import { Card } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { useProjectTeams } from './api';
import styles from './teams.module.css';

export function ProjectTeams({ id }: { id: number }) {
  const { t } = useLocale();
  const teams = useProjectTeams(id);
  return (
    <section className={styles.stack}>
      <header className={styles.header}>
        <h2>{t('projectTeams')}</h2>
        <Link to="/teams">{t('browseTeams')}</Link>
      </header>
      <Card>
        <ResourceFeedback query={teams} unavailable="projectTeamsUnavailable" />
      </Card>
    </section>
  );
}
