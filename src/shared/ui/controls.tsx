import { useId } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import chevron from '@/assets/chevron.svg';
import check from '@/assets/check.svg';
import styles from './controls.module.css';

type ButtonBase = Omit<ComponentPropsWithRef<'button'>, 'children'> & {
  variant?: 'primary' | 'outline' | 'secondary' | 'provider';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  fullWidth?: boolean;
};

type ButtonProps = ButtonBase &
  (
    | { iconOnly: true; 'aria-label': string; children: ReactNode }
    | { iconOnly?: false; children: ReactNode }
  );

export function Button({
  variant = 'primary',
  type = 'button',
  iconOnly,
  startIcon,
  endIcon,
  fullWidth,
  children,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      data-variant={variant}
      data-icon-only={iconOnly || undefined}
      data-start-icon={!!startIcon || undefined}
      data-end-icon={!!endIcon || undefined}
      data-full-width={fullWidth || undefined}
      className={[styles.button, className].filter(Boolean).join(' ')}
    >
      {startIcon && (
        <span className={styles.icon} aria-hidden="true">
          {startIcon}
        </span>
      )}
      {iconOnly ? (
        <span className={styles.icon} aria-hidden="true">
          {children}
        </span>
      ) : (
        children
      )}
      {endIcon && (
        <span className={styles.icon} aria-hidden="true">
          {endIcon}
        </span>
      )}
    </button>
  );
}

type FieldProps = { label: string; hint?: string; error?: string };

type InputProps = Omit<ComponentPropsWithRef<'input'>, 'children'> &
  FieldProps & {
    startIcon?: ReactNode;
    labelStyle?: 'stacked' | 'search';
  };

export function Input({
  id,
  label,
  hint,
  error,
  startIcon,
  labelStyle,
  dir,
  'aria-describedby': externalDescription,
  'aria-invalid': invalid,
  ...props
}: InputProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const description = [
    externalDescription,
    hint && fieldId + '-hint',
    error && fieldId + '-error',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.field} data-label-style={labelStyle}>
      <label
        htmlFor={fieldId}
        className={
          labelStyle === 'search'
            ? 'sr-only'
            : labelStyle === 'stacked'
              ? styles.stackedLabel
              : styles.floatingLabel
        }
      >
        {label}
      </label>
      <div className={styles.inputSurface} data-invalid={!!error || undefined}>
        {startIcon && (
          <span className={styles.icon} aria-hidden="true">
            {startIcon}
          </span>
        )}
        <input
          {...props}
          placeholder={
            props.placeholder ?? (labelStyle === 'search' ? label : undefined)
          }
          dir={dir ?? (props.type === 'email' ? 'ltr' : undefined)}
          id={fieldId}
          aria-describedby={description || undefined}
          aria-invalid={error ? true : invalid}
        />
      </div>
      {hint && <span id={fieldId + '-hint'}>{hint}</span>}
      {error && (
        <span id={fieldId + '-error'} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}

type CheckboxProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'children'
> & { label: ReactNode };

export function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className={styles.checkbox}>
      <input {...props} type="checkbox" />
      <span aria-hidden="true" className={styles.check}>
        <img src={check} alt="" />
      </span>
      {label}
    </label>
  );
}

type SelectProps = ComponentPropsWithRef<'select'> &
  FieldProps & { variant?: 'field' | 'compact' };

export function Select({
  id,
  label,
  hint,
  error,
  children,
  variant = 'field',
  'aria-describedby': externalDescription,
  'aria-invalid': invalid,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const description = [
    externalDescription,
    hint && fieldId + '-hint',
    error && fieldId + '-error',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={styles.field} data-variant={variant}>
      <label
        htmlFor={fieldId}
        className={variant === 'compact' ? 'sr-only' : styles.floatingLabel}
      >
        {label}
      </label>
      <div className={styles.selectSurface} data-invalid={!!error || undefined}>
        <select
          {...props}
          id={fieldId}
          aria-describedby={description || undefined}
          aria-invalid={error ? true : invalid}
        >
          {children}
        </select>
        <img src={chevron} alt="" />
      </div>
      {hint && <span id={fieldId + '-hint'}>{hint}</span>}
      {error && (
        <span id={fieldId + '-error'} className={styles.error}>
          {error}
        </span>
      )}
    </div>
  );
}
