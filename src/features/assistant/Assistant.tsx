import { useState } from 'react';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { useLocale } from '@/shared/locale';
import { Button } from '@/shared/ui';
import type { TranslationKey } from '@/shared/locale';
import greeting from './greeting.svg';
import submit from './submit.svg';
import styles from './assistant.module.css';

const suggestions = [
  'aiWorkspaceSuggestion',
  'aiDeadlineSuggestion',
] as const satisfies readonly TranslationKey[];

export function Assistant() {
  const { t } = useLocale();
  const [draft, setDraft] = useState('');
  const [projectScope, setProjectScope] = useState(false);
  return (
    <section className={styles.assistant} aria-labelledby="assistant-title">
      <h1 id="assistant-title">{t('aiTitle')}</h1>
      <div className={styles.greeting}>
        <img src={greeting} alt="" />
        <h2>{t('aiHello')}</h2>
        <p>{t('aiStart')}</p>
      </div>
      <form
        className={styles.composer}
        onSubmit={(event) => event.preventDefault()}
      >
        <textarea
          aria-label={t('askPrompt')}
          aria-describedby="ai-availability"
          placeholder={t('aiPlaceholder')}
          rows={2}
          dir="auto"
          value={draft}
          onChange={(event) => setDraft(event.currentTarget.value)}
        />
        <div className={styles.controls}>
          <Button
            type="button"
            variant="outline"
            aria-expanded={projectScope}
            onClick={() => setProjectScope((value) => !value)}
          >
            {t('aiProjectScope')}
          </Button>
          <Button type="submit" disabled>
            {t('aiSubmit')} <img src={submit} alt="" />
          </Button>
        </div>
        {projectScope && <ProjectPicker required />}
      </form>
      <div className={styles.suggestions}>
        {suggestions.map((key) => (
          <Button key={key} variant="outline" onClick={() => setDraft(t(key))}>
            {t(key)}
          </Button>
        ))}
      </div>
      <p id="ai-availability" className={styles.availability} role="status">
        {t('aiSendUnavailable')}
      </p>
    </section>
  );
}
