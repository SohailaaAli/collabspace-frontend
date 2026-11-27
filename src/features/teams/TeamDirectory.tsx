import { useState } from 'react';
import { Access } from '@/features/authorization/Access';
import { forbidden } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { createTeam, useTeamDirectory } from './api';
import styles from './teams.module.css';

export function TeamDirectory() {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const query = useTeamDirectory(search);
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
        className={styles.actions}
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(
            String(
              new FormData(event.currentTarget).get('search') ?? '',
            ).trim(),
          );
        }}
      >
        <Input type="search" name="search" label={t('searchTeams')} />
        <Button type="submit" variant="outline">
          {t('apply')}
        </Button>
      </form>
      <Card>
        <ResourceFeedback
          query={query}
          unavailable="teamDirectoryUnavailable"
        />
      </Card>
    </section>
  );
}
