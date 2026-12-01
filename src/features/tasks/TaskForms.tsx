import { ProjectAssignee } from './ProjectAssignee';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useLocale } from '@/shared/locale';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { Button, Input, Modal, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { forbidden } from '@/shared/api/resource';
import taskIcon from '@/assets/dashboard/project-violet.svg';
import {
  assignTask,
  attachTaskFile,
  createTask,
  editTask,
  taskInvalidations,
  useTaskDetail,
} from './api';
import {
  taskCreate,
  taskPriorities,
  taskPriority,
  taskStatuses,
  taskStatus,
} from './model';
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
}: {
  projectId?: number;
  status: TaskStatus;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const [selectedProject, setSelectedProject] = useState<number>();
  const scope = projectId ?? selectedProject;
  const [invalid, setInvalid] = useState(false);
  const client = useQueryClient();
  const submitting = useRef(false);
  const mutation = useMutation({
    mutationFn: createTask,
    onSettled: async (result) => {
      await Promise.all(
        [...taskInvalidations, ['notifications']].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      );
      if (result === 'confirmed') onClose();
    },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || mutation.isSuccess) return;
    const fields = new FormData(event.currentTarget);
    const parsed = taskCreate.safeParse({
      project_id: projectId ? String(projectId) : fields.get('project_id'),
      assigned_to: fields.get('assigned_to') || undefined,
      name: fields.get('name'),
      description: fields.get('description') || undefined,
      due_date: fields.get('due_date') || undefined,
      priority: fields.get('priority'),
      status: fields.get('status'),
    });
    setInvalid(!parsed.success);
    if (parsed.success) {
      submitting.current = true;
      void mutation
        .mutateAsync(parsed.data)
        .catch(() => {
          // The mutation state drives the dialog error.
        })
        .finally(() => {
          submitting.current = false;
        });
    }
  }
  const rejected =
    isAxiosError(mutation.error) && mutation.error.response?.status === 422;
  return (
    <Modal
      title={t('createTask')}
      wide
      open
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <form noValidate onSubmit={submit}>
        <fieldset
          className={styles.form}
          disabled={mutation.isPending || mutation.isSuccess}
        >
          <Input
            name="name"
            label={t('taskName')}
            placeholder={t('taskName')}
            startIcon={
              <img className={styles.taskNameIcon} src={taskIcon} alt="" />
            }
            required
            maxLength={255}
          />
          {!projectId && (
            <ProjectPicker required onSelect={setSelectedProject} />
          )}
          <Input name="description" label={t('description')} />
          <div className={styles.fields}>
            <Select name="priority" label={t('priority')} required>
              <option value="">{t('selectPriority')}</option>
              <TaskOptions values={taskPriorities} />
            </Select>
            <Select name="status" label={t('status')} defaultValue={status}>
              <TaskOptions values={taskStatuses} />
            </Select>
          </div>
          <div className={styles.fields}>
            <Input name="due_date" label={t('taskDueDate')} type="date" />
            {scope && <ProjectAssignee key={scope} project={scope} />}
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
        {mutation.isSuccess && mutation.data === 'unconfirmed' && (
          <p role="status">{t('unconfirmed')}</p>
        )}
      </form>
    </Modal>
  );
}

export function TaskDetailDialog({
  id,
  projectId,
  onClose,
  onAction,
}: {
  id: number;
  projectId?: number;
  onClose: () => void;
  onAction: (action: 'edit' | 'attach' | 'assign') => void;
}) {
  const { t } = useLocale();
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
          {task.due_date && (
            <p>
              <time dateTime={task.due_date}>{task.due_date}</time>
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

            <Button variant="outline" onClick={() => onAction('attach')}>
              {t('uploadFile')}
            </Button>
            {(task.project_id ?? projectId) && (
              <Button variant="outline" onClick={() => onAction('assign')}>
                {t('assignTask')}
              </Button>
            )}
          </div>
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
  projectId,
  onAssign,
  onBack,
}: {
  id: number;
  action: 'edit' | 'attach' | 'assign';
  projectId?: number;
  onAssign: () => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const query = useTaskDetail(id);
  const task = typeof query.data === 'object' ? query.data : undefined;
  const scope = task?.project_id ?? projectId;
  if (action === 'assign' && scope && !forbidden(query.error))
    return (
      <ResourceMutation
        title={t('assignTask')}
        fields={<ProjectAssignee project={scope} required />}
        onDialogClose={onBack}
        onConfirmed={onBack}
        submitLabel={t('assignTask')}
        validationMessage={t('selectMember')}
        invalidate={[...taskInvalidations, ['notifications']]}
        action={(data) => assignTask(id, data.get('assigned_to'))}
      />
    );
  if (query.isError)
    return (
      <Modal title={t('taskDetails')} open onClose={onBack}>
        <ResourceFeedback query={{ ...query, data: undefined }} />
      </Modal>
    );
  if (!task || action === 'assign')
    return (
      <Modal title={t('taskDetails')} open onClose={onBack}>
        <ResourceFeedback
          query={{
            ...query,
            data: typeof query.data === 'string' ? query.data : undefined,
          }}
        />
      </Modal>
    );
  const title = t(action === 'edit' ? 'editTask' : 'uploadFile');
  return (
    <>
      <ResourceMutation
        title={title}
        onDialogClose={onBack}
        onConfirmed={onBack}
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
              {scope && (
                <Button variant="outline" onClick={onAssign}>
                  {t('assignTask')}
                </Button>
              )}
              <Select
                label={t('status')}
                name="status"
                defaultValue={task.status}
                required
              >
                <TaskOptions values={taskStatuses} />
              </Select>
            </div>
          ) : (
            <Input label={t('file')} name="file" type="file" required />
          )
        }
        action={(fields) => {
          if (action === 'edit')
            return editTask(id, {
              name: String(fields.get('name')),
              priority: taskPriority.parse(fields.get('priority')),
              status: taskStatus.parse(fields.get('status')),
            });
          const file = fields.get('file');
          if (!(file instanceof File) || !file.name)
            throw new Error('Missing file');
          return attachTaskFile(id, file);
        }}
      />
    </>
  );
}
