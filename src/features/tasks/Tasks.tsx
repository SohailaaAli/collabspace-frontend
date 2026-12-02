import { useId, useRef, useState } from 'react';
import { z } from 'zod';
import { isAxiosError } from 'axios';
import add from '@/assets/add.svg';
import taskAdd from '@/assets/task-add.svg';
import searchIcon from '@/assets/search.svg';
import calendar from '@/assets/task-calendar.svg';
import userIcon from '@/assets/user.svg';
import chevron from '@/assets/chevron.svg';
import { useLocale } from '@/shared/locale';
import { useSession } from '@/features/auth/session-context';
import { useProjectTeams } from '@/features/teams/api';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { forbidden, resourceId } from '@/shared/api/resource';
import { Badge, Button, Card, Dropdown, Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { UnconfirmedTaskChange, useTasks } from './api';
import type { TaskFilters } from './api';
import {
  TaskCreateDialog,
  TaskAssignee,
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

export function Tasks({
  projectId,
  initialTask,
}: {
  projectId?: number;
  initialTask?: number;
}) {
  const { t, locale } = useLocale();
  const { profile } = useSession();
  const [filters, setFilters] = useState<TaskFilters>({});
  const [search, setSearch] = useState('');
  const [createFor, setCreateFor] = useState<TaskStatus>();
  const [detail, setDetail] = useState<number | undefined>(initialTask);
  const [operation, setOperation] = useState<'edit' | 'attach' | 'assign'>();
  const drag = useRef<Task | undefined>(undefined);
  const board = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<TaskStatus>();
  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('Pending');
  const columnPrefix = useId();
  const { query, mutation, move } = useTasks(
    projectId,
    projectId ? undefined : filters,
  );
  const data = query.isError ? undefined : query.data;
  const rosterProject = projectId ?? filters.project_id;
  const roster = useProjectTeams(rosterProject);
  const members = new Map(
    (roster.isError ? [] : (roster.data?.rows ?? []))
      .flatMap((team) => team.members)
      .map((member) => [member.id, member]),
  );
  const detailTask = data?.tasks.find((task) => task.id === detail);
  const detailProject = detailTask?.project_id ?? projectId;
  const visible = data?.tasks.filter((task) =>
    task.name
      .toLocaleLowerCase(locale)
      .includes(search.trim().toLocaleLowerCase(locale)),
  );
  const date = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const fullDate = new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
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
                  : undefined,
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
            labelStyle="search"
            startIcon={<img src={searchIcon} alt="" />}
          />
          <ProjectPicker />
          <Select variant="compact" label={t('taskScope')} name="scope">
            <option value="all">{t('allTasks')}</option>
            {profile && <option value="mine">{t('myTasks')}</option>}
          </Select>
          <Button type="submit" variant="outline">
            {t('apply')}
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
              <Input name="due_date" label={t('taskDueDate')} type="date" />
              <Select name="overdue" label={t('taskOverdue')}>
                <option value="">{t('allTasks')}</option>
                <option value="1">{t('overdueOnly')}</option>
                <option value="0">{t('notOverdue')}</option>
              </Select>
            </div>
          </details>
          <Button
            className={styles.create}
            endIcon={<img src={add} alt="" />}
            onClick={() => setCreateFor('Pending')}
          >
            {t('createTask')}
          </Button>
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
        <>
          <div
            className={styles.columnNavigation}
            role="group"
            aria-label={t('status')}
          >
            {taskStatuses.map((status, index) => (
              <Button
                key={status}
                variant="outline"
                aria-controls={columnPrefix + index}
                aria-pressed={mobileColumn === status}
                onClick={() => setMobileColumn(status)}
              >
                {t(status === 'Completed' ? 'completedTasks' : status)}
              </Button>
            ))}
          </div>
          <div ref={board} className={styles.board}>
            {taskStatuses.map((status, index) => {
              const title = t(
                status === 'Completed' ? 'completedTasks' : status,
              );
              const tasks =
                visible?.filter((task) => task.status === status) ?? [];
              return (
                <section
                  key={status}
                  id={columnPrefix + index}
                  className={styles.column}
                  data-mobile-active={mobileColumn === status || undefined}
                  data-column={index}
                  data-drop={target === status || undefined}
                  aria-label={title}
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
                  <div className={styles.columnHeading}>
                    <h2 tabIndex={-1}>{title}</h2>
                    <Dropdown
                      label={t('taskActions') + ': ' + title}
                      variant="actions"
                      options={[
                        {
                          value: 'add',
                          label: t('addTask'),
                          icon: <img src={add} alt="" />,
                        },
                      ]}
                      onChange={() => setCreateFor(status)}
                    />
                  </div>
                  <div className={styles.columnBody}>
                    <Button
                      className={styles.add}
                      variant="outline"
                      endIcon={<img src={taskAdd} alt="" />}
                      onClick={() => setCreateFor(status)}
                    >
                      {t('addTask')}
                    </Button>
                    <div
                      className={styles.taskList}
                      role="group"
                      aria-label={title}
                      tabIndex={tasks.length ? 0 : undefined}
                    >
                      {tasks.map((task) => {
                        const scope = task.project_id ?? projectId;
                        const assignee =
                          task.assignee ??
                          (scope === rosterProject && task.assigned_to
                            ? members.get(task.assigned_to)
                            : undefined);
                        return (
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
                            {task.description && (
                              <p dir="auto">{task.description}</p>
                            )}
                            <div className={styles.taskFooter}>
                              {assignee ? (
                                <TaskAssignee assignee={assignee} />
                              ) : task.assigned_to === null ? (
                                <span>{t('taskUnassigned')}</span>
                              ) : null}
                              {task.due_date && (
                                <time
                                  dateTime={task.due_date}
                                  title={fullDate.format(
                                    new Date(task.due_date),
                                  )}
                                >
                                  {date.format(new Date(task.due_date))}
                                  <img src={calendar} alt="" />
                                </time>
                              )}
                              <Dropdown
                                label={t('taskActions') + ': ' + task.name}
                                variant="actions"
                                options={[
                                  ...(scope
                                    ? [
                                        {
                                          value: 'assign',
                                          label: t(
                                            task.assigned_to
                                              ? 'reassignTask'
                                              : 'assignTask',
                                          ),
                                          icon: (
                                            <img
                                              className={styles.menuIcon}
                                              src={userIcon}
                                              alt=""
                                            />
                                          ),
                                        },
                                      ]
                                    : []),
                                  ...taskStatuses
                                    .filter((next) => next !== status)
                                    .map((next) => ({
                                      value: next,
                                      label: t('moveTask') + ': ' + t(next),
                                      disabled: mutation.isPending,
                                      icon: (
                                        <img
                                          className={styles.menuIcon}
                                          src={chevron}
                                          alt=""
                                        />
                                      ),
                                    })),
                                ]}
                                onChange={(value) => {
                                  if (value === 'assign') {
                                    setDetail(task.id);
                                    setOperation('assign');
                                  } else {
                                    const next = taskStatus.parse(value);
                                    setMobileColumn(next);
                                    requestAnimationFrame(() =>
                                      board.current
                                        ?.querySelector<HTMLElement>(
                                          `[data-column="${taskStatuses.indexOf(next)}"] h2`,
                                        )
                                        ?.focus(),
                                    );
                                    move(task, next);
                                  }
                                }}
                              />
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
      {createFor && (
        <TaskCreateDialog
          projectId={projectId ?? filters.project_id}
          status={createFor}
          onClose={() => setCreateFor(undefined)}
        />
      )}
      {detail && !operation && (
        <TaskDetailDialog
          projectId={detailProject}
          fallbackTask={detailTask}
          id={detail}
          onClose={() => setDetail(undefined)}
          onAction={setOperation}
        />
      )}
      {detail && operation && (
        <TaskOperation
          id={detail}
          action={operation}
          projectId={detailProject}
          fallbackTask={detailTask}
          onAssign={() => setOperation('assign')}
          onBack={() => setOperation(undefined)}
        />
      )}
    </section>
  );
}
