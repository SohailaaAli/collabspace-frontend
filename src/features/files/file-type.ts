const mimeKinds = {
  'application/pdf': 'pdf',
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
  'image/gif': 'image',
  'application/msword': 'word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'word',
  'application/vnd.ms-excel': 'spreadsheet',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    'spreadsheet',
  'text/csv': 'spreadsheet',
  'application/zip': 'archive',
  'application/x-zip-compressed': 'archive',
  'application/vnd.rar': 'archive',
  'application/x-rar-compressed': 'archive',
  'application/x-rar': 'archive',
  'application/json': 'code',
  'text/javascript': 'code',
  'application/javascript': 'code',
  'application/typescript': 'code',
  'application/sql': 'sql',
  'text/x-sql': 'sql',
  'application/x-sql': 'sql',
} as const;

type KnownKind = (typeof mimeKinds)[keyof typeof mimeKinds];
export type FileKind = KnownKind | 'generic';
export type PreviewKind = 'pdf' | 'image';
export const maxFileBytes = 20 * 1024 * 1024;

const extensions: Record<string, KnownKind> = {
  pdf: 'pdf',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  webp: 'image',
  gif: 'image',
  doc: 'word',
  docx: 'word',
  xls: 'spreadsheet',
  xlsx: 'spreadsheet',
  csv: 'spreadsheet',
  zip: 'archive',
  rar: 'archive',
  js: 'code',
  jsx: 'code',
  ts: 'code',
  tsx: 'code',
  json: 'code',
  css: 'code',
  html: 'code',
  py: 'code',
  mjs: 'code',
  cjs: 'code',
  sql: 'sql',
};

export function normalizeFileMime(value?: string | null) {
  return value?.split(';', 1)[0].trim().toLowerCase() ?? '';
}

export function filePresentation(file: {
  name: string;
  mime_type?: string | null;
  file_size?: number;
}) {
  const mime = normalizeFileMime(file.mime_type);
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase() ?? '';
  const fallback = Object.hasOwn(extensions, extension)
    ? extensions[extension]
    : 'generic';
  const kind: FileKind = Object.hasOwn(mimeKinds, mime)
    ? mimeKinds[mime as keyof typeof mimeKinds]
    : !mime || mime === 'application/octet-stream'
      ? fallback
      : mime === 'text/plain' && fallback !== 'pdf' && fallback !== 'image'
        ? fallback
        : 'generic';
  const preview =
    (kind === 'pdf' || kind === 'image') &&
    (file.file_size === undefined ||
      (file.file_size > 0 && file.file_size <= maxFileBytes))
      ? kind
      : undefined;
  return { kind, preview };
}
