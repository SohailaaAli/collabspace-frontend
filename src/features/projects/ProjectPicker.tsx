import { useState } from 'react';
import { useLocale } from '@/shared/locale';
import { Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { useProjectOptions } from './api';
import styles from './projects.module.css';

export function ProjectPicker({ required = false }: { required?: boolean }) {
  const { t, locale } = useLocale();
  const [search, setSearch] = useState('');
  const [value, setValue] = useState('');
  const query = useProjectOptions(search.trim());
  const rows = !query.isError ? query.data : undefined;
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });
  return (
    <div className={styles.picker}>
      <Input
        type="search"
        label={t('searchProjects')}
        value={search}
        onChange={(event) => {
          setSearch(event.currentTarget.value);
          setValue('');
        }}
      />
      <Select
        label={t('projectName')}
        name="project_id"
        required={required}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
      >
        <option value="">
          {t(required ? 'selectProject' : 'allProjects')}
        </option>
        {rows?.map((row) => (
          <option key={row.id} value={row.id} dir="auto">
            {row.name}
            {rows.filter((candidate) => candidate.name === row.name).length >
              1 &&
              ' — ' +
                [row.start_date, row.deadline]
                  .filter(Boolean)
                  .map((value) => date.format(new Date(value!)))
                  .join(' – ')}
          </option>
        ))}
      </Select>
      {!rows?.length && (
        <ResourceFeedback query={{ ...query, data: 'empty' }} />
      )}
    </div>
  );
}
