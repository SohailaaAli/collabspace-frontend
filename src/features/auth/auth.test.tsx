import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { AxiosError } from 'axios';
import type { AxiosAdapter } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { apiClient, startupRequestTimeoutMs } from '@/shared/api/client';
import { setLocale } from '@/shared/locale';
import { translations } from '@/shared/translations';
import { AuthForm } from './AuthForm';
import { GuestOnly, RequireSession } from './RouteGuards';
import { SessionProvider } from './SessionProvider';
import { signUpSchema, tokenResponseSchema } from './schemas';
import { useSession } from './session-context';
import { sessionStorageKey } from './session-storage';

const adapter = apiClient.defaults.adapter;
const syntheticToken = 'synthetic-session';
const queries = new QueryClient();

function useAdapter(
  handler: (
    path: string,
    config: Parameters<AxiosAdapter>[0],
  ) => { status: number; data: unknown } | undefined,
) {
  const spy = vi.fn<AxiosAdapter>(async (config) => {
    const result = handler(config.url ?? '', config);
    if (!result)
      throw new AxiosError(
        'Synthetic connection failure',
        AxiosError.ERR_NETWORK,
        config,
      );
    const response = {
      ...result,
      config,
      headers: {},
      statusText: String(result.status),
    };
    if (result.status >= 400)
      throw new AxiosError(
        'Synthetic HTTP error',
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      );
    return response;
  });
  apiClient.defaults.adapter = spy;
  return spy;
}

function PrivatePage() {
  const { signOut } = useSession();
  return (
    <main>
      <h1>Private workspace</h1>
      <button
        onClick={() => {
          void signOut();
        }}
      >
        Sign out
      </button>
    </main>
  );
}

function renderRoutes(path = '/') {
  return render(
    <QueryClientProvider client={queries}>
      <SessionProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route
                path="/sign-in"
                element={<AuthForm key="sign-in" mode="sign-in" />}
              />
              <Route
                path="/sign-up"
                element={<AuthForm key="sign-up" mode="sign-up" />}
              />
            </Route>
            <Route element={<RequireSession />}>
              <Route path="/" element={<PrivatePage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </QueryClientProvider>,
  );
}

const identityResponse = {
  success: true,
  message: '',
  data: {
    user: {
      id: 7,
      name: 'Example Operator',
      email: 'person@example.test',
      avatar_url: null,
      roles: ['Team Member'],
      permissions: [],
      status: 'active',
    },
    stats: null,
    recent_activities: [],
    teams: [],
    projects: [],
  },
};

async function fillSignIn() {
  await screen.findByRole('heading', { name: 'Sign In' });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: 'person@example.test' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'synthetic-password' },
  });
}

afterEach(() => {
  cleanup();
  setLocale('en');
  sessionStorage.clear();
  localStorage.clear();
  queries.clear();
  apiClient.defaults.adapter = adapter;
});

it.each([
  {
    route: 'sign-in',
    title: 'signIn',
    subtitle: 'welcome',
    prompt: 'noAccount',
    submit: 'login',
  },
  {
    route: 'sign-up',
    title: 'signUp',
    subtitle: 'connect',
    prompt: 'haveAccount',
    submit: 'register',
  },
] as const)(
  'translates all $route copy and existing validation after switching',
  async ({ route, title, subtitle, prompt, submit }) => {
    const requests = useAdapter(() => undefined);
    const { container } = renderRoutes('/' + route);
    await screen.findByRole('heading', { name: translations.en[title] });
    fireEvent.click(
      screen.getByRole('button', { name: translations.en[submit] }),
    );
    await screen.findByText(translations.en.invalidEmail);

    for (const [locale, label] of [
      ['ar', '\u0627\u0644\u0639\u0631\u0628\u064a\u0629'],
      ['fr', 'Fran\u00e7ais'],
      ['en', 'English'],
    ] as const) {
      fireEvent.click(container.querySelector('summary')!);
      fireEvent.click(screen.getByRole('button', { name: label }));
      const copy = translations[locale];
      expect(
        screen.getByRole('heading', { name: copy[title] }),
      ).toBeInTheDocument();
      expect(screen.getByText(copy[subtitle])).toBeInTheDocument();
      expect(screen.getByText(copy[prompt])).toBeInTheDocument();
      expect(screen.getByLabelText(copy.email)).toHaveAccessibleDescription(
        copy.invalidEmail,
      );
    }
    expect(requests).not.toHaveBeenCalled();
  },
);

