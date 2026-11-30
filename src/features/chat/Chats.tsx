import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/features/auth/session-context';
import { avatarSource } from '@/features/auth/profile';
import { Avatar } from '@/shared/ui';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { Link, useParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import send from '@/assets/dashboard/send.svg';
import searchIcon from '@/assets/search.svg';
import { useProjects, useProjectSummary } from '@/features/projects/api';
import { forbidden, recoverable, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input, StateMessage } from '@/shared/ui';
import { MarkReadButton } from '@/shared/ui/MarkReadButton';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import {
  deleteMessage,
  editMessage,
  markProjectMessagesRead,
  sendMessage,
  useMessages,
} from './api';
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

        <Input
          type="search"
          labelStyle="search"
          startIcon={<img src={searchIcon} alt="" />}
          label={t('searchProjects')}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <h2>{t('projectChats')}</h2>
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
  const { t, locale } = useLocale();
  const { profile } = useSession();
  const [page, setPage] = useState(1);
  const [reply, setReply] = useState<{ id: number; message: string }>();
  const project = useProjectSummary(projectId);
  const messages = useMessages(projectId, page);
  const history =
    !messages.isError && typeof messages.data === 'object'
      ? messages.data
      : undefined;
  const viewport = useRef<HTMLDivElement>(null);
  const followLatest = useRef(true);
  const shownPage = useRef<number | undefined>(undefined);
  useEffect(() => {
    const node = viewport.current;
    if (!node || !history) return;
    if (shownPage.current !== page) {
      node.scrollTop = page === 1 ? node.scrollHeight : 0;
      shownPage.current = page;
      followLatest.current = page === 1;
    } else if (followLatest.current && page === 1) {
      node.scrollTop = node.scrollHeight;
    }
  }, [history, page]);
  const [draft, setDraft] = useState('');
  const submitted = useRef(false);
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const number = new Intl.NumberFormat(locale);
  const client = useQueryClient();
  const queryKey = ['chat', projectId] as const;
  const mutation = useMutation({
    mutationFn: (payload: { text: string; parent?: number }) =>
      sendMessage(projectId, payload.text, payload.parent),
    onSuccess: async (result) => {
      if (result === 'confirmed') {
        setDraft('');
        setReply(undefined);
        setPage(1);
        followLatest.current = true;
      }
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
  const duplicate =
    uncertain &&
    mutation.variables?.text === text &&
    mutation.variables?.parent === reply?.id;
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
      <div
        className={history?.data.length ? styles.history : styles.messages}
        ref={viewport}
        onScroll={(event) => {
          const node = event.currentTarget;
          followLatest.current =
            node.scrollHeight - node.clientHeight - node.scrollTop < 48;
        }}
      >
        {project.isError ? (
          <ResourceFeedback query={{ ...project, data: undefined }} />
        ) : history?.data.length ? (
          history.data.map((message) => {
            const own =
              profile?.user.id !== undefined &&
              String(profile.user.id) === String(message.sender.id);
            const canEdit =
              own || profile?.user.roles.includes('Administrator');
            return (
              <article
                key={message.id}
                className={styles.message}
                data-own={own || undefined}
              >
                {!own && (
                  <Avatar
                    name={message.sender.name}
                    src={avatarSource(message.sender.avatar_url ?? null)}
                    size="small"
                  />
                )}
                <div className={styles.bubble}>
                  <small>
                    <bdi>{message.sender.name}</bdi> ·{' '}
                    <time dateTime={message.created_at}>
                      {formatter.format(new Date(message.created_at))}
                    </time>
                  </small>
                  <p dir="auto">{message.message}</p>
                  {message.is_edited && <small>{t('messageEdited')} </small>}
                  <small>
                    {own
                      ? t('messageReaders') +
                        ' ' +
                        number.format(message.readers_count)
                      : t(message.is_read_by_me ? 'messageRead' : 'unreadOnly')}
                  </small>
                  {canWrite && (
                    <div className={styles.messageActions}>
                      <Button
                        variant="outline"
                        disabled={mutation.isPending}
                        onClick={() => setReply(message)}
                      >
                        {t('messageReply')}
                      </Button>
                      {canEdit && (
                        <ResourceMutation
                          title={t('messageEdit')}
                          invalidate={[queryKey]}
                          fields={
                            <Input
                              name="message"
                              label={t('writeMessage')}
                              defaultValue={message.message}
                              required
                            />
                          }
                          action={(form) =>
                            editMessage(message.id, form.get('message'))
                          }
                        />
                      )}
                      {own && (
                        <ResourceMutation
                          title={t('messageDelete')}
                          destructive
                          invalidate={[queryKey]}
                          fields={<p dir="auto">{message.message}</p>}
                          action={() => deleteMessage(message.id)}
                        />
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <ResourceFeedback
            unavailable="chatHistoryUnavailable"
            query={{
              ...messages,
              data:
                typeof messages.data === 'string'
                  ? messages.data
                  : history
                    ? 'empty'
                    : undefined,
            }}
          />
        )}
      </div>
      {history && history.meta.last_page > 1 && (
        <div className={styles.messageActions}>
          <Button
            variant="outline"
            disabled={messages.isFetching || history.meta.current_page <= 1}
            onClick={() => setPage(history.meta.current_page - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            variant="outline"
            disabled={
              messages.isFetching ||
              history.meta.current_page >= history.meta.last_page
            }
            onClick={() => setPage(history.meta.current_page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
      {reply && (
        <div className={styles.messageActions}>
          <bdi>{reply.message}</bdi>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => setReply(undefined)}
          >
            {t('close')}
          </Button>
        </div>
      )}
      {canWrite && (
        <form
          className={styles.composer}
          onSubmit={(event) => {
            event.preventDefault();
            if (!text || duplicate || submitted.current) return;
            submitted.current = true;
            mutation.mutate({ text, parent: reply?.id });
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
