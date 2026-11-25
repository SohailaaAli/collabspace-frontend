import { useLocale } from '@/shared/locale';
import { useState } from 'react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import styles from './display.module.css';

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  children: ReactNode;
}) {
  return (
    <span className={styles.badge} data-tone={tone}>
      {children}
    </span>
  );
}

export function Avatar({
  name,
  src,
  size = 'medium',
  decorative = false,
}: {
  name: string;
  src?: string;
  size?: 'small' | 'medium';
  decorative?: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();
  return (
    <span
      className={styles.avatar}
      data-size={size}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
    >
      {src && src !== failedSrc ? (
        <img src={src} alt="" onError={() => setFailedSrc(src)} />
      ) : (
        initials
      )}
    </span>
  );
}

export function Card({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      className={[styles.card, className].filter(Boolean).join(' ')}
    />
  );
}

export function Spinner({ label }: { label?: string }) {
  const { t } = useLocale();
  return (
    <span className={styles.spinner} role="status">
      <span className="sr-only">{label ?? t('loading')}</span>
    </span>
  );
}

type StateProps =
  | { kind: 'loading'; title: string; description?: string }
  | {
      kind: 'empty' | 'error';
      title: string;
      description?: string;
      action?: ReactNode;
    };

export function StateMessage(props: StateProps) {
  const { kind, title, description } = props;
  return (
    <div className={styles.state}>
      <div
        role={
          kind === 'error' ? 'alert' : kind === 'loading' ? 'status' : undefined
        }
      >
        {kind === 'loading' && (
          <span className={styles.spinner} aria-hidden="true" />
        )}
        <p className={styles.stateTitle}>{title}</p>
        {description && <p>{description}</p>}
      </div>
      {'action' in props && props.action}
    </div>
  );
}
