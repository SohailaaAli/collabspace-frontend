import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { apiClient } from '@/shared/api/client';
import {
  AuthBusyError,
  isAccessDenied,
  isUnauthorized,
  login,
  registerAccount,
  revokeSession,
  verifySession,
} from './api';
import type { SignInValues, SignUpValues } from './schemas';
import { SessionContext } from './session-context';
import type { SessionProfile } from './profile';
import type { SessionContextValue, SessionStatus } from './session-context';
import {
  clearSession,
  readSession,
  sessionStorageKey,
  storeSession,
} from './session-storage';

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const token = useRef<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const signingIn = useRef(false);
  const [status, setStatus] = useState<SessionStatus>('checking');
  const [profile, setProfile] = useState<SessionProfile>();
  const [notice, setNotice] = useState<SessionContextValue['notice']>();

  const becomeGuest = useCallback(
    (message?: SessionContextValue['notice'], removeStored = true) => {
      activeRequest.current?.abort();
      token.current = null;
      setProfile(undefined);
      if (removeStored) clearSession();
      queryClient.clear();
      setNotice(message);
      setStatus('guest');
    },
    [queryClient],
  );

  const restore = useCallback(async () => {
    activeRequest.current?.abort();
    const saved = readSession();
    if (!saved) {
      becomeGuest(undefined, false);
      return;
    }
    const controller = new AbortController();
    activeRequest.current = controller;
    setStatus('checking');
    token.current = null;
    queryClient.clear();
    try {
      const identity = await verifySession(saved, controller.signal);
      if (controller.signal.aborted) return;
      token.current = saved;
      setProfile(identity);
      setNotice(undefined);
      setStatus('authenticated');
    } catch (error) {
      if (controller.signal.aborted) return;
      if (isAccessDenied(error)) becomeGuest('sessionUnauthorized');
      else setStatus('unavailable');
    }
  }, [becomeGuest, queryClient]);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (
        event.storageArea !== window.localStorage ||
        (event.key !== null && event.key !== sessionStorageKey)
      )
        return;
      // A tab-scoped token is independent of remembered sessions in other tabs.
      try {
        if (window.sessionStorage.getItem(sessionStorageKey)) return;
      } catch {
        /* storage unavailable */
      }
      if (!signingIn.current) void restore();
    }
    window.addEventListener('storage', onStorage);
    const requestId = apiClient.interceptors.request.use((config) => {
      if (
        token.current &&
        config.url?.startsWith('/api/v1/') &&
        config.baseURL === apiClient.defaults.baseURL &&
        !config.headers.has('Authorization')
      ) {
        config.headers.set('Authorization', 'Bearer ' + token.current);
      }
      return config;
    });
    const responseId = apiClient.interceptors.response.use(
      undefined,
      (error: unknown) => {
        if (
          isAxiosError(error) &&
          error.response?.status === 401 &&
          token.current &&
          error.config?.headers.get('Authorization') ===
            'Bearer ' + token.current
        )
          becomeGuest('sessionExpired');
        return Promise.reject(error);
      },
    );
    void restore();
    return () => {
      activeRequest.current?.abort();
      window.removeEventListener('storage', onStorage);
      apiClient.interceptors.request.eject(requestId);
      apiClient.interceptors.response.eject(responseId);
    };
  }, [becomeGuest, restore]);

  async function authenticate(
    issueToken: () => Promise<string>,
    remember: boolean,
  ) {
    if (signingIn.current) throw new AuthBusyError();
    signingIn.current = true;
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setNotice(undefined);
    try {
      const next = await issueToken();
      if (controller.signal.aborted) return;
      const identity = await verifySession(next, controller.signal);
      if (controller.signal.aborted) return;
      queryClient.clear();
      storeSession(next, remember);
      token.current = next;
      setProfile(identity);
      setStatus('authenticated');
    } finally {
      signingIn.current = false;
    }
  }

  async function signIn(values: SignInValues) {
    await authenticate(() => login(values), values.remember);
  }

  async function signUp({ remember, ...values }: SignUpValues) {
    await authenticate(() => registerAccount(values), remember);
  }

  async function refreshProfile() {
    const current = token.current;
    const session = activeRequest.current;
    if (!current) return;
    const identity = await verifySession(current, session?.signal);
    if (!identity) throw new Error('Profile refresh returned no identity');
    if (
      current === token.current &&
      session === activeRequest.current &&
      !session?.signal.aborted
    ) {
      setProfile(identity);
    }
  }

  async function signOut() {
    const previous = token.current;
    becomeGuest();
    if (!previous) return;
    try {
      await revokeSession(previous);
    } catch (error) {
      if (!isUnauthorized(error) && !token.current && !signingIn.current) {
        setNotice('revokeFailed');
      }
    }
  }

  return (
    <SessionContext
      value={{
        status,
        notice,
        profile,
        signIn,
        signUp,
        signOut,
        refreshProfile,
        retry: () => {
          void restore();
        },
      }}
    >
      {children}
    </SessionContext>
  );
}
