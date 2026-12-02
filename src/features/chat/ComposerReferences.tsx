import { useState } from 'react';
import { useFiles } from '@/features/files/api';
import { useProjectTeams } from '@/features/teams/api';
import { useLocale } from '@/shared/locale';
import { Button, Checkbox, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import styles from './chat.module.css';

type FileReference = { id: number; name: string };

export function ComposerReferences({
  projectId,
  file,
  setFile,
  mentions,
  setMentions,
  disabled,
}: {
  projectId: number;
  file?: FileReference;
  setFile: (file: FileReference | undefined) => void;
  mentions: number[];
  setMentions: (ids: number[]) => void;
  disabled: boolean;
}) {
  const { t } = useLocale();
  const [page, setPage] = useState(1);
  const files = useFiles(projectId, page);
  const teams = useProjectTeams(projectId);
  const members = new Map(
    teams.data?.rows
      .flatMap((team) => team.members)
      .map((member) => [member.id, member]),
  );
  const rows = files.isError ? undefined : files.data?.data;
  const references =
    file && !rows?.some((row) => row.id === file.id)
      ? [file, ...(rows ?? [])]
      : rows;
  return (
    <div className={styles.references}>
      {references?.length ? (
        <Select
          label={t('chatAttachment')}
          value={file?.id ?? ''}
          disabled={disabled}
          onChange={(event) =>
            setFile(
              references.find(
                (row) => String(row.id) === event.currentTarget.value,
              ),
            )
          }
        >
          <option value="">{t('chatAttachment')}</option>
          {references.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </Select>
      ) : (
        <ResourceFeedback
          query={{ ...files, data: files.isSuccess ? 'empty' : undefined }}
        />
      )}
      {(page > 1 || (files.data?.meta.last_page ?? 1) > 1) && (
        <div className={styles.messageActions}>
          <Button
            type="button"
            variant="outline"
            disabled={disabled || files.isFetching || page === 1}
            onClick={() => setPage(page - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={
              disabled ||
              files.isFetching ||
              page >= (files.data?.meta.last_page ?? 1)
            }
            onClick={() => setPage(page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
      <fieldset disabled={disabled}>
        <legend>{t('chatMention')}</legend>
        {!teams.isError && members.size ? (
          [...members.values()].map((member) => (
            <Checkbox
              key={member.id}
              label={<bdi>{member.name}</bdi>}
              checked={mentions.includes(member.id)}
              onChange={(event) =>
                setMentions(
                  event.currentTarget.checked
                    ? [...mentions, member.id].sort((a, b) => a - b)
                    : mentions.filter((id) => id !== member.id),
                )
              }
            />
          ))
        ) : (
          <ResourceFeedback query={{ ...teams, data: teams.data?.state }} />
        )}
      </fieldset>
    </div>
  );
}
