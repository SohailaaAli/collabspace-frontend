import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';
import { isAxiosError } from 'axios';
import { z } from 'zod';
import emailIcon from '@/assets/email.svg';
import lock from '@/assets/lock.svg';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Input } from '@/shared/ui';
import { useLocale } from '@/shared/locale';
import type { TranslationKey } from '@/shared/locale';
import { requestReset, resetPassword, verifyReset } from './recovery-api';
import styles from './auth.module.css';

export function RecoveryForm() {
  const { t, locale } = useLocale();
  const [step, setStep] = useState<'email' | 'code' | 'password' | 'done'>(
    'email',
  );
  const [identity, setIdentity] = useState({ email: '', otp: '' });
  const [expires, setExpires] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<TranslationKey>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || step === 'done') return;
    const values = new FormData(event.currentTarget);
    setError(undefined);
    setBusy(true);
    try {
      if (step === 'email') {
        const email = z.email().safeParse(String(values.get('email')).trim());
        if (!email.success) {
          setError('invalidEmail');
          return;
        }
        const result = await requestReset(email.data);
        setIdentity({ email: email.data, otp: '' });
        setExpires(result.expires_in_minutes);
        setStep('code');
      } else if (step === 'code') {
        const otp = String(values.get('otp')).trim();
        if (!/^\d{6}$/.test(otp)) {
          setError('invalidCode');
          return;
        }
        await verifyReset(identity.email, otp);
        setIdentity({ ...identity, otp });
        setStep('password');
      } else {
        const password = String(values.get('password'));
        const confirmation = String(values.get('confirmation'));
        if (password.length < 8 || password !== confirmation) {
          setError('invalidPassword');
          return;
        }
        await resetPassword(
          identity.email,
          identity.otp,
          password,
          confirmation,
        );
        setIdentity({ email: '', otp: '' });
        setStep('done');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      setError(
        status === 429
          ? 'rateLimit'
          : status === 422 && step !== 'email'
            ? 'resetRejected'
            : 'resetFailed',
      );
    } finally {
      setBusy(false);
    }
  }

  const title =
    step === 'email'
      ? 'recover'
      : step === 'code'
        ? 'verify'
        : step === 'password'
          ? 'newPassword'
          : 'changed';
  return (
    <AuthLayout>
      <form className={styles.form} onSubmit={submit} noValidate>
        <header className={styles.heading}>
          <h1>{t(title)}</h1>
        </header>
        {step === 'email' && (
          <Input
            name="email"
            label={t('email')}
            type="email"
            autoComplete="email"
            placeholder={t('emailHint')}
            startIcon={<img src={emailIcon} alt="" />}
          />
        )}
        {step === 'code' && (
          <>
            <p role="status">
              {t('sent')}{' '}
              {expires !== undefined && (
                <bdi dir={locale === 'ar' ? 'rtl' : 'ltr'}>
                  ({new Intl.NumberFormat(locale).format(expires)}{' '}
                  {t('minutes')})
                </bdi>
              )}
            </p>
            <Input
              name="otp"
              label={t('code')}
              inputMode="numeric"
              dir="ltr"
              autoComplete="one-time-code"
              maxLength={6}
            />
          </>
        )}
        {step === 'password' && (
          <>
            <Input
              name="password"
              label={t('password')}
              type="password"
              autoComplete="new-password"
              placeholder={t('password')}
              startIcon={<img src={lock} alt="" />}
            />
            <Input
              name="confirmation"
              label={t('confirm')}
              type="password"
              autoComplete="new-password"
              placeholder={t('confirm')}
              startIcon={<img src={lock} alt="" />}
            />
          </>
        )}
        {error && (
          <p role="alert" className={styles.notice}>
            {t(error)}
          </p>
        )}
        {step !== 'done' && (
          <Button type="submit" disabled={busy} fullWidth>
            {t(busy ? 'working' : 'continue')}
          </Button>
        )}
        {!busy && (step === 'code' || step === 'password') && (
          <Button
            variant="outline"
            onClick={() => {
              setIdentity({ email: '', otp: '' });
              setError(undefined);
              setStep('email');
            }}
          >
            {t('restart')}
          </Button>
        )}
        <Link to="/sign-in">{t('signIn')}</Link>
      </form>
    </AuthLayout>
  );
}
