import { useId, useState } from 'react';
import { useLocale } from '@/shared/locale';
import { Button, Card, Input } from '@/shared/ui';
import { passwordErrors } from './model';
import styles from './profile.module.css';

export function PasswordSettings() {
  const { t } = useLocale();
  const reason = useId();
  const [values, setValues] = useState({
    current: '',
    next: '',
    confirmation: '',
  });
  const [shown, setShown] = useState(false);
  const [touched, setTouched] = useState<
    Partial<Record<keyof typeof values, boolean>>
  >({});
  const errors = passwordErrors(
    values.current,
    values.next,
    values.confirmation,
  );

  return (
    <section className={styles.group}>
      <h2>{t('profilePassword')}</h2>
      <Card className={styles.fields}>
        {(
          [
            ['current', 'profileCurrentPassword'],
            ['next', 'profileNewPassword'],
            ['confirmation', 'confirm'],
          ] as const
        ).map(([field, label]) => {
          const error = errors[field];
          return (
            <Input
              key={field}
              label={t(label)}
              labelStyle="stacked"
              type={shown ? 'text' : 'password'}
              autoComplete={
                field === 'current' ? 'current-password' : 'new-password'
              }
              value={values[field]}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setValues((previous) => ({ ...previous, [field]: value }));
              }}
              onBlur={() =>
                setTouched((previous) => ({ ...previous, [field]: true }))
              }
              error={touched[field] && error ? t(error) : undefined}
            />
          );
        })}
        <div className={styles.passwordActions}>
          <Button
            variant="outline"
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
          >
            {t(shown ? 'profileHidePasswords' : 'profileShowPasswords')}
          </Button>
          <Button disabled aria-describedby={reason}>
            {t('profilePassword')}
          </Button>
          <p id={reason}>{t('profilePasswordUnavailable')}</p>
        </div>
      </Card>
    </section>
  );
}
