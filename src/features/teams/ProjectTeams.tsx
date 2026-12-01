import { useState } from 'react';
import { Link } from 'react-router';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Card } from '@/shared/ui';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  assignTeam,
  removeTeam,
  useProjectTeams,
  useTeamDirectory,
} from './api';
import { TeamCard, teamInvalidations } from './TeamCard';
import styles from './teams.module.css';

export function ProjectTeams({ id }: { id: number }) {
  const { t } = useLocale();
  const teams = useProjectTeams(id);
  const rows = teams.isError ? undefined : teams.data?.rows;
  return (
    <section className={styles.stack}>
      <header className={styles.header}>
        <h2>{t('projectTeams')}</h2>
        <div className={styles.actionGroup}>
          <Link className={styles.teamLink} to="/teams">
            {t('browseTeams')}
          </Link>
          {teams.isSuccess && teams.data.state !== 'unmapped' && (
            <ResourceMutation
              title={t('assignTeam')}
              fields={
                <TeamOptions assigned={rows?.map((team) => team.id) ?? []} />
              }
              validationMessage={t('checkDetails')}
              invalidate={teamInvalidations}
              action={(data) =>
                assignTeam(id, resourceId.parse(data.get('team')))
              }
            />
          )}
        </div>
      </header>
      {rows?.length ? (
        <div className={styles.projectGrid}>
          {rows.map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              actions={
                <ResourceMutation
                  title={t('removeTeam')}
                  destructive
                  invalidate={teamInvalidations}
                  fields={<bdi>{team.name}</bdi>}
                  action={() => removeTeam(id, team.id)}
                />
              }
            />
          ))}
        </div>
      ) : (
        <Card>
          <ResourceFeedback
            query={{ ...teams, data: teams.data?.state }}
            unavailable="projectTeamsUnavailable"
          />
        </Card>
      )}
    </section>
  );
}
function TeamOptions({ assigned }: { assigned: readonly number[] }) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');

  const query = useTeamDirectory(search.trim());
  const rows = query.isError
    ? undefined
    : query.data?.data.filter((team) => !assigned.includes(team.id));
  return (
    <div className={styles.stack}>
      <NamedCombobox
        label={t('teamName')}
        placeholder={t('selectTeam')}
        required
        name="team"
        search={search}
        onSearch={setSearch}
        options={rows ?? []}
      />
      {!rows?.length && (
        <ResourceFeedback query={{ ...query, data: 'empty' }} />
      )}
    </div>
  );
}
