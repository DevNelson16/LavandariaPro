import { useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthResponse } from '../../types/auth';
import { AuthContext } from './AuthContext';

interface AuthProviderProps {
  children: ReactNode;
}

function getStoredAuth(): AuthResponse | null {
  const storedAuth = sessionStorage.getItem('lavandariapro_auth');

  if (!storedAuth) {
    return null;
  }

  try {
    return JSON.parse(storedAuth) as AuthResponse;
  } catch {
    sessionStorage.removeItem('lavandariapro_auth');
    return null;
  }
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authData, setAuthData] = useState<AuthResponse | null>(getStoredAuth);

  const employee = authData?.employee ?? null;
  const token = authData?.access_token ?? null;
  const isAuthenticated = Boolean(token);

  function signIn(data: AuthResponse) {
    sessionStorage.setItem('lavandariapro_auth', JSON.stringify(data));
    setAuthData(data);
  }

  function signOut() {
    sessionStorage.removeItem('lavandariapro_auth');
    setAuthData(null);
  }

  return (
    <AuthContext.Provider
      value={{
        employee,
        token,
        isAuthenticated,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}