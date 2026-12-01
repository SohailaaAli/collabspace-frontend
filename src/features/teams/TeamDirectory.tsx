import { useState } from 'react';
import { Access } from '@/features/authorization/Access';
import { forbidden } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { createTeam, useTeamDirectory } from './api';
import { TeamCard } from './TeamCard';
import styles from './teams.module.css';

export function TeamDirectory({
  initialSearch = '',
}: {
  initialSearch?: string;
}) {
  const { t } = useLocale();
  const [search, setSearch] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const query = useTeamDirectory(search, page);
  const data = query.isError ? undefined : query.data;
  const denied = query.isError && forbidden(query.error);
  return (
    <section className={styles.stack}>
      <header className={styles.header}>
        <h1>{t('projectTeams')}</h1>
        {!denied && (
          <Access permission="createTeam">
            <ResourceMutation
              title={t('createTeam')}
              invalidate={[['teams'], ['projects'], ['dashboard']]}
              fields={
                <>
                  <Input
                    label={t('teamName')}
                    name="name"
                    required
                    maxLength={255}
                  />
                  <Input
                    label={t('description')}
                    name="description"
                    maxLength={1000}
                  />
                </>
              }
              action={(data) => createTeam(Object.fromEntries(data))}
            />
          </Access>
        )}
      </header>
      <form
        className={styles.search}
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setSearch(
            String(
              new FormData(event.currentTarget).get('search') ?? '',
            ).trim(),
          );
        }}
      >
        <Input
          type="search"
          name="search"
          defaultValue={search}
          label={t('searchTeams')}
          labelStyle="search"
        />
        <Button type="submit" variant="outline">
          {t('apply')}
        </Button>
      </form>
      {data?.data.length ? (
        <div className={styles.grid}>
          {data.data.map((team) => (
            <TeamCard key={team.id} team={team} />
          ))}
        </div>
      ) : (
        <Card>
          <ResourceFeedback
            query={{ ...query, data: 'empty' }}
            unavailable="teamDirectoryUnavailable"
          />
        </Card>
      )}
      {data && data.meta.last_page > 1 && (
        <div className={styles.actions}>
          <Button
            variant="outline"
            disabled={data.meta.current_page <= 1 || query.isFetching}
            onClick={() => setPage(data.meta.current_page - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            variant="outline"
            disabled={
              data.meta.current_page >= data.meta.last_page || query.isFetching
            }
            onClick={() => setPage(data.meta.current_page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
    </section>
  );
}
