import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useLocale } from '@/shared/locale';
import { Button, Input, Modal, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { forbidden } from '@/shared/api/resource';
import {
  assignTask,
  attachTaskFile,
  createTask,
  editTask,
  taskInvalidations,
  useTaskDetail,
} from './api';
import { taskCreate, taskPriorities, taskStatuses } from './model';
import type { TaskStatus } from './model';
import styles from './tasks.module.css';

export function TaskOptions({
  values,
}: {
  values: typeof taskPriorities | typeof taskStatuses;
}) {
  const { t } = useLocale();
  return values.map((value) => (
    <option key={value} value={value}>
      {t(value)}
    </option>
  ));
}

export function TaskCreateDialog({
  projectId,
  status,
  onClose,
  allowAssignee = true,
}: {
  projectId?: number;
  status: TaskStatus;
  onClose: () => void;
  allowAssignee?: boolean;
}) {
  const { t } = useLocale();
  const [invalid, setInvalid] = useState(false);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: createTask,
    onSettled: async () => {
      await Promise.all(
        taskInvalidations.map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation.isPending || mutation.isSuccess) return;
    const fields = new FormData(event.currentTarget);
    const parsed = taskCreate.safeParse({
      project_id: projectId ? String(projectId) : fields.get('project_id'),
      name: fields.get('name'),
      description: fields.get('description') || undefined,
      assigned_to: fields.get('assigned_to') || undefined,
      due_date: fields.get('due_date') || undefined,
      priority: fields.get('priority'),
      status: fields.get('status'),
    });
    setInvalid(!parsed.success);
    if (parsed.success) mutation.mutate(parsed.data);
  }
  const rejected =
    isAxiosError(mutation.error) && mutation.error.response?.status === 422;
  return (
    <Modal
      title={t('createTask')}
      open
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <form onSubmit={submit}>
        <fieldset
          className={styles.form}
          disabled={mutation.isPending || mutation.isSuccess}
        >
          <Input name="name" label={t('taskName')} required maxLength={255} />
          {!projectId && (
            <Input
              name="project_id"
              label={t('projectId')}
              required
              inputMode="numeric"
              pattern="[1-9][0-9]*"
            />
          )}
          <Input name="description" label={t('description')} />
          <div className={styles.fields}>
            <Select name="priority" label={t('priority')} required>
              <option value="">{t('unspecified')}</option>
              <TaskOptions values={taskPriorities} />
            </Select>
            <Select name="status" label={t('status')} defaultValue={status}>
              <TaskOptions values={taskStatuses} />
            </Select>
          </div>
          <div className={styles.fields}>
            <Input name="due_date" label={t('taskDueDate')} type="date" />
            {allowAssignee ? (
              <Input
                name="assigned_to"
                label={t('assigneeId')}
                inputMode="numeric"
                pattern="[1-9][0-9]*"
              />
            ) : (
              <p>{t('projectAssigneesUnavailable')}</p>
            )}
          </div>
          <Button type="submit" fullWidth>
            {t(mutation.isPending ? 'working' : 'createTask')}
          </Button>
        </fieldset>
        {(invalid || mutation.isError) && (
          <p role="alert">
            {t(
              invalid || rejected
                ? 'taskValidation'
                : forbidden(mutation.error)
                  ? 'accessDenied'
                  : 'mutationFailed',
            )}
          </p>
        )}
        {mutation.isSuccess && (
          <p role="status">
            {t(mutation.data === 'confirmed' ? 'operationDone' : 'unconfirmed')}
          </p>
        )}
      </form>
    </Modal>
  );
}

export function TaskDetailDialog({
  id,
  onClose,
  onAction,
  allowAssignee = true,
}: {
  id: number;
  onClose: () => void;
  onAction: (action: 'edit' | 'assign' | 'attach') => void;
  allowAssignee?: boolean;
}) {
  const { t, locale } = useLocale();
  const query = useTaskDetail(id);
  const data = query.data;
  const task = !query.isError && typeof data === 'object' ? data : undefined;
  return (
    <Modal title={t('taskDetails')} open onClose={onClose}>
      {task ? (
        <div className={styles.form}>
          <h3 dir="auto">{task.name}</h3>
          {task.description && <p dir="auto">{task.description}</p>}
          <p>
            {t(task.status)}
            {task.priority && ' · ' + t(task.priority)}
          </p>
          {task.assigned_to && (
            <p>
              {t('assigneeId')}{' '}
              {new Intl.NumberFormat(locale).format(task.assigned_to)}
            </p>
          )}
          <div className={styles.actions}>
            <Button
              variant="outline"
              disabled={!task.priority}
              onClick={() => onAction('edit')}
            >
              {t('editTask')}
            </Button>
            {allowAssignee && (
              <Button variant="outline" onClick={() => onAction('assign')}>
                {t('assignTask')}
              </Button>
            )}
            <Button variant="outline" onClick={() => onAction('attach')}>
              {t('uploadFile')}
            </Button>
          </div>
          {!allowAssignee && <p>{t('projectAssigneesUnavailable')}</p>}
        </div>
      ) : (
        <ResourceFeedback
          unavailable="projectTasksUnavailable"
          query={{
            ...query,
            data: typeof data === 'string' ? data : undefined,
          }}
        />
      )}
    </Modal>
  );
}

export function TaskOperation({
  id,
  action,
  onBack,
}: {
  id: number;
  action: 'edit' | 'assign' | 'attach';
  onBack: () => void;
}) {
  const { t } = useLocale();
  const query = useTaskDetail(id);
  const task = typeof query.data === 'object' ? query.data : undefined;
  if (!task) return null;
  const title = t(
    action === 'edit'
      ? 'editTask'
      : action === 'assign'
        ? 'assignTask'
        : 'uploadFile',
  );
  return (
    <>
      <ResourceMutation
        title={title}
        onDialogClose={onBack}
        invalidate={
          action === 'attach'
            ? [...taskInvalidations, ['files']]
            : taskInvalidations
        }
        fields={
          action === 'edit' ? (
            <div className={styles.form}>
              <Input
                label={t('taskName')}
                name="name"
                defaultValue={task.name}
                maxLength={255}
                required
              />
              <Select
                label={t('priority')}
                name="priority"
                defaultValue={task.priority ?? ''}
                required
              >
                <TaskOptions values={taskPriorities} />
              </Select>
              <Select
                label={t('status')}
                name="status"
                defaultValue={task.status}
                required
              >
                <TaskOptions values={taskStatuses} />
              </Select>
            </div>
          ) : action === 'assign' ? (
            <Input
              label={t('assigneeId')}
              name="assigned_to"
              inputMode="numeric"
              pattern="[1-9][0-9]*"
              required
            />
          ) : (
            <Input label={t('file')} name="file" type="file" required />
          )
        }
        action={(fields) => {
          if (action === 'edit')
            return editTask(id, {
              name: String(fields.get('name')),
              priority: taskPriorities.find(
                (value) => value === fields.get('priority'),
              )!,
              status: taskStatuses.find(
                (value) => value === fields.get('status'),
              )!,
            });
          if (action === 'assign')
            return assignTask(id, fields.get('assigned_to'));
          const file = fields.get('file');
          if (!(file instanceof File) || !file.name)
            throw new Error('Missing file');
          return attachTaskFile(id, file);
        }}
      />
    </>
  );
}
