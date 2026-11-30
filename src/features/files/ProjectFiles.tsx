import { useContext, useEffect, useRef, useState } from 'react';
import { SessionContext } from '@/features/auth/session-context';
import { Link } from 'react-router';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { forbidden, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button, Input, Modal } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import pdf from './pdf.svg';
import code from '@/assets/dashboard/file-code.png';
import sql from '@/assets/dashboard/file-sql.png';
import download from './download.svg';
import {
  deleteFile,
  downloadFile,
  previewTypes,
  readImagePreview,
  maxUploadBytes,
  uploadProjectFile,
  useFiles,
} from './api';
import type { FileRow } from './model';
import styles from './files.module.css';

export function ProjectFiles({ id }: { id?: number } = {}) {
  const { t, locale } = useLocale();
  const [project, setProject] = useState<number>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const scope = id ?? project;
  const query = useFiles(scope, page);
  const recent = useFiles(scope);
  const rows = query.data?.data ?? [];
  const filtered = rows.filter((file) =>
    file.name
      .toLocaleLowerCase(locale)
      .includes(search.trim().toLocaleLowerCase(locale)),
  );
  const recentRows = [...(recent.data?.data ?? [])]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .slice(0, 3);
  const meta = query.data?.meta;
  const numbers = new Intl.NumberFormat(locale);
  const upload = !query.isPending && !query.isError && (
    <ResourceMutation
      title={t('uploadFile')}
      fields={
        <>
          {scope === undefined && <ProjectPicker required />}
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
      invalidate={[['files'], ['projects'], ['dashboard']]}
      validationMessage={t('checkDetails')}
      action={(data) => {
        const file = data.get('file');
        if (!(file instanceof File)) throw new Error('Expected file');
        return uploadProjectFile(
          scope ?? resourceId.parse(data.get('project_id')),
          file,
          String(data.get('name') ?? '').trim(),
        );
      }}
    />
  );
  return (
    <section className={styles.stack}>
      {id === undefined && (
        <header className={styles.row}>
          <div>
            <Link to="/">{t('Dashboard')}</Link>
            <h1>{t('projectFiles')}</h1>
          </div>
          <form
            className={styles.row}
            onSubmit={(event) => {
              event.preventDefault();
              const selected = resourceId.safeParse(
                new FormData(event.currentTarget).get('project_id'),
              );
              setProject(selected.data);
              setPage(1);
            }}
          >
            <Input
              label={t('searchFiles')}
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
            />
            <ProjectPicker />
            <Button type="submit" variant="outline">
              {t('apply')}
            </Button>
          </form>
        </header>
      )}
      <div className={id === undefined ? styles.panel : styles.stack}>
        <section className={styles.stack} aria-labelledby="recent-files">
          <h2 id="recent-files">{t('recentFiles')}</h2>
          {recentRows.length > 0 ? (
            <FileGrid rows={recentRows} />
          ) : (
            <ResourceFeedback query={{ ...recent, data: 'empty' }} />
          )}
        </section>
        <section className={styles.stack} aria-labelledby="all-files">
          <div className={styles.row}>
            <h2 id="all-files">{t('allFiles')}</h2>
            <div className={styles.fileActions}>
              {id !== undefined && (
                <Input
                  label={t('searchFiles')}
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                />
              )}
              {upload}
            </div>
          </div>
          {filtered.length > 0 ? (
            <FileGrid rows={filtered} anchors={id === undefined} manage />
          ) : (
            <ResourceFeedback query={{ ...query, data: 'empty' }} />
          )}
          {meta && meta.last_page > 1 && (
            <nav className={styles.pager} aria-label={t('allFiles')}>
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                {t('previous')}
              </Button>
              <bdi dir="ltr">
                {numbers.format(meta.current_page)} /{' '}
                {numbers.format(meta.last_page)}
              </bdi>
              <Button
                variant="outline"
                disabled={page >= meta.last_page}
                onClick={() => setPage(page + 1)}
              >
                {t('next')}
              </Button>
            </nav>
          )}
        </section>
      </div>
    </section>
  );
}

export function FileGrid({
  rows,
  anchors = false,
  manage = false,
}: {
  rows: FileRow[];
  anchors?: boolean;
  manage?: boolean;
}) {
  return (
    <ul className={styles.grid}>
      {rows.map((file) => (
        <FileEntry key={file.id} file={file} anchor={anchors} manage={manage} />
      ))}
    </ul>
  );
}

function FileEntry({
  file,
  anchor,
  manage,
}: {
  file: FileRow;
  anchor: boolean;
  manage: boolean;
}) {
  const { t, locale } = useLocale();
  const [state, setState] = useState<'idle' | 'pending' | 'denied' | 'failed'>(
    'idle',
  );
  const target = useRef<HTMLLIElement>(null);
  const [preview, setPreview] = useState(false);
  const session = useContext(SessionContext);
  const owner =
    session?.status === 'authenticated' &&
    file.uploader &&
    String(session.profile?.user.id) === String(file.uploader.id);
  const anchorId = anchor ? 'file-' + file.id : undefined;
  useEffect(() => {
    if (anchorId && window.location.hash === '#' + anchorId) {
      target.current?.scrollIntoView({ block: 'nearest' });
      target.current?.focus({ preventScroll: true });
    }
  }, [anchorId]);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const bytes = new Intl.NumberFormat(locale, { style: 'unit', unit: 'byte' });
  const mime = file.mime_type?.split(';', 1)[0].trim().toLowerCase() ?? '';
  const extension = /\.([a-z0-9]{1,12})$/i.exec(file.name)?.[1].toLowerCase();
  const fallback =
    !mime || ['application/octet-stream', 'text/plain'].includes(mime);
  const icon =
    mime === 'application/pdf' || (fallback && extension === 'pdf')
      ? pdf
      : ['application/sql', 'text/x-sql', 'application/x-sql'].includes(mime) ||
          (fallback && extension === 'sql')
        ? sql
        : /(?:javascript|typescript|json|ecmascript)/.test(mime) ||
            (fallback &&
              extension &&
              /^(jsx?|tsx?|mjs|cjs|json|css|html|py)$/.test(extension))
          ? code
          : undefined;
  return (
    <li
      id={anchorId}
      ref={target}
      tabIndex={anchor ? -1 : undefined}
      className={styles.entry}
    >
      <span
        className={styles.typeIcon}
        data-pdf={icon === pdf || undefined}
        aria-hidden="true"
      >
        {icon ? (
          <img src={icon} alt="" />
        ) : (
          <svg
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="none"
            stroke="currentColor"
          >
            <path d="M6 3h8l4 4v14H6zM14 3v5h4" />
          </svg>
        )}
      </span>
      <div>
        <strong>
          <bdi>{file.name}</bdi>
        </strong>
        {file.uploader && (
          <small>
            <bdi>{file.uploader.name}</bdi>
          </small>
        )}
        <small>
          <bdi>{file.file_size_formatted ?? bytes.format(file.file_size)}</bdi>
          {' · '}
          <time dateTime={file.created_at}>
            {date.format(new Date(file.created_at))}
          </time>
        </small>
        {(state === 'denied' || state === 'failed') && (
          <small role="alert">
            {t(state === 'denied' ? 'accessDenied' : 'loadFailed')}
          </small>
        )}
      </div>
      <div className={styles.entryActions}>
        {previewTypes.includes(mime) && file.file_size <= maxUploadBytes && (
          <Button
            variant="outline"
            onClick={() => setPreview(true)}
            aria-label={t('previewFile') + ' ' + file.name}
          >
            {t('previewFile')}
          </Button>
        )}
        {owner && manage && (
          <ResourceMutation
            title={t('deleteFile')}
            destructive
            fields={<bdi>{file.name}</bdi>}
            invalidate={[['files'], ['projects'], ['dashboard']]}
            action={() => deleteFile(file.id)}
          />
        )}
        <Button
          variant="outline"
          iconOnly
          disabled={state === 'pending'}
          aria-label={t('downloadFile') + ' ' + file.name}
          onClick={async () => {
            setState('pending');
            try {
              await downloadFile(file.id, file.name);
              setState('idle');
            } catch (error) {
              setState(forbidden(error) ? 'denied' : 'failed');
            }
          }}
        >
          <img src={download} alt="" />
        </Button>
      </div>
      {preview && (
        <ImagePreview file={file} onClose={() => setPreview(false)} />
      )}
    </li>
  );
}

function ImagePreview({
  file,
  onClose,
}: {
  file: FileRow;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const [url, setUrl] = useState<string>();
  const [failure, setFailure] = useState<'accessDenied' | 'loadFailed'>();
  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void readImagePreview(file.id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setFailure(forbidden(error) ? 'accessDenied' : 'loadFailed');
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file.id]);
  return (
    <Modal open title={t('previewFile')} onClose={onClose}>
      {failure ? (
        <p role="alert">{t(failure)}</p>
      ) : url ? (
        <img
          className={styles.preview}
          src={url}
          alt={file.name}
          onError={() => setFailure('loadFailed')}
        />
      ) : (
        <p role="status">{t('working')}</p>
      )}
    </Modal>
  );
}