it('validates registration confirmation and the documented token path', () => {
  const result = signUpSchema.safeParse({
    name: 'Example',
    email: 'person@example.test',
    password: 'test-password',
    password_confirmation: 'different',
    remember: false,
  });
  expect(result.success).toBe(false);
  if (!result.success)
    expect(result.error.issues[0].path).toEqual(['password_confirmation']);
  expect(tokenResponseSchema.safeParse({ token: syntheticToken }).success).toBe(
    false,
  );
  expect(tokenResponseSchema.safeParse({ data: { token: ' ' } }).success).toBe(
    false,
  );
});

it('redirects guests, validates before requests and explains pending controls', async () => {
  const requests = useAdapter(() => undefined);
  renderRoutes();
  await screen.findByRole('heading', { name: 'Sign In' });
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(
    await screen.findByText('Enter a valid email address.'),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Sign With Google' }),
  ).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('currently unavailable');
  expect(requests).not.toHaveBeenCalled();
});

it('maps recognized 422 fields to the sign-up form', async () => {
  const requests = useAdapter((path, config) => {
    expect(path).toBe('/api/v1/auth/register');
    expect(JSON.parse(String(config.data))).toEqual({
      name: 'Example Person',
      email: 'person@example.test',
      password: 'test-password',
      password_confirmation: 'test-password',
    });
    return {
      status: 422,
      data: { errors: { email: ['Email is already in use.'] } },
    };
  });
  renderRoutes('/sign-up');
  await screen.findByRole('heading', { name: 'Sign Up' });
  for (const [label, value] of [
    ['Full Name', 'Example Person'],
    ['Email', 'person@example.test'],
    ['Password', 'test-password'],
    ['Confirm Password', 'test-password'],
  ]) {
    fireEvent.change(screen.getByLabelText(label, { exact: true }), {
      target: { value },
    });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
  expect(
    await screen.findByText('Email is already in use.'),
  ).toBeInTheDocument();
  expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
    'Email is already in use.',
  );
  expect(requests).toHaveBeenCalledOnce();
});

it('verifies login before storing the token, logs out and clears user queries', async () => {
  const requests = useAdapter((path, config) => {
    if (path.endsWith('/login')) {
      expect(config.headers.has('Authorization')).toBe(false);
      expect(JSON.parse(String(config.data)).remember).toBe(true);
      return { status: 200, data: { data: { token: syntheticToken } } };
    }
    expect(config.headers.get('Authorization')).toBe(
      'Bearer ' + syntheticToken,
    );
    return { status: 200, data: path.endsWith('/me') ? identityResponse : {} };
  });
  renderRoutes('/sign-in');
  await fillSignIn();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Remember Me' }));
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  await screen.findByRole('heading', { name: 'Private workspace' });
  expect(localStorage.getItem(sessionStorageKey)).toBe(syntheticToken);
  expect(sessionStorage.getItem(sessionStorageKey)).toBeNull();
  queries.setQueryData(['private'], 'temporary');
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign In' });
  expect(localStorage.getItem(sessionStorageKey)).toBeNull();
  expect(queries.getQueryData(['private'])).toBeUndefined();
  expect(requests.mock.calls.map(([config]) => config.url)).toEqual([
    '/api/v1/auth/login',
    '/api/v1/auth/me',
    '/api/v1/auth/logout',
  ]);
});

it('restores a tab session, redirects away from public auth, and invalidates it on a protected 401', async () => {
  sessionStorage.setItem(sessionStorageKey, syntheticToken);
  useAdapter((path, config) => {
    expect(config.headers.get('Authorization')).toBe(
      'Bearer ' + syntheticToken,
    );
    return { status: path.endsWith('/me') ? 200 : 401, data: identityResponse };
  });
  renderRoutes('/sign-up');
  await screen.findByRole('heading', { name: 'Private workspace' });
  queries.setQueryData(['private'], 'temporary');
  await expect(apiClient.get('/api/v1/tasks')).rejects.toBeInstanceOf(
    AxiosError,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Your session expired',
  );
  expect(sessionStorage.getItem(sessionStorageKey)).toBeNull();
  expect(queries.getQueryData(['private'])).toBeUndefined();
});

