import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/features/auth/session-context';
import { avatarSource } from '@/features/auth/profile';
import { Avatar, Dropdown } from '@/shared/ui';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { Link, useParams, useSearchParams } from 'react-router';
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
import { ComposerReferences } from './ComposerReferences';

export function Chats() {
  const { t, locale } = useLocale();
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const [search, setSearch] = useState('');
  const [directoryPage, setDirectoryPage] = useState(1);
  const { projectId } = useParams();
  const id = resourceId.safeParse(projectId);
  const projects = useProjects({
    page: directoryPage,
    search: search.trim(),
    status: '',
    priority: '',
  });
  const rows = !projects.isError ? projects.data?.data : undefined;
  return (
    <div className={styles.layout} data-selected={id.success || undefined}>
      <Card className={styles.directory}>
        <h1>{t('Chats')}</h1>

        <Input
          type="search"
          labelStyle="search"
          startIcon={<img src={searchIcon} alt="" />}
          label={t('searchProjects')}
          value={search}
          onChange={(event) => {
            setSearch(event.currentTarget.value);
            setDirectoryPage(1);
          }}
        />
        <h2>{t('projectChats')}</h2>
        {rows?.length ? (
          <nav aria-label={t('projectChats')} tabIndex={0}>
            {rows.map((project) => (
              <Link
                key={project.id}
                to={'/chats/' + project.id}
                aria-current={project.id === id.data ? 'page' : undefined}
              >
                <bdi>{project.name}</bdi>
                <small>
                  {[project.start_date, project.deadline]
                    .filter((value) => value != null)
                    .map((value) => date.format(new Date(value)))
                    .join(' – ')}
                  {rows.some(
                    (other) =>
                      other.id !== project.id &&
                      other.name === project.name &&
                      other.start_date === project.start_date &&
                      other.deadline === project.deadline,
                  ) && <bdi> #{project.id}</bdi>}
                </small>
              </Link>
            ))}
          </nav>
        ) : (
          <ResourceFeedback query={{ ...projects, data: 'empty' }} />
        )}
        {(directoryPage > 1 || (projects.data?.meta.last_page ?? 1) > 1) && (
          <div className={styles.messageActions}>
            <Button
              variant="outline"
              disabled={projects.isFetching || directoryPage === 1}
              onClick={() => setDirectoryPage(directoryPage - 1)}
            >
              {t('previous')}
            </Button>
            <Button
              variant="outline"
              disabled={
                projects.isFetching ||
                directoryPage >= (projects.data?.meta.last_page ?? 1)
              }
              onClick={() => setDirectoryPage(directoryPage + 1)}
            >
              {t('next')}
            </Button>
          </div>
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
  const [params] = useSearchParams();
  const target = resourceId.safeParse(params.get('message')).data;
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
  const highlighted = useRef<number | undefined>(undefined);
  useEffect(() => {
    const node = viewport.current;
    if (!node || !history) return;
    if (!target) highlighted.current = undefined;
    if (
      target &&
      highlighted.current !== target &&
      history.data.some((row) => row.id === target)
    ) {
      node
        .querySelector('#message-' + target)
        ?.scrollIntoView?.({ block: 'nearest' });
      shownPage.current = page;
      followLatest.current = false;
      highlighted.current = target;
      return;
    }
    if (shownPage.current !== page) {
      node.scrollTop = page === 1 ? node.scrollHeight : 0;
      shownPage.current = page;
      followLatest.current = page === 1;
    } else if (followLatest.current && page === 1) {
      node.scrollTop = node.scrollHeight;
    }
  }, [history, page, target]);
  const [draft, setDraft] = useState('');
  const [operation, setOperation] = useState<{
    id: number;
    message: string;
    type: 'edit' | 'delete';
  }>();
  const [showReferences, setShowReferences] = useState(false);
  const [file, setFile] = useState<{ id: number; name: string }>();
  const [mentions, setMentions] = useState<number[]>([]);
  const submitted = useRef(false);
  const formatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const number = new Intl.NumberFormat(locale);
  const time = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
  const client = useQueryClient();
  const queryKey = ['chat', projectId] as const;
  const mutation = useMutation({
    mutationFn: (payload: {
      text: string;
      parent?: number;
      file?: number;
      mentions: number[];
    }) => sendMessage(projectId, payload.text, payload.parent, payload),
    onSuccess: async (result) => {
      if (result === 'confirmed') {
        setDraft('');
        setFile(undefined);
        setMentions([]);
        setShowReferences(false);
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
    mutation.variables?.parent === reply?.id &&
    mutation.variables?.file === file?.id &&
    mutation.variables?.mentions.join() === mentions.join();
  const canWrite = messages.isSuccess && !!project.data && !project.isError;
  const validation =
    isAxiosError(mutation.error) && mutation.error.response?.status === 422;
  return (
    <section className={styles.conversation} aria-label={t('projectChats')}>
      <Card className={styles.header}>
        <Link className={styles.back} to="/chats">
          {t('projectChats')}
        </Link>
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
        tabIndex={0}
        role="region"
        aria-label={t('Chats')}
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
                id={'message-' + message.id}
                data-highlighted={target === message.id || undefined}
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
                  <div className={styles.messageHeading}>
                    <bdi>{message.sender.name}</bdi>
                    <time
                      dateTime={message.created_at}
                      title={formatter.format(new Date(message.created_at))}
                    >
                      {time.format(new Date(message.created_at))}
                    </time>
                  </div>
                  <p dir="auto">{message.message}</p>
                  <div className={styles.messageFooter}>
                    <small>
                      {message.is_edited && <>{t('messageEdited')} · </>}
                      {own
                        ? t('messageReaders') +
                          ' ' +
                          number.format(message.readers_count)
                        : t(
                            message.is_read_by_me
                              ? 'messageRead'
                              : 'messageUnread',
                          )}
                    </small>
                    {canWrite && (
                      <Dropdown
                        variant="actions"
                        label={t('messageActions')}
                        options={[
                          {
                            value: 'reply',
                            label: t('messageReply'),
                            disabled: mutation.isPending,
                          },
                          ...(canEdit
                            ? [{ value: 'edit', label: t('messageEdit') }]
                            : []),
                          ...(own
                            ? [{ value: 'delete', label: t('messageDelete') }]
                            : []),
                        ]}
                        onChange={(type) => {
                          if (type === 'reply') setReply(message);
                          if (type === 'edit' || type === 'delete')
                            setOperation({ ...message, type });
                        }}
                      />
                    )}
                  </div>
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
      {canWrite && operation && (
        <ResourceMutation
          key={operation.type + operation.id}
          title={t(operation.type === 'edit' ? 'messageEdit' : 'messageDelete')}
          onDialogClose={() => setOperation(undefined)}
          invalidate={[queryKey]}
          destructive={operation.type === 'delete'}
          fields={
            operation.type === 'edit' ? (
              <Input
                name="message"
                label={t('writeMessage')}
                defaultValue={operation.message}
                required
              />
            ) : (
              <p dir="auto">{operation.message}</p>
            )
          }
          action={(form) =>
            operation.type === 'edit'
              ? editMessage(operation.id, form.get('message'))
              : deleteMessage(operation.id)
          }
        />
      )}
      {((history?.meta.last_page ?? 1) > 1 || page > 1) && (
        <div className={styles.messageActions}>
          <Button
            variant="outline"
            disabled={messages.isFetching || page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            variant="outline"
            disabled={
              messages.isFetching || page >= (history?.meta.last_page ?? 1)
            }
            onClick={() => setPage(page + 1)}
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
            mutation.mutate({
              text,
              parent: reply?.id,
              file: file?.id,
              mentions,
            });
          }}
        >
          <Button
            type="button"
            variant="outline"
            iconOnly
            aria-label={t('chatReferences')}
            aria-expanded={showReferences}
            disabled={mutation.isPending}
            onClick={() => setShowReferences(!showReferences)}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path
                d="M8 13l6-6a2 2 0 0 1 3 3l-7 7a4 4 0 0 1-6-6l8-8a5 5 0 0 1 7 7l-7 7"
                strokeLinecap="round"
              />
            </svg>
          </Button>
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
          {file && (
            <p>
              <bdi>{file.name}</bdi>
            </p>
          )}
          {showReferences && (
            <ComposerReferences
              projectId={projectId}
              file={file}
              setFile={setFile}
              mentions={mentions}
              setMentions={setMentions}
              disabled={mutation.isPending}
            />
          )}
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
