import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useProjectOptions } from '@/features/projects/api';
import { useTeamDirectory } from '@/features/teams/api';
import { useFiles } from '@/features/files/api';
import { readTasks } from '@/features/tasks/api';
import { useLocale } from '@/shared/locale';
import { Button, Input } from '@/shared/ui';
import removeIcon from './search-remove.svg';
import styles from './search.module.css';

type Props = {
  recent: string[];
  onRecent: (recent: string[]) => void;
  onClose: () => void;
};
export function GlobalSearch({ recent, onRecent, onClose }: Props) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(input.trim()), 300);
    return () => clearTimeout(timer);
  }, [input]);
  return (
    <div
      className={styles.search}
      onKeyDown={(event) => {
        if (
          event.target !== inputRef.current ||
          !['ArrowDown', 'ArrowUp'].includes(event.key)
        )
          return;
        const links = event.currentTarget.querySelectorAll('a');
        const target = links[event.key === 'ArrowDown' ? 0 : links.length - 1];
        if (target) {
          event.preventDefault();
          target.focus();
        }
      }}
    >
      <Input
        label={t('search')}
        ref={inputRef}
        type="search"
        autoComplete="off"
        value={input}
        onChange={(event) => setInput(event.currentTarget.value)}
      />
      {query === input.trim() && query.length >= 2 ? (
        <Results
          key={query}
          query={query}
          onChoose={() => {
            onRecent(
              [query, ...recent.filter((item) => item !== query)].slice(0, 5),
            );
            onClose();
          }}
        />
      ) : (
        <section>
          <h3>{t('searchRecent')}</h3>
          {recent.map((item) => (
            <div key={item} className={styles.recent}>
              <Button variant="secondary" onClick={() => setInput(item)}>
                <bdi>{item}</bdi>
              </Button>
              <Button
                variant="secondary"
                aria-label={t('searchRemove') + ' ' + item}
                onClick={() => onRecent(recent.filter((term) => term !== item))}
              >
                <img src={removeIcon} alt="" />
              </Button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Results({ query, onChoose }: { query: string; onChoose: () => void }) {
  const { t, locale } = useLocale();
  const navigate = useNavigate();
  const projects = useProjectOptions(query);
  const teams = useTeamDirectory(query);
  const files = useFiles();
  const tasks = useQuery({
    queryKey: ['tasks', 'search-page'],
    retry: false,
    queryFn: ({ signal }) => readTasks(undefined, undefined, signal),
  });
  const matches = (name: string) =>
    name.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale));
  const groups = [
    {
      label: t('Projects'),
      rows: (projects.data ?? []).map((item) => ({
        name: item.name,
        to: '/projects/' + item.id,
      })),
    },
    {
      label: t('projectTeams'),
      rows: (teams.data?.data ?? []).map((item) => ({
        name: item.name,
        to: '/teams?search=' + encodeURIComponent(item.name),
      })),
    },
    {
      label: t('Tasks'),
      rows: (tasks.data?.tasks ?? [])
        .filter((item) => matches(item.name))
        .map((item) => ({ name: item.name, to: '/tasks?task=' + item.id })),
    },
    {
      label: t('projectFiles'),
      rows: (files.data?.data ?? [])
        .filter((item) => matches(item.name))
        .map((item) => ({ name: item.name, to: '/files#file-' + item.id })),
    },
  ];
  const pending = [projects, teams, tasks, files].some(
    (item) => item.isPending,
  );
  const incomplete =
    [projects, teams, tasks, files].some((item) => item.isError) ||
    tasks.data?.incomplete;
  return (
    <div
      onKeyDown={(event) => {
        if (
          event.key !== 'ArrowDown' &&
          event.key !== 'ArrowUp' &&
          event.key !== 'Enter'
        )
          return;
        const links = Array.from(event.currentTarget.querySelectorAll('a'));
        const focused = links.indexOf(
          document.activeElement as HTMLAnchorElement,
        );
        if (!links.length || focused < 0) return;
        event.preventDefault();
        if (event.key === 'Enter') {
          onChoose();
          void navigate(
            links[focused].pathname +
              links[focused].search +
              links[focused].hash,
          );
        } else
          links[
            (focused + (event.key === 'ArrowDown' ? 1 : links.length - 1)) %
              links.length
          ].focus();
      }}
    >
      <p className={styles.scope}>{t('searchScope')}</p>
      {pending && <p role="status">{t('working')}</p>}
      {incomplete && <p role="status">{t('searchPartial')}</p>}
      {groups.map(
        (group) =>
          group.rows.length > 0 && (
            <section key={group.label} className={styles.group}>
              <h3>{group.label}</h3>
              <ul>
                {group.rows.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} onClick={onChoose}>
                      <bdi>{item.name}</bdi>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
      {!pending && !groups.some((group) => group.rows.length) && (
        <p role="status">{t('noMatch')}</p>
      )}
    </div>
  );
}
