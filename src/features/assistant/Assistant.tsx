import { useId, useRef, useState } from 'react';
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
  const composer = useRef<HTMLTextAreaElement>(null);
  const scope = useId();
  const [mode, setMode] = useState<
    'workspace' | 'project' | 'workspace-after-project'
  >('workspace');
  const projectScope = mode === 'project';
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
          ref={composer}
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
            aria-controls={scope}
            onClick={() =>
              setMode(projectScope ? 'workspace-after-project' : 'project')
            }
          >
            {t('aiProjectScope')}
          </Button>
          <Button type="submit" disabled>
            {t('aiSubmit')} <img src={submit} alt="" />
          </Button>
        </div>
        <div id={scope} hidden={!projectScope}>
          {mode !== 'workspace' && <ProjectPicker />}
        </div>
      </form>
      <div className={styles.suggestions}>
        {suggestions.map((key) => (
          <Button
            key={key}
            variant="outline"
            disabled={!!draft.trim()}
            onClick={() => {
              setDraft((value) => (value.trim() ? value : t(key)));
              composer.current?.focus();
            }}
          >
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
