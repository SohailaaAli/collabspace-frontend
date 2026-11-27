import { createContext, useContext } from 'react';
import type { SignInValues, SignUpValues } from './schemas';

import type { SessionProfile } from './profile';

export type SessionStatus =
  'checking' | 'guest' | 'authenticated' | 'unavailable';

export type SessionContextValue = {
  status: SessionStatus;
  notice?: 'sessionUnauthorized' | 'sessionExpired' | 'revokeFailed';
  profile?: SessionProfile;
  signIn: (values: SignInValues) => Promise<void>;
  signUp: (values: SignUpValues) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
  refreshProfile?: () => Promise<void>;
};

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession requires SessionProvider');
  return value;
}