it('retains the remembered token while an offline restore is retryable', async () => {
  localStorage.setItem(sessionStorageKey, syntheticToken);
  let available = false;
  useAdapter(() =>
    available ? { status: 200, data: identityResponse } : undefined,
  );
  renderRoutes();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Unable to verify your session.',
  );
  expect(localStorage.getItem(sessionStorageKey)).toBe(syntheticToken);
  available = true;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() =>
    expect(
      screen.getByRole('heading', { name: 'Private workspace' }),
    ).toBeInTheDocument(),
  );
});

it('lets a user abandon a failed restore and reach sign-in without a saved token', async () => {
  localStorage.setItem(sessionStorageKey, syntheticToken);
  useAdapter(() => undefined);
  renderRoutes();
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Sign in again' }));
  expect(await screen.findByLabelText('Email')).toBeVisible();
  expect(localStorage.getItem(sessionStorageKey)).toBeNull();
  expect(screen.queryByText('Private workspace')).toBeNull();
});

it('times out an unanswered identity request and restores the saved session on retry', async () => {
  localStorage.setItem(sessionStorageKey, syntheticToken);
  const previousEnv = apiClient.defaults.env;
  let requestSignal: AbortSignal | undefined;
  let receivedAuthorization: string | null | undefined;
  const fetch = vi
    .fn<typeof globalThis.fetch>()
    .mockImplementationOnce((input) => {
      if (!(input instanceof Request)) throw new Error('Expected a request');
      requestSignal = input.signal;
      receivedAuthorization = input.headers.get('Authorization');
      return new Promise((_resolve, reject) => {
        input.signal.addEventListener(
          'abort',
          () => reject(input.signal.reason),
          { once: true },
        );
      });
    })
    .mockImplementationOnce(async () => Response.json(identityResponse));
  apiClient.defaults.adapter = 'fetch';
  apiClient.defaults.env = { ...previousEnv, fetch };
  vi.useFakeTimers();
  try {
    renderRoutes();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      'Checking your session',
    );
    expect(receivedAuthorization).toBe('Bearer ' + syntheticToken);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(startupRequestTimeoutMs);
    });
    expect(requestSignal?.aborted).toBe(true);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Unable to verify your session.',
    );
    expect(screen.queryByText('Private workspace')).toBeNull();
    expect(localStorage.getItem(sessionStorageKey)).toBe(syntheticToken);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(
      screen.getByRole('heading', { name: 'Private workspace' }),
    ).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(2);
  } finally {
    cleanup();
    vi.useRealTimers();
    apiClient.defaults.env = previousEnv;
  }
});

it('clears a rejected saved session without exposing protected content', async () => {
  localStorage.setItem(sessionStorageKey, syntheticToken);
  useAdapter(() => ({ status: 401, data: {} }));
  renderRoutes();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'no longer authorized',
  );
  expect(
    screen.queryByRole('heading', { name: 'Private workspace' }),
  ).not.toBeInTheDocument();
  expect(localStorage.getItem(sessionStorageKey)).toBeNull();
});

it('reports invalid credentials without storing a token', async () => {
  useAdapter(() => ({ status: 401, data: {} }));
  renderRoutes('/sign-in');
  await fillSignIn();
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'email or password was not accepted',
  );
  expect(sessionStorage.getItem(sessionStorageKey)).toBeNull();
});

it('distinguishes a rejected identity check from invalid credentials', async () => {
  useAdapter((path) =>
    path.endsWith('/login')
      ? { status: 200, data: { data: { token: syntheticToken } } }
      : { status: 401, data: {} },
  );
  renderRoutes('/sign-in');
  await fillSignIn();
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
  expect((await screen.findByRole('alert')).textContent).toContain(
    translations.en.sessionUnauthorized,
  );
  expect(screen.queryByText(translations.en.badCredentials)).toBeNull();
  expect(sessionStorage.getItem(sessionStorageKey)).toBeNull();
});

it('keeps protected routes closed when the saved token returns an invalid identity', async () => {
  localStorage.setItem(sessionStorageKey, syntheticToken);
  useAdapter(() => ({
    status: 200,
    data: { success: true, data: { user: {} } },
  }));
  renderRoutes();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Unable to verify your session.',
  );
  expect(
    screen.queryByRole('heading', { name: 'Private workspace' }),
  ).toBeNull();
});
