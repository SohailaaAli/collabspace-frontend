import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from '@/shared/api/client';
import { removeAvatar, updateProfile } from './api';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function fields(avatar?: File) {
  const data = new FormData();
  data.set('name', 'Example Operator');
  data.set('phone', '');
  data.set('job_title', 'Designer');
  data.set('years_of_experience', '0');
  if (avatar) data.set('avatar', avatar);
  return data;
}

it('sends profile edits and a validated image using multipart', async () => {
  const post = vi
    .spyOn(apiClient, 'post')
    .mockResolvedValue({ status: 200, data: { success: true } });
  const close = vi.fn();
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: 4000, height: 4000, close }),
  );
  await expect(
    updateProfile(
      fields(new File(['test'], 'avatar.png', { type: 'image/png' })),
    ),
  ).resolves.toBe('confirmed');
  expect(post.mock.calls[0][0]).toBe('/api/v1/auth/profile');
  const body = post.mock.calls[0][1] as FormData;
  expect(body.get('name')).toBe('Example Operator');
  expect(body.get('years_of_experience')).toBe('0');
  expect(body.get('avatar')).toBeInstanceOf(File);
  expect(close).toHaveBeenCalledOnce();
});

it('rejects disallowed avatar type, size and dimensions before any request', async () => {
  const post = vi.spyOn(apiClient, 'post');
  vi.stubGlobal(
    'createImageBitmap',
    vi.fn().mockResolvedValue({ width: 4001, height: 1, close: vi.fn() }),
  );
  await expect(
    updateProfile(
      fields(new File(['x'], 'avatar.svg', { type: 'image/svg+xml' })),
    ),
  ).rejects.toThrow();
  await expect(
    updateProfile(
      fields(
        new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'avatar.png', {
          type: 'image/png',
        }),
      ),
    ),
  ).rejects.toThrow();
  await expect(
    updateProfile(fields(new File(['x'], 'avatar.png', { type: 'image/png' }))),
  ).rejects.toThrow();
  expect(post).not.toHaveBeenCalled();
});

it('uses the dedicated avatar removal endpoint and propagates a rejection', async () => {
  const remove = vi
    .spyOn(apiClient, 'delete')
    .mockResolvedValueOnce({ status: 204 })
    .mockResolvedValueOnce({ status: 200, data: { success: false } });
  await expect(removeAvatar()).resolves.toBe('confirmed');
  await expect(removeAvatar()).rejects.toThrow('Request rejected');
  expect(remove).toHaveBeenCalledWith('/api/v1/auth/profile/avatar');
});
