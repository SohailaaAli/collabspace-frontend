import { teamRoleLabel } from '@/shared/team-role-label';
import { Access } from '@/features/authorization/Access';
import { useUsers } from '@/features/users/api';
import { resourceId } from '@/shared/api/resource';
import { useState } from 'react';
import { Link } from 'react-router';
import { avatarSource } from '@/features/auth/profile';
import { useLocale } from '@/shared/locale';
import { Avatar, Card, Modal, Select } from '@/shared/ui';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import { useTeamRoles, updateTeamMember, removeTeamMember } from './api';
import type { ProjectTeam, Team } from './api';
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
  team: Team | ProjectTeam;
  actions?: React.ReactNode;
}) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(false);
  const number = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  return (
    <Card className={styles.teamCard}>
      <header>
        <button
          type="button"
          className={styles.teamName}
          onClick={() => setOpen(true)}
        >
          <bdi>{team.name}</bdi>
        </button>
        <small>
          {'completion_percentage' in team ? (
            <>
              {percent.format(team.completion_percentage / 100)} ·{' '}
              <bdi dir="ltr">
                {number.format(team.completed_tasks)}/
                {number.format(team.total_tasks)}
              </bdi>
            </>
          ) : (
            <>
              {t('meetingParticipants')} {number.format(team.members_count)}
            </>
          )}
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
            <div className={styles.teamMember}>
              <div className={styles.memberIdentity}>
                <bdi>{member.name}</bdi>
                <small dir="auto">
                  {teamRoleLabel(t, member.role_in_team)}
                </small>
              </div>
              {'progress_percentage' in member && (
                <div className={styles.memberProgress}>
                  <progress
                    aria-label={member.name + ' ' + t('progressLabel')}
                    max={100}
                    value={member.progress_percentage}
                  />
                  <bdi dir="ltr" title={member.tasks_ratio}>
                    {number.format(member.tasks_completed)}/
                    {number.format(member.tasks_total)}
                  </bdi>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {actions}
      {open && (
        <Modal title={team.name} open onClose={() => setOpen(false)}>
          {'completion_percentage' in team && (
            <Link
              className={styles.teamLink}
              to={'/teams?search=' + encodeURIComponent(team.name)}
            >
              {t('browseTeams')}
            </Link>
          )}
          <Details team={team} />
        </Modal>
      )}
    </Card>
  );
}
function Details({ team }: { team: Team | ProjectTeam }) {
  const { t } = useLocale();
  const roles = useTeamRoles();
  const [search, setSearch] = useState('');
  const [memberId, setMemberId] = useState<number>();
  const member = team.members.find((item) => item.id === memberId);
  return (
    <>
      {'description' in team && team.description && (
        <p dir="auto">{team.description}</p>
      )}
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
        onSelect={setMemberId}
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
                  label={t('selectRole')}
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
                    <option key={role.value} value={role.value}>
                      {teamRoleLabel(t, role.value)}
                    </option>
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
  team: Team | ProjectTeam;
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
  team: Team | ProjectTeam;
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
            {teamRoleLabel(t, role.value)}
          </option>
        ))}
      </Select>
    </>
  );
}
