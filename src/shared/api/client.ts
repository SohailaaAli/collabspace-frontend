import axios from 'axios';

export const apiClient = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL?.trim() ||
    'https://collabspace.huma-volve.com',
  headers: { Accept: 'application/json' },
});
