import { Link } from 'react-router';
import { useState } from 'react';
import { systemRoles } from '@/features/authorization/policy';
import { useSession } from '@/features/auth/session-context';
import { forbidden, resourceId } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Avatar, Badge, Button, Card, Input, Modal, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  createUser,
  deleteUser,
  updateUser,
  userInvalidations,
  useUser,
  useUsers,
} from './api';
import { userStatuses } from './model';
import type { UserRecord } from './model';
import styles from './users.module.css';

function AccountFields({ user }: { user?: UserRecord }) {
  const { t } = useLocale();
  return (
    <>
      <Select
        label={t('systemRole')}
        name="role"
        required
        defaultValue={user?.role ?? ''}
      >
        <option value="">{t('selectRole')}</option>
        {systemRoles.map((role) => (
          <option key={role} value={role}>
            {t(role)}
          </option>
        ))}
      </Select>
      <Select
        label={t('status')}
        name="status"
        required
        defaultValue={user?.status ?? ''}
      >
        <option value="">{t('selectStatus')}</option>
        {userStatuses.map((status) => (
          <option key={status} value={status}>
            {t(status)}
          </option>
        ))}
      </Select>
      <Input
        label={t('userJobTitle')}
        name="job_title"
        required
        defaultValue={user?.jobTitle ?? ''}
      />
    </>
  );
}

function CreateUser() {
  const { t } = useLocale();
  return (
    <ResourceMutation
      title={t('addUser')}
      invalidate={userInvalidations}
      fields={
        <>
          <Input label={t('name')} name="name" required />
          <Input label={t('email')} name="email" type="email" required />
          <Input
            label={t('password')}
            name="password"
            type="password"
            autoComplete="new-password"
            required
          />
          <AccountFields />
          <Input
            label={t('userExperience')}
            name="years_of_experience"
            type="number"
            min={0}
            step={1}
          />
        </>
      }
      action={(data) => {
        const years = data.get('years_of_experience');
        const input = {
          ...Object.fromEntries(data),
          years_of_experience: years ? Number(years) : undefined,
        };
        data.delete('password');
        return createUser(input);
      }}
    />
  );
}

type Operation = { kind: 'edit' | 'delete'; user: UserRecord };
function UserDetails({ id, onClose }: { id: number; onClose: () => void }) {
  const { t, locale } = useLocale();
  const { retry, profile } = useSession();
  const query = useUser(id);
  const [operation, setOperation] = useState<Operation>();
  const user =
    !query.isError && typeof query.data === 'object' ? query.data : undefined;
  const self = String(profile?.user.id) === String(id);
  const number = new Intl.NumberFormat(locale);
  return (
    <>
      <Modal title={t('userDetails')} open={!operation} onClose={onClose}>
        {user ? (
          <>
            <dl className={styles.details}>
              <dt>{t('name')}</dt>
              <dd dir="auto">{user.name}</dd>
              <dt>{t('email')}</dt>
              <dd dir="ltr">{user.email}</dd>
              <dt>{t('systemRole')}</dt>
              <dd>{t(user.role ?? 'unspecified')}</dd>
              <dt>{t('status')}</dt>
              <dd>{t(user.status ?? 'unspecified')}</dd>
              <dt>{t('userJobTitle')}</dt>
              <dd dir="auto">{user.jobTitle || t('unspecified')}</dd>
              <dt>{t('userExperience')}</dt>
              <dd>
                {user.experience === undefined
                  ? t('unspecified')
                  : number.format(user.experience)}
              </dd>
            </dl>
            <div className={styles.actions}>
              <Button
                variant="outline"
                onClick={() => setOperation({ kind: 'edit', user })}
              >
                {t('editUser')}
              </Button>
              <Button
                variant="outline"
                onClick={() => setOperation({ kind: 'delete', user })}
              >
                {t('deleteUser')}
              </Button>
            </div>
          </>
        ) : (
          <ResourceFeedback
            query={{
              ...query,
              data: typeof query.data === 'string' ? query.data : undefined,
            }}
          />
        )}
      </Modal>
      {operation && (
        <ResourceMutation
          title={t(operation.kind === 'edit' ? 'editUser' : 'deleteUser')}
          destructive={operation.kind === 'delete'}
          onDialogClose={() => {
            if (operation.kind === 'delete') onClose();
            else setOperation(undefined);
          }}
          invalidate={userInvalidations}
          fields={
            operation.kind === 'edit' ? (
              <AccountFields user={operation.user} />
            ) : (
              <p>
                <bdi>{operation.user.name}</bdi> ·{' '}
                <bdi dir="ltr">{operation.user.email}</bdi>
              </p>
            )
          }
          action={async (data) => {
            const result =
              operation.kind === 'delete'
                ? await deleteUser(id)
                : await updateUser(id, Object.fromEntries(data));
            if (self) retry();
            return result;
          }}
        />
      )}
    </>
  );
}

