import { Access } from '@/features/authorization/Access';
import { useUsers } from '@/features/users/api';
import { resourceId } from '@/shared/api/resource';
import { useState } from 'react';
import { avatarSource } from '@/features/auth/profile';
import { useLocale } from '@/shared/locale';
import { Avatar, Button, Card, Modal, Select } from '@/shared/ui';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { useTeamRoles, updateTeamMember, removeTeamMember } from './api';
import type { Team } from './api';
import styles from './teams.module.css';

export const teamInvalidations = [
  ['teams'],
  ['projects'],
  ['tasks'],
  ['dashboard'],
  ['notifications'],
];

export function TeamCard({
  team,
  actions,
}: {
  team: Team;
  actions?: React.ReactNode;
}) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <Card className={styles.teamCard}>
      <header>
        <Button variant="outline" onClick={() => setOpen(true)}>
          <bdi>{team.name}</bdi>
        </Button>
        <small>
          {t('meetingParticipants')}{' '}
          {new Intl.NumberFormat(locale).format(team.members_count)}
        </small>
      </header>
      <ul>
        {team.members.map((member) => (
          <li key={member.id}>
            <Avatar
              name={member.name}
              src={avatarSource(member.avatar_url ?? null)}
              size="small"
            />
            <div>
              <bdi>{member.name}</bdi>
              <small dir="auto">{member.role_in_team}</small>
            </div>
          </li>
        ))}
      </ul>
      {actions}
      {open && (
        <Modal title={team.name} open onClose={() => setOpen(false)}>
          <Details team={team} />
        </Modal>
      )}
    </Card>
  );
}
function Details({ team }: { team: Team }) {
  const { t } = useLocale();
  const roles = useTeamRoles();
  const [search, setSearch] = useState('');
  const [member, setMember] = useState<(typeof team.members)[number]>();
  return (
    <>
      {team.description && <p dir="auto">{team.description}</p>}
      <Access permission="manageUsers">
        {roles.data?.length ? (
          <AddMember team={team} roles={roles.data} />
        ) : null}
      </Access>
      <NamedCombobox
        label={t('selectMember')}
        search={search}
        onSearch={setSearch}
        options={team.members.filter((item) =>
          item.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
        )}
        onSelect={(id) =>
          setMember(team.members.find((item) => item.id === id))
        }
      />
      {member && (
        <div className={styles.actions} key={member.id}>
          {roles.data?.length ? (
            <ResourceMutation
              title={t('messageEdit')}
              invalidate={teamInvalidations}
              fields={
                <Select
                  name="role"
                  label={t('systemRole')}
                  defaultValue={
                    roles.data.some(
                      (role) => role.value === member.role_in_team,
                    )
                      ? member.role_in_team
                      : ''
                  }
                  required
                >
                  <option value="">{t('selectRole')}</option>
                  {roles.data.map((role) => (
                    <option key={role.value}>{role.value}</option>
                  ))}
                </Select>
              }
              action={(data) => {
                const value = roles.data.find(
                  (role) => role.value === data.get('role'),
                )?.value;
                if (!value) throw new Error('Invalid team role');
                return updateTeamMember(team.id, member.id, value);
              }}
            />
          ) : null}
          <ResourceMutation
            title={t('messageDelete')}
            destructive
            fields={<bdi>{member.name}</bdi>}
            invalidate={teamInvalidations}
            action={() => removeTeamMember(team.id, member.id)}
          />
        </div>
      )}
    </>
  );
}

function AddMember({
  team,
  roles,
}: {
  team: Team;
  roles: readonly { value: string }[];
}) {
  const { t } = useLocale();
  return (
    <ResourceMutation
      title={t('addTeamMember')}
      fields={<MemberFields team={team} roles={roles} />}
      invalidate={teamInvalidations}
      validationMessage={t('checkDetails')}
      action={(data) => {
        const role = roles.find((item) => item.value === data.get('role'));
        if (!role) throw new Error('Invalid team role');
        return updateTeamMember(
          team.id,
          resourceId.parse(data.get('member')),
          role.value,
        );
      }}
    />
  );
}

function MemberFields({
  team,
  roles,
}: {
  team: Team;
  roles: readonly { value: string }[];
}) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const query = useUsers();
  const options = (query.isError ? [] : (query.data?.users ?? [])).filter(
    (user) =>
      !team.members.some((member) => member.id === user.id) &&
      user.name
        .toLocaleLowerCase(locale)
        .includes(search.toLocaleLowerCase(locale)),
  );
  return (
    <>
      <NamedCombobox
        name="member"
        label={t('selectMember')}
        placeholder={t('selectMember')}
        options={options}
        search={search}
        onSearch={setSearch}
        required
      />
      <Select name="role" label={t('selectRole')} required defaultValue="">
        <option value="">{t('selectRole')}</option>
        {roles.map((role) => (
          <option key={role.value} value={role.value}>
            {role.value}
          </option>
        ))}
      </Select>
    </>
  );
}
