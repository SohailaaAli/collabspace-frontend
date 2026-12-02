import { useContext, useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { ProjectPicker } from '@/features/projects/ProjectPicker';
import { useLocale } from '@/shared/locale';
import { Button } from '@/shared/ui';
import assistant from '@/assets/dashboard/assistant-thumbnail.png';
import send from '@/assets/dashboard/send.svg';
import greeting from './greeting.svg';
import submit from './submit.svg';
import { AssistantDraftContext } from './draft-context';
import styles from './assistant.module.css';

const suggestions = ['aiWorkspaceSuggestion', 'aiDeadlineSuggestion'] as const;

export function Assistant() {
  return <AssistantSurface />;
}

export function DashboardAssistant({ className }: { className: string }) {
  return <AssistantSurface embedded className={className} />;
}

function AssistantSurface({
  embedded = false,
  className,
}: {
  embedded?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  const state = useContext(AssistantDraftContext);
  if (!state)
    throw new Error('Assistant requires an authenticated workspace provider');
  const {
    draft,
    setDraft,
    projectScoped,
    setProjectScoped,
    project,
    setProject,
  } = state;
  const composer = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const focusPicker = useRef(false);
  const title = useId();
  const scope = useId();
  const availability = useId();
  const Heading = embedded ? 'h2' : 'h1';
  useEffect(() => {
    if (projectScoped && focusPicker.current) {
      focusPicker.current = false;
      picker.current
        ?.querySelector<HTMLInputElement>('[role="combobox"]')
        ?.focus();
    }
  }, [projectScoped]);

  return (
    <section
      className={[styles.assistant, className].filter(Boolean).join(' ')}
      data-embedded={embedded || undefined}
      aria-labelledby={title}
    >
      <header className={styles.header}>
        <Heading id={title}>{t(embedded ? 'askAI' : 'aiTitle')}</Heading>
        <Link
          className={styles.viewToggle}
          to={embedded ? '/ask-ai' : '/'}
          aria-label={t(embedded ? 'aiExpand' : 'aiCollapse')}
          title={t(embedded ? 'aiExpand' : 'aiCollapse')}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d={
                embedded
                  ? 'M14 4h6v6m0-6-6 6M10 20H4v-6m0 6 6-6'
                  : 'M20 4l-6 6m0-6v6h6M4 20l6-6m-6 0h6v6'
              }
            />
          </svg>
        </Link>
      </header>
      <div
        className={styles.history}
        role="region"
        aria-label={t('aiTitle')}
        tabIndex={0}
      >
        <div className={styles.greeting}>
          <img src={embedded ? assistant : greeting} alt="" />
          {!embedded && <h2>{t('aiHello')}</h2>}
          <p>{t(embedded ? 'askPrompt' : 'aiStart')}</p>
        </div>
        {!embedded && (
          <div className={styles.suggestions}>
            {suggestions.map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                disabled={!!draft.trim()}
                onClick={() => {
                  setDraft(t(key));
                  composer.current?.focus();
                }}
              >
                {t(key)}
              </Button>
            ))}
          </div>
        )}
        <div
          id={scope}
          ref={picker}
          hidden={!projectScoped}
          className={styles.scope}
        >
          {projectScoped && (
            <ProjectPicker
              required
              initialSearch={project.search}
              initialSelection={project.id}
              onSearch={(search) =>
                setProject((previous) => ({ ...previous, search }))
              }
              onSelect={(id) => setProject((previous) => ({ ...previous, id }))}
            />
          )}
        </div>
      </div>
      <form
        className={styles.composer}
        onSubmit={(event) => event.preventDefault()}
      >
        <textarea
          aria-label={t('askPrompt')}
          aria-describedby={availability}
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
            aria-expanded={projectScoped}
            aria-controls={scope}
            onClick={() => {
              focusPicker.current = !projectScoped;
              setProjectScoped(!projectScoped);
            }}
          >
            {t('aiProjectScope')}
          </Button>
          <Button
            type="submit"
            aria-label={t('aiSubmit')}
            iconOnly={embedded}
            disabled
          >
            {!embedded && t('aiSubmit')}{' '}
            <img src={embedded ? send : submit} alt="" />
          </Button>
        </div>
        <p id={availability} className={styles.availability} role="status">
          {t('aiSendUnavailable')}
        </p>
      </form>
    </section>
  );
}
