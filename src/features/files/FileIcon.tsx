import code from '@/assets/dashboard/file-code.png';
import dashboardPdf from '@/assets/dashboard/file-pdf.png';
import sql from '@/assets/dashboard/file-sql.png';
import pdf from './pdf.svg';
import { filePresentation } from './file-type';
import styles from './file-icon.module.css';

const marks = {
  image: 'M8 16l3-4 2 2 2-3 2 5H8z M9 9h.01',
  word: 'M8 10l1.5 6 2.5-4 2.5 4 1.5-6',
  spreadsheet: 'M8 10h8v7H8z M8 13.5h8 M12 10v7',
  archive: 'M11 4h2m-1 2h2m-3 2h2m-1 2h2m-3 2h2m-2 3h3v3h-3z',
  generic: 'M9 12h6m-6 4h6',
};

export function FileIcon({
  file,
  compact = false,
}: {
  file: Parameters<typeof filePresentation>[0];
  compact?: boolean;
}) {
  const { kind } = filePresentation(file);
  const asset =
    kind === 'pdf'
      ? compact
        ? dashboardPdf
        : pdf
      : kind === 'code'
        ? code
        : kind === 'sql'
          ? sql
          : undefined;
  return (
    <span
      className={styles.icon}
      data-file-type={kind}
      data-compact={compact || undefined}
      aria-hidden="true"
    >
      {asset ? (
        <img src={asset} alt="" />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 3h8l4 4v14H6zM14 3v5h4" />
          {kind in marks && <path d={marks[kind as keyof typeof marks]} />}
        </svg>
      )}
    </span>
  );
}