export function Users() {
  const { t } = useLocale();
  const query = useUsers();
  const [selected, setSelected] = useState<number>();
  const forbiddenList = query.isError && forbidden(query.error);
  const data = !query.isError ? query.data : undefined;
  return (
    <section className={styles.stack}>
      <header className={styles.heading}>
        <h1>{t('userManagement')}</h1>
        {!forbiddenList && <CreateUser />}
      </header>
      {(!data || data.incomplete || !data.users.length) && (
        <Card>
          <ResourceFeedback
            query={{
              ...query,
              data: data && (data.incomplete ? 'unmapped' : 'empty'),
            }}
          />
        </Card>
      )}
      {data && data.users.length > 0 && (
        <div
          className={styles.table}
          role="region"
          tabIndex={0}
          aria-label={t('userManagement')}
        >
          <table role="table">
            <thead>
              <tr role="row">
                {(
                  [
                    'name',
                    'email',
                    'systemRole',
                    'status',
                    'userJobTitle',
                    'reportMemberProductivity',
                  ] as const
                ).map((key) => (
                  <th key={key} scope="col" role="columnheader">
                    {t(key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.users.map((user) => (
                <tr key={user.id} role="row">
                  <th scope="row" role="rowheader">
                    <button
                      className={styles.name}
                      type="button"
                      onClick={() => setSelected(user.id)}
                    >
                      <Avatar name={user.name} decorative />
                      <bdi>{user.name}</bdi>
                    </button>
                  </th>
                  <td role="cell" data-label={t('email')}>
                    <bdi dir="ltr">{user.email}</bdi>
                  </td>
                  <td role="cell" data-label={t('systemRole')}>
                    {t(user.role ?? 'unspecified')}
                  </td>
                  <td role="cell" data-label={t('status')}>
                    <Badge
                      tone={user.status === 'active' ? 'success' : 'neutral'}
                    >
                      {t(user.status ?? 'unspecified')}
                    </Badge>
                  </td>
                  <td role="cell" data-label={t('userJobTitle')}>
                    <bdi>{user.jobTitle || t('unspecified')}</bdi>
                  </td>
                  <td role="cell" className={styles.reportCell}>
                    <Link
                      className={styles.reportLink}
                      to={'/reports?member=' + user.id}
                    >
                      {t('reportMemberProductivity')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!forbiddenList && (
        <form
          className={styles.actions}
          onSubmit={(event) => {
            event.preventDefault();
            const id = resourceId.safeParse(
              new FormData(event.currentTarget).get('id'),
            );
            if (id.success) setSelected(id.data);
          }}
        >
          <Input
            name="id"
            label={t('userId')}
            required
            inputMode="numeric"
            pattern="[1-9][0-9]*"
          />
          <Button type="submit" variant="outline">
            {t('userDetails')}
          </Button>
        </form>
      )}
      {selected && !forbiddenList && (
        <UserDetails
          key={selected}
          id={selected}
          onClose={() => setSelected(undefined)}
        />
      )}
    </section>
  );
}
