import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Card, Input } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { assignTeam, removeTeam, useProjectTeams } from './api';
import styles from './teams.module.css';

export function ProjectTeams({ id }: { id: number }) {
  const { t } = useLocale();
  const teams = useProjectTeams(id);
  const fields = (
    <Input
      label={t('teamId')}
      name="team"
      required
      inputMode="numeric"
      pattern="[1-9][0-9]*"
    />
  );
  const keys = [['projects', id], ['projects', 'list'], ['dashboard']];
  return (
    <section>
      <header className={styles.header}>
        <h2>{t('projectTeams')}</h2>
        {!teams.isPending && !teams.isError && (
          <div className={styles.actions}>
            <ResourceMutation
              title={t('assignTeam')}
              fields={fields}
              invalidate={keys}
              action={(data) =>
                assignTeam(id, resourceId.parse(data.get('team')))
              }
            />
            <ResourceMutation
              title={t('removeTeam')}
              destructive
              fields={fields}
              invalidate={keys}
              action={(data) =>
                removeTeam(id, resourceId.parse(data.get('team')))
              }
            />
          </div>
        )}
      </header>
      <Card>
        <ResourceFeedback query={teams} />
      </Card>
    </section>
  );
}
