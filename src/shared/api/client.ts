import axios from 'axios';

export const startupRequestTimeoutMs = 10_000;

export const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL?.trim() ||
    'https://collabspace.huma-volve.com',
  headers: { Accept: 'application/json' },
});
