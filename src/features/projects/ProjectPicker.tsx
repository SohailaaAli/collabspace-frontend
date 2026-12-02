import { useState } from 'react';
import { useLocale } from '@/shared/locale';
import { NamedCombobox } from '@/shared/ui/NamedCombobox';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { useProjectOptions } from './api';

export function ProjectPicker({
  required = false,
  onSelect,
  initialSearch = '',
  initialSelection,
  onSearch,
}: {
  required?: boolean;
  onSelect?: (id: number | undefined) => void;
  initialSearch?: string;
  initialSelection?: number;
  onSearch?: (value: string) => void;
}) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState(initialSearch);
  const query = useProjectOptions(search.trim());
  const rows = query.isError ? [] : (query.data ?? []);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  const names = rows.map((row) => row.name);
  return (
    <div>
      <NamedCombobox
        label={t('projectName')}
        name="project_id"
        required={required}
        placeholder={t(required ? 'selectProject' : 'allProjects')}
        search={search}
        onSearch={(value) => {
          setSearch(value);
          onSearch?.(value);
        }}
        onSelect={onSelect}
        initialSelection={initialSelection}
        options={rows.map((row) => ({
          id: row.id,
          name: row.name,
          detail:
            names.indexOf(row.name) !== names.lastIndexOf(row.name)
              ? [row.start_date, row.deadline]
                  .flatMap((value) =>
                    value ? [date.format(new Date(value))] : [],
                  )
                  .join(' – ')
              : undefined,
        }))}
      />
      {query.isError && (
        <ResourceFeedback query={{ ...query, data: undefined }} />
      )}
    </div>
  );
}
