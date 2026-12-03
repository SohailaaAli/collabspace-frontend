import brandMark from '@/assets/brand-mark.svg';
import { Link } from 'react-router';
import styles from './layouts.module.css';

export function Brand({ to }: { to?: string }) {
  const content = (
    <>
      <img src={brandMark} alt="" width={32} height={32} />
      <bdi dir="ltr">CollabSpace</bdi>
    </>
  );

  return to === undefined ? (
    <span className={styles.brand}>{content}</span>
  ) : (
    <Link className={styles.brand} to={to}>
      {content}
    </Link>
  );
}
