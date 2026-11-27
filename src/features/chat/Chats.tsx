import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import send from '@/assets/dashboard/send.svg';
import { useProjects, useProjectSummary } from '@/features/projects/api';
import { forbidden, recoverable, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input, StateMessage } from '@/shared/ui';
import { MarkReadButton } from '@/shared/ui/MarkReadButton';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { markProjectMessagesRead, sendMessage, useMessages } from './api';
import styles from './chat.module.css';

export function Chats() {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const { projectId } = useParams();
  const id = resourceId.safeParse(projectId);
  const projects = useProjects({
    page: 1,
    search: search.trim(),
    status: '',
    priority: '',
  });
  const rows = !projects.isError ? projects.data?.data : undefined;
  return (
    <div className={styles.layout}>
      <Card className={styles.directory}>
        <h1>{t('Chats')}</h1>
        <h2>{t('projectChats')}</h2>
        <Input
          type="search"
          label={t('searchProjects')}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        {rows?.length ? (
          <nav aria-label={t('projectChats')}>
            {rows.map((project) => (
              <Link
                key={project.id}
                to={'/chats/' + project.id}
                aria-current={project.id === id.data ? 'page' : undefined}
              >
                <bdi>{project.name}</bdi>
              </Link>
            ))}
          </nav>
        ) : (
          <ResourceFeedback query={{ ...projects, data: 'empty' }} />
        )}
      </Card>
      {id.success ? (
        <Conversation key={id.data} projectId={id.data} />
      ) : (
        <div className={styles.selection}>
          <StateMessage
            kind={projectId ? 'error' : 'empty'}
            title={t(projectId ? 'invalidProject' : 'selectChat')}
          />
        </div>
      )}
    </div>
  );
}

function Conversation({ projectId }: { projectId: number }) {
  const { t } = useLocale();
  const project = useProjectSummary(projectId);
  const messages = useMessages(projectId);
  const [draft, setDraft] = useState('');
  const submitted = useRef(false);
  const client = useQueryClient();
  const queryKey = ['chat', projectId] as const;
  const mutation = useMutation({
    mutationFn: (message: string) => sendMessage(projectId, message),
    onSuccess: async (result) => {
      if (result === 'confirmed') setDraft('');
      await client.invalidateQueries({ queryKey });
    },
    onSettled: () => {
      submitted.current = false;
    },
  });
  const denied = forbidden(messages.error) || forbidden(project.error);
  const text = draft.trim();
  const uncertain =
    mutation.data === 'unconfirmed' || recoverable(mutation.error);
  const duplicate = uncertain && mutation.variables === text;
  const canWrite = messages.isSuccess && !!project.data && !project.isError;
  const validation =
    isAxiosError(mutation.error) && mutation.error.response?.status === 422;
  return (
    <section className={styles.conversation} aria-label={t('projectChats')}>
      <Card className={styles.header}>
        <h2 dir="auto">
          {!denied && !project.isError
            ? (project.data?.name ?? t('projectChats'))
            : t('projectChats')}
        </h2>
        {canWrite && messages.data !== 'empty' && (
          <MarkReadButton
            action={() => markProjectMessagesRead(projectId)}
            queryKey={queryKey}
          />
        )}
      </Card>
      <div className={styles.messages}>
        {project.isError ? (
          <ResourceFeedback query={{ ...project, data: undefined }} />
        ) : (
          <ResourceFeedback
            unavailable="chatHistoryUnavailable"
            query={messages}
          />
        )}
      </div>
      {canWrite && (
        <form
          className={styles.composer}
          onSubmit={(event) => {
            event.preventDefault();
            if (!text || duplicate || submitted.current) return;
            submitted.current = true;
            mutation.mutate(text);
          }}
        >
          <Input
            label={t('writeMessage')}
            dir="auto"
            value={draft}
            disabled={mutation.isPending}
            onChange={(event) => {
              setDraft(event.currentTarget.value);
              if (mutation.isError && !uncertain) mutation.reset();
            }}
          />
          <Button
            className={styles.send}
            type="submit"
            iconOnly
            aria-label={t('sendMessage')}
            disabled={!text || duplicate || mutation.isPending}
          >
            <img src={send} alt="" />
          </Button>
          {mutation.isError && (
            <p role="alert">
              {t(
                uncertain
                  ? 'unconfirmed'
                  : forbidden(mutation.error)
                    ? 'accessDenied'
                    : validation
                      ? 'checkDetails'
                      : 'messageSendFailed',
              )}
            </p>
          )}
          {mutation.isSuccess && (
            <p role="status">
              {t(mutation.data === 'confirmed' ? 'messageSent' : 'unconfirmed')}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
