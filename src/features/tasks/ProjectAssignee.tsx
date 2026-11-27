import { useState } from 'react';
import { useProjectTeams } from '@/features/teams/api';
import { useLocale } from '@/shared/locale';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';

export function ProjectAssignee({
  project,
  required = false,
}: {
  project: number;
  required?: boolean;
}) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const query = useProjectTeams(project);
  const members = new Map(
    (query.data?.rows ?? [])
      .flatMap((team) => team.members)
      .map((member) => [member.id, member]),
  );
  const options = [...members.values()].filter((member) =>
    member.name
      .toLocaleLowerCase(locale)
      .includes(search.toLocaleLowerCase(locale)),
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
      options={options}
      search={search}
      onSearch={setSearch}
      required={required}
    />
  );
}
