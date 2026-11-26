import { useState } from 'react';
import { resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { downloadFile, uploadProjectFile, useProjectFiles } from './api';
import styles from './files.module.css';

export function ProjectFiles({ id }: { id: number }) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const query = useProjectFiles(id, search);
  const keys = [
    ['files', id],
    ['projects', id],
    ['projects', 'list'],
    ['dashboard'],
  ];
  const fileId = (
    <Input
      label={t('fileId')}
      name="id"
      required
      inputMode="numeric"
      pattern="[1-9][0-9]*"
    />
  );
  return (
    <section className={styles.stack}>
      <h2>{t('recentFiles')}</h2>
      <Card>
        <ResourceFeedback query={query} unavailable="projectFilesUnavailable" />
      </Card>
      <div className={styles.row}>
        <h2>{t('allFiles')}</h2>
        {!query.isPending && !query.isError && (
          <div className={styles.row}>
            <ResourceMutation
              title={t('uploadFile')}
              fields={
                <>
                  <Input
                    label={t('file')}
                    name="file"
                    required
                    type="file"
                    hint={t('fileLimit')}
                  />
                  <Input label={t('fileName')} name="name" />
                </>
              }
              invalidate={keys}
              action={(data) => {
                const file = data.get('file');
                if (!(file instanceof File)) throw new Error('Expected file');
                return uploadProjectFile(
                  id,
                  file,
                  String(data.get('name') ?? '').trim(),
                );
              }}
            />
            <ResourceMutation
              title={t('downloadFile')}
              fields={fileId}
              action={(data) => downloadFile(resourceId.parse(data.get('id')))}
            />
          </div>
        )}
      </div>
      <form
        className={styles.row}
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(
            String(
              new FormData(event.currentTarget).get('search') ?? '',
            ).trim(),
          );
        }}
      >
        <Input label={t('searchFiles')} name="search" type="search" />
        <Button type="submit" variant="outline">
          {t('apply')}
        </Button>
      </form>
      <Card>
        <ResourceFeedback query={query} unavailable="projectFilesUnavailable" />
      </Card>
    </section>
  );
}
