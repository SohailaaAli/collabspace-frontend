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
import { Button, Checkbox, Input, Select } from '@/shared/ui';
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
  const creating = mode === 'sign-up';
  const { signIn, signUp, notice } = useSession();
  const [pending, setPending] = useState<'google' | 'recovery'>();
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

  const language = (
    <Select label="Language" variant="compact" defaultValue="en">
      <option value="en">English</option>
    </Select>
  );
  return (
    <AuthLayout variant={mode} languageControl={language}>
      <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
        <header className={styles.heading}>
          <h1>{creating ? 'Sign Up' : 'Sign In'}</h1>
          <p>
            {creating
              ? 'Connect with every application!'
              : 'Welcome back, you’ve been missed!'}
          </p>
        </header>
        <Button
          variant="provider"
          fullWidth
          aria-expanded={pending === 'google'}
          aria-controls={pendingId}
          onClick={() =>
            setPending(pending === 'google' ? undefined : 'google')
          }
          startIcon={<img src={google} alt="" />}
        >
          Sign With Google
        </Button>
        <div className={styles.divider}>
          <span>
            <img src={dividerStart} alt="" />
          </span>
          OR
          <span>
            <img src={dividerEnd} alt="" />
          </span>
        </div>
        {creating && (
          <Input
            label="Full Name"
            autoComplete="name"
            placeholder="Full Name"
            startIcon={<img src={user} alt="" />}
            error={errors.name?.message}
            {...register('name')}
          />
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Your Email"
          startIcon={<img src={emailIcon} alt="" />}
          error={errors.email?.message}
          {...register('email')}
        />
        <Input
          label="Password"
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          placeholder="Password"
          startIcon={<img src={lock} alt="" />}
          error={errors.password?.message}
          {...register('password')}
        />
        {creating && !!password && (
          <Input
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            placeholder="Confirm Password"
            startIcon={<img src={lock} alt="" />}
            error={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />
        )}
        <div className={styles.options}>
          <Checkbox label="Remember Me" {...register('remember')} />
          {!creating && (
            <button
              type="button"
              className={styles.textButton}
              aria-expanded={pending === 'recovery'}
              aria-controls={pendingId}
              onClick={() =>
                setPending(pending === 'recovery' ? undefined : 'recovery')
              }
            >
              Forget Password?
            </button>
          )}
        </div>
        <div id={pendingId} role="status" hidden={!pending}>
          {pending === 'google'
            ? 'Google sign-in is pending verification.'
            : pending === 'recovery'
              ? 'Password recovery is pending verification.'
              : null}
        </div>
        {(errors.root?.server?.message || notice) && (
          <p className={styles.notice} role="alert">
            {errors.root?.server?.message ?? notice}
          </p>
        )}
        <Button
          type="submit"
          fullWidth
          disabled={isSubmitting}
          className={styles.submit}
        >
          {isSubmitting
            ? creating
              ? 'Creating account…'
              : 'Signing in…'
            : creating
              ? 'Sign up'
              : 'Log in'}
        </Button>
        <p>
          {creating ? 'Already have an account?' : 'Don’t have an account yet?'}{' '}
          <Link to={creating ? '/sign-in' : '/sign-up'}>
            {creating ? 'Sign In' : 'Sign Up'}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
