import { useId, useState } from 'react';
import { Link } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import dividerStart from '@/assets/auth-divider-start.svg';
import dividerEnd from '@/assets/auth-divider-end.svg';
import emailIcon from '@/assets/email.svg';
import google from '@/assets/google.svg';
import lock from '@/assets/lock.svg';
import user from '@/assets/user.svg';
import { AuthLayout } from '@/layouts/AuthLayout';
import { Button, Checkbox, Input } from '@/shared/ui';
import { LanguageSelect, useLocale } from '@/shared/locale';
import { authFailure } from './api';
import { signInSchema, signUpSchema } from './schemas';
import { useSession } from './session-context';
import styles from './auth.module.css';

type Fields = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  remember: boolean;
};

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { t, localize } = useLocale();
  const creating = mode === 'sign-up';
  const { signIn, signUp, notice } = useSession();
  const [pending, setPending] = useState<'google'>();
  const pendingId = useId();
  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<Fields>({
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
      remember: false,
    },
  });
  const password = useWatch({ control, name: 'password' });

  async function submit(values: Fields) {
    clearErrors();
    const result = creating
      ? { mode: 'sign-up' as const, ...signUpSchema.safeParse(values) }
      : { mode: 'sign-in' as const, ...signInSchema.safeParse(values) };
    if (!result.success) {
      result.error.issues.forEach((issue, index) => {
        const key = issue.path[0] as keyof Fields;
        setError(
          key,
          { type: 'validation', message: issue.message },
          { shouldFocus: index === 0 },
        );
      });
      return;
    }

    try {
      if (result.mode === 'sign-up') await signUp(result.data);
      else await signIn(result.data);
    } catch (error) {
      const failure = authFailure(error, mode);
      const fields = creating
        ? (['name', 'email', 'password', 'password_confirmation'] as const)
        : (['email', 'password'] as const);
      let first = true;
      for (const key of fields) {
        const message = failure.fields[key]?.[0];
        if (message) {
          setError(key, { type: 'server', message }, { shouldFocus: first });
          first = false;
        }
      }
      setError('root.server', { message: failure.message });
    }
  }

  return (
    <AuthLayout variant={mode} languageControl={<LanguageSelect />}>
      <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
        <header className={styles.heading}>
          <h1>{t(creating ? 'signUp' : 'signIn')}</h1>
          <p>
            {creating
              ? 'Connect with every application!'
              : 'Welcome back, you’ve been missed!'}
          </p>
        </header>
        <Button
          variant="provider"
          fullWidth
          aria-expanded={!!pending}
          aria-controls={pendingId}
          onClick={() => setPending(pending ? undefined : 'google')}
          startIcon={<img src={google} alt="" />}
        >
          {t('google')}
        </Button>
        <div className={styles.divider}>
          <span>
            <img src={dividerStart} alt="" />
          </span>
          {t('or')}
          <span>
            <img src={dividerEnd} alt="" />
          </span>
        </div>
        {creating && (
          <Input
            label={t('name')}
            autoComplete="name"
            placeholder={t('name')}
            startIcon={<img src={user} alt="" />}
            error={localize(errors.name?.message)}
            {...register('name')}
          />
        )}
        <Input
          label={t('email')}
          type="email"
          autoComplete="email"
          placeholder={t('emailHint')}
          startIcon={<img src={emailIcon} alt="" />}
          error={localize(errors.email?.message)}
          {...register('email')}
        />
        <Input
          label={t('password')}
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          placeholder={t('password')}
          startIcon={<img src={lock} alt="" />}
          error={localize(errors.password?.message)}
          {...register('password')}
        />
        {creating && !!password && (
          <Input
            label={t('confirm')}
            type="password"
            autoComplete="new-password"
            placeholder={t('confirm')}
            startIcon={<img src={lock} alt="" />}
            error={localize(errors.password_confirmation?.message)}
            {...register('password_confirmation')}
          />
        )}
        <div className={styles.options}>
          <Checkbox label={t('remember')} {...register('remember')} />
          {!creating && (
            <Link to="/forgot-password" className={styles.textButton}>
              {t('recover')}
            </Link>
          )}
        </div>
        <div id={pendingId} role="status" hidden={!pending}>
          {pending ? t('googlePending') : null}
        </div>
        {(errors.root?.server?.message || notice) && (
          <p className={styles.notice} role="alert">
            {localize(errors.root?.server?.message ?? notice)}
          </p>
        )}
        <Button
          type="submit"
          fullWidth
          disabled={isSubmitting}
          className={styles.submit}
        >
          {t(isSubmitting ? 'working' : creating ? 'register' : 'login')}
        </Button>
        <p>
          {creating ? 'Already have an account?' : 'Don’t have an account yet?'}{' '}
          <Link to={creating ? '/sign-in' : '/sign-up'}>
            {t(creating ? 'signIn' : 'signUp')}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
