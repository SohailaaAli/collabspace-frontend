import {
  isRouteErrorResponse,
  Link,
  useNavigate,
  useRouteError,
} from 'react-router';
import { useLocale } from '@/shared/locale';
import { useEffect, useRef } from 'react';
import brandMark from '@/assets/brand-mark.svg';
import styles from './route-state.module.css';

export function RouteState({
  missing = false,
  onRetry = () => window.location.reload(),
}: {
  missing?: boolean;
  onRetry?: () => void;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [missing]);
  const canGoBack = Number(window.history.state?.idx) > 0;
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="route-state-title">
        <span className={styles.icon}>
          <img src={brandMark} alt="" />
        </span>
        <h1 id="route-state-title" ref={heading} tabIndex={-1}>
          {t(missing ? 'routeNotFound' : 'routeLoadFailed')}
        </h1>
        <p>
          {t(missing ? 'routeMissingDescription' : 'routeFailureDescription')}
        </p>
        <div className={styles.actions}>
          {!missing && (
            <button type="button" className={styles.primary} onClick={onRetry}>
              {t('retry')}
            </button>
          )}
          <Link
            className={missing ? styles.primary : styles.secondary}
            to="/"
            replace
          >
            {t('routeDashboard')}
          </Link>
          {(missing || canGoBack) && (
            <button
              type="button"
              className={styles.secondary}
              onClick={() =>
                canGoBack ? navigate(-1) : navigate('/', { replace: true })
              }
            >
              {t('routeBack')}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

export function RouteFailure() {
  const error = useRouteError();
  return (
    <RouteState missing={isRouteErrorResponse(error) && error.status === 404} />
  );
}
