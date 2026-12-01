import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { FileGrid } from './ProjectFiles';
import { readFilePreview } from './api';

vi.mock('./api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./api')>()),
  readFilePreview: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close');
});

it('offers a PDF preview from a temporary authenticated blob and leaves Word files download-only', async () => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  const create = vi.fn().mockReturnValue('blob:fixture-pdf');
  const revoke = vi.fn();
  const original = globalThis.URL;
  class TestUrl extends original {
    static createObjectURL = create;
    static revokeObjectURL = revoke;
  }
  vi.stubGlobal('URL', TestUrl);
  vi.mocked(readFilePreview).mockResolvedValue(
    new Blob(['%PDF-1.7'], { type: 'application/pdf' }),
  );
  const fixture = {
    file_size: 10,
    project_id: 45,
    created_at: '2026-11-26T01:56:02+00:00',
  };
  const { unmount } = render(
    <FileGrid
      rows={[
        {
          ...fixture,
          id: 71,
          name: 'Example.pdf',
          mime_type: 'application/octet-stream',
        },
        { ...fixture, id: 72, name: 'Example.docx' },
      ]}
    />,
  );
  try {
    expect(
      screen.queryByRole('button', { name: 'Preview Example.docx' }),
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Download file Example.docx' }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole('button', { name: 'Preview Example.pdf' }),
    );
    const link = await screen.findByRole('link', {
      name: 'Open PDF in a new tab',
    });
    expect(link).toHaveAttribute('href', 'blob:fixture-pdf');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(readFilePreview).toHaveBeenCalledExactlyOnceWith(
      71,
      'pdf',
      expect.any(AbortSignal),
    );
    unmount();
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:fixture-pdf');
  } finally {
    unmount();
    vi.unstubAllGlobals();
  }
});
