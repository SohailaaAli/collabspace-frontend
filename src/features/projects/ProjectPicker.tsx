import { useState } from 'react';
import { useLocale } from '@/shared/locale';
import { Input, Select } from '@/shared/ui';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { useProjects } from './api';
import styles from './projects.module.css';

export function ProjectPicker({ required = false }: { required?: boolean }) {
  const { t } = useLocale();
  const [search, setSearch] = useState('');
  const [value, setValue] = useState('');
  const query = useProjects({
    page: 1,
    search: search.trim(),
    status: '',
    priority: '',
  });
  const rows = !query.isError ? query.data?.data : undefined;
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
        <option value="">{t(required ? 'unspecified' : 'allProjects')}</option>
        {rows?.map((row) => (
          <option key={row.id} value={row.id} dir="auto">
            {row.name}
          </option>
        ))}
      </Select>
      {!rows?.length && (
        <ResourceFeedback query={{ ...query, data: 'empty' }} />
      )}
    </div>
  );
}
