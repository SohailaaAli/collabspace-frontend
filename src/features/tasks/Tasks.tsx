import { useRef, useState } from 'react';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import add from '@/assets/add.svg';
import searchIcon from '@/assets/search.svg';
import calendar from '@/assets/dashboard/calendar.svg';
import { useLocale } from '@/shared/locale';
import { useSession } from '@/features/auth/session-context';
import { forbidden, resourceId } from '@/shared/api/resource';
import { Badge, Button, Card, Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { UnconfirmedTaskChange, useTasks } from './api';
import type { TaskFilters } from './api';
import {
  TaskCreateDialog,
  TaskDetailDialog,
  TaskOperation,
  TaskOptions,
} from './TaskForms';
import {
  taskPriorities,
  taskPriority,
  taskStatus,
  taskStatuses,
} from './model';
import type { Task, TaskStatus } from './model';
import styles from './tasks.module.css';

const tones = {
  Low: 'success',
  Medium: 'warning',
  High: 'danger',
  Critical: 'danger',
} as const;

export function Tasks({ projectId }: { projectId?: number }) {
  const { t, locale } = useLocale();
  const { profile } = useSession();
  const [filters, setFilters] = useState<TaskFilters>({});
  const [search, setSearch] = useState('');
  const [createFor, setCreateFor] = useState<TaskStatus>();
  const [detail, setDetail] = useState<number>();
  const [operation, setOperation] = useState<'edit' | 'assign' | 'attach'>();
  const drag = useRef<Task | undefined>(undefined);
  const [target, setTarget] = useState<TaskStatus>();
  const { query, mutation, move } = useTasks(
    projectId,
    projectId ? undefined : filters,
  );
  const data = query.isError ? undefined : query.data;
  const visible = data?.tasks.filter((task) =>
    task.name
      .toLocaleLowerCase(locale)
      .includes(search.trim().toLocaleLowerCase(locale)),
  );
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const moveError = mutation.error;
  const validationError =
    isAxiosError(moveError) &&
    [409, 422].includes(moveError.response?.status ?? 0);
  return (
    <section className={styles.stack} aria-label={t('projectTasks')}>
      {!projectId && <h1 className="sr-only">{t('projectTasks')}</h1>}
      {!projectId && (
        <form
          className={styles.toolbar}
          onSubmit={(event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const scope = fields.get('scope');
            setSearch(String(fields.get('search') ?? ''));
            setFilters({
              project_id: resourceId.safeParse(fields.get('project_id')).data,
              assigned_to:
                scope === 'mine'
                  ? resourceId.safeParse(String(profile?.user.id ?? '')).data
                  : resourceId.safeParse(fields.get('assigned_to')).data,
              status: taskStatus.safeParse(fields.get('status')).data,
              priority: taskPriority.safeParse(fields.get('priority')).data,
              due_date: z.iso.date().safeParse(fields.get('due_date')).data,
              overdue:
                fields.get('overdue') === '1'
                  ? 1
                  : fields.get('overdue') === '0'
                    ? 0
                    : undefined,
            });
          }}
        >
          <Input
            label={t('taskSearch')}
            name="search"
            type="search"
            startIcon={<img src={searchIcon} alt="" />}
          />
          <Input
            label={t('projectId')}
            name="project_id"
            inputMode="numeric"
            pattern="[1-9][0-9]*"
          />
          <Select label={t('taskScope')} name="scope">
            <option value="all">{t('allTasks')}</option>
            {profile && <option value="mine">{t('myTasks')}</option>}
          </Select>
          <Button type="submit" variant="outline">
            {t('apply')}
          </Button>
          <Button
            className={styles.create}
            endIcon={<img src={add} alt="" />}
            onClick={() => setCreateFor('Pending')}
          >
            {t('createTask')}
          </Button>
          <details className={styles.filters}>
            <summary>{t('taskFilters')}</summary>
            <div className={styles.toolbar}>
              <Select name="status" label={t('status')}>
                <option value="">{t('allStatuses')}</option>
                <TaskOptions values={taskStatuses} />
              </Select>
              <Select name="priority" label={t('priority')}>
                <option value="">{t('allPriorities')}</option>
                <TaskOptions values={taskPriorities} />
              </Select>
              <Input
                name="assigned_to"
                label={t('assigneeId')}
                inputMode="numeric"
                pattern="[1-9][0-9]*"
              />
              <Input name="due_date" label={t('taskDueDate')} type="date" />
              <Select name="overdue" label={t('taskOverdue')}>
                <option value="">{t('unspecified')}</option>
                <option value="1">{t('overdueOnly')}</option>
                <option value="0">{t('notOverdue')}</option>
              </Select>
            </div>
          </details>
        </form>
      )}
      {(!data || data.incomplete) && (
        <Card>
          <ResourceFeedback
            unavailable="projectTasksUnavailable"
            query={{
              ...query,
              data: data?.incomplete ? 'unmapped' : undefined,
            }}
          />
        </Card>
      )}
      {data && !data.incomplete && !visible?.length && (
        <p role="status">{t('noEntries')}</p>
      )}
      {mutation.isPending && <p role="status">{t('working')}</p>}
      {mutation.isError && (
        <p role="alert">
          {t(
            moveError instanceof UnconfirmedTaskChange
              ? 'unconfirmed'
              : forbidden(moveError)
                ? 'accessDenied'
                : validationError
                  ? 'taskTransitionRejected'
                  : 'mutationFailed',
          )}
        </p>
      )}
      {mutation.isSuccess && (
        <p className="sr-only" role="status">
          {t('operationDone')}
        </p>
      )}
      {(!query.isError || data) && (
        <div className={styles.board}>
          {taskStatuses.map((status, index) => (
            <section
              key={status}
              className={styles.column}
              data-column={index}
              data-drop={target === status || undefined}
              aria-label={t(status)}
              onDragOver={(event) => {
                if (
                  !drag.current ||
                  drag.current.status === status ||
                  mutation.isPending
                )
                  return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setTarget(status);
              }}
              onDragLeave={(event) => {
                if (!(
                  event.relatedTarget instanceof Node &&
                  event.currentTarget.contains(event.relatedTarget)
                ))
                  setTarget(undefined);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (drag.current) move(drag.current, status);
                drag.current = undefined;
                setTarget(undefined);
              }}
            >
              <h2 tabIndex={-1}>{t(status)}</h2>
              <div className={styles.columnBody}>
                <Button
                  className={styles.add}
                  variant="outline"
                  endIcon={<img src={add} alt="" />}
                  onClick={() => setCreateFor(status)}
                >
                  {t('addTask')}
                </Button>
                {visible
                  ?.filter((task) => task.status === status)
                  .map((task) => (
                    <Card
                      className={styles.task}
                      key={task.id}
                      draggable={!mutation.isPending}
                      onDragStart={(event) => {
                        drag.current = task;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData(
                          'text/plain',
                          String(task.id),
                        );
                      }}
                      onDragEnd={() => {
                        drag.current = undefined;
                        setTarget(undefined);
                      }}
                    >
                      <div className={styles.taskHeading}>
                        <button
                          type="button"
                          dir="auto"
                          onClick={() => setDetail(task.id)}
                        >
                          {task.name}
                        </button>
                        {task.priority && (
                          <Badge tone={tones[task.priority]}>
                            {t(task.priority)}
                          </Badge>
                        )}
                      </div>
                      {task.description && <p dir="auto">{task.description}</p>}
                      {task.due_date && (
                        <time dateTime={task.due_date}>
                          <img src={calendar} alt="" />{' '}
                          {date.format(new Date(task.due_date))}
                        </time>
                      )}
                      <Select
                        label={t('moveTask')}
                        value={task.status}
                        disabled={mutation.isPending}
                        onChange={(event) => {
                          const next = taskStatus.parse(
                            event.currentTarget.value,
                          );
                          const board = event.currentTarget.closest(
                            '.' + styles.board,
                          );
                          board
                            ?.querySelector<HTMLElement>(
                              '[data-column="' +
                                taskStatuses.indexOf(next) +
                                '"] h2',
                            )
                            ?.focus();
                          move(task, next);
                        }}
                      >
                        <TaskOptions values={taskStatuses} />
                      </Select>
                    </Card>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {createFor && (
        <TaskCreateDialog
          projectId={projectId ?? filters.project_id}
          allowAssignee={!projectId}
          status={createFor}
          onClose={() => setCreateFor(undefined)}
        />
      )}
      {detail && !operation && (
        <TaskDetailDialog
          id={detail}
          allowAssignee={!projectId}
          onClose={() => setDetail(undefined)}
          onAction={setOperation}
        />
      )}
      {detail && operation && (
        <TaskOperation
          id={detail}
          action={operation}
          onBack={() => setOperation(undefined)}
        />
      )}
    </section>
  );
}
