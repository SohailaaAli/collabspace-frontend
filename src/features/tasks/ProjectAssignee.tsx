import { teamRoleLabel } from '@/shared/team-role-label';
import { useState } from 'react';
import { useProjectTeams } from '@/features/teams/api';
import { useLocale } from '@/shared/locale';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { Avatar } from '@/shared/ui';
import { avatarSource } from '@/features/auth/profile';

export function ProjectAssignee({
  project,
  required = false,
  current,
  onSelect,
}: {
  project: number;
  required?: boolean;
  current?: { id: number; name?: string };
  onSelect?: (id: number | undefined) => void;
}) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState<string>();
  const [selected, setSelected] = useState(current?.id);
  const query = useProjectTeams(project);
  const members = new Map(
    (query.data?.rows ?? [])
      .flatMap((team) => team.members)
      .map((member) => [member.id, member]),
  );
  const term =
    search ?? current?.name ?? (current && members.get(current.id)?.name) ?? '';
  const options = [...members.values()].filter(
    (member) =>
      selected !== undefined ||
      member.name
        .toLocaleLowerCase(locale)
        .includes(term.toLocaleLowerCase(locale)),
  );
  if (query.isPending || query.isError || !members.size) {
    return (
      <ResourceFeedback
        query={{ ...query, data: query.data?.state }}
        unavailable="projectAssigneesUnavailable"
      />
    );
  }
  return (
    <NamedCombobox
      name="assigned_to"
      label={t('selectMember')}
      placeholder={t('selectMember')}
      options={options.map((member) => ({
        ...member,
        detail: teamRoleLabel(t, member.role_in_team),
        leading: (
          <Avatar
            decorative
            size="small"
            name={member.name}
            src={avatarSource(member.avatar_url ?? null)}
          />
        ),
      }))}
      search={term}
      onSearch={setSearch}
      onSelect={(id) => {
        setSelected(id);
        onSelect?.(id);
      }}
      initialSelection={current?.id}
      required={required}
    />
  );
}
